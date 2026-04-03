/**
 * 版本控制核心服务
 * 提供版本创建、查询、回滚、对比等功能
 */

import { PrismaClient, DocumentVersionV2, DocumentBranch, MergeRequest, Prisma } from '@prisma/client';
import { DiffEngine } from './diff-engine';
import {
  VersionInfo,
  BranchInfo,
  CreateVersionRequest,
  RollbackRequest,
  ComparisonResult,
  VersionHistoryQuery,
  VersionHistoryResult,
  VersionStats,
  DiffOptions,
  VersionTagInfo,
  ExportVersionOptions,
  MergeResult,
  ConflictInfo
} from './types';
import { logger } from '../../utils/logger';

export class VersionService {
  private prisma: PrismaClient;

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
  }

  // ==================== 版本管理 ====================

  /**
   * 创建新版本
   */
  async createVersion(
    userId: string,
    request: CreateVersionRequest
  ): Promise<VersionInfo> {
    const { documentId, branchId, title, content, commitMessage, isAutoSave, autoSaveSession, tags } = request;

    try {
      // 获取或创建默认分支
      let targetBranchId = branchId;
      if (!targetBranchId) {
        const defaultBranch = await this.getOrCreateDefaultBranch(documentId, userId);
        targetBranchId = defaultBranch.id;
      }

      // 获取分支最新版本
      const latestVersion = await this.prisma.documentVersionV2.findFirst({
        where: { branchId: targetBranchId },
        orderBy: { versionNumber: 'desc' }
      });

      // 计算版本号
      const versionNumber = latestVersion ? latestVersion.versionNumber + 1 : 1;

      // 计算与上一版本的差异
      let diffFromPrev: string | undefined;
      let diffPatch: string | undefined;
      let changesAdded = 0;
      let changesDeleted = 0;

      if (latestVersion) {
        const diffResult = DiffEngine.computeDiff(latestVersion.content, content);
        diffFromPrev = JSON.stringify(diffResult.blocks);
        diffPatch = DiffEngine.createPatch(
          `v${latestVersion.versionNumber}`,
          `v${versionNumber}`,
          latestVersion.content,
          content
        );
        changesAdded = diffResult.summary.additions;
        changesDeleted = diffResult.summary.deletions;
      }

      // 计算字数统计
      const wordCount = this.countWords(content);
      const charCount = content.length;

      // 创建新版本
      const version = await this.prisma.documentVersionV2.create({
        data: {
          documentId,
          branchId: targetBranchId,
          userId,
          title,
          content,
          wordCount,
          charCount,
          versionNumber,
          commitMessage,
          diffFromPrev,
          diffPatch,
          parentVersionId: latestVersion?.id,
          tags: tags || [],
          isTagged: (tags && tags.length > 0) || false,
          isAutoSave: isAutoSave || false,
          autoSaveSession,
          changesAdded,
          changesDeleted
        },
        include: {
          branch: true
        }
      });

      // 更新文档统计
      await this.prisma.document.update({
        where: { id: documentId },
        data: {
          wordCount,
          charCount,
          updatedAt: new Date()
        }
      });

      // 清理旧版本（如果超过限制）
      await this.cleanupOldVersions(documentId, targetBranchId);

      logger.info(`Created version ${versionNumber} for document ${documentId} on branch ${targetBranchId}`);

      return this.mapToVersionInfo(version);
    } catch (error) {
      logger.error('Failed to create version:', error);
      throw error;
    }
  }

  /**
   * 获取版本详情
   */
  async getVersion(versionId: string): Promise<VersionInfo | null> {
    const version = await this.prisma.documentVersionV2.findUnique({
      where: { id: versionId },
      include: { branch: true }
    });

    if (!version) return null;

    return this.mapToVersionInfo(version);
  }

  /**
   * 获取文档的特定版本号
   */
  async getVersionByNumber(
    documentId: string,
    branchId: string,
    versionNumber: number
  ): Promise<VersionInfo | null> {
    const version = await this.prisma.documentVersionV2.findFirst({
      where: {
        documentId,
        branchId,
        versionNumber
      },
      include: { branch: true }
    });

    if (!version) return null;

    return this.mapToVersionInfo(version);
  }

  /**
   * 获取版本历史
   */
  async getVersionHistory(
    userId: string,
    query: VersionHistoryQuery
  ): Promise<VersionHistoryResult> {
    const {
      documentId,
      branchId,
      page = 1,
      limit = 20,
      includeAutoSave = false,
      startDate,
      endDate
    } = query;

    const where: Prisma.DocumentVersionV2WhereInput = {
      documentId,
      ...(branchId && { branchId }),
      ...(!includeAutoSave && { isAutoSave: false }),
      ...(startDate && { createdAt: { gte: startDate } }),
      ...(endDate && { createdAt: { lte: endDate } })
    };

    const [versions, total] = await Promise.all([
      this.prisma.documentVersionV2.findMany({
        where,
        include: { branch: true },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit
      }),
      this.prisma.documentVersionV2.count({ where })
    ]);

    return {
      versions: versions.map(v => this.mapToVersionInfo(v)),
      total,
      page,
      limit,
      hasMore: page * limit < total
    };
  }

  /**
   * 回滚到指定版本
   */
  async rollbackToVersion(
    userId: string,
    request: RollbackRequest
  ): Promise<VersionInfo> {
    const { documentId, versionId, targetBranchId, commitMessage } = request;

    // 获取目标版本
    const targetVersion = await this.prisma.documentVersionV2.findFirst({
      where: { id: versionId, documentId },
      include: { branch: true }
    });

    if (!targetVersion) {
      throw new Error('Target version not found');
    }

    // 确定回滚到的分支
    const rollbackBranchId = targetBranchId || targetVersion.branchId;

    // 创建回滚版本（复制目标版本内容）
    const rollbackVersion = await this.createVersion(userId, {
      documentId,
      branchId: rollbackBranchId,
      title: targetVersion.title,
      content: targetVersion.content,
      commitMessage: commitMessage || `Rollback to version ${targetVersion.versionNumber}`,
      tags: ['rollback']
    });

    logger.info(`Rolled back document ${documentId} to version ${targetVersion.versionNumber}`);

    return rollbackVersion;
  }

  /**
   * 删除版本
   */
  async deleteVersion(versionId: string, userId: string): Promise<void> {
    const version = await this.prisma.documentVersionV2.findFirst({
      where: { id: versionId, userId }
    });

    if (!version) {
      throw new Error('Version not found or access denied');
    }

    // 不允许删除有标签的版本
    if (version.isTagged) {
      throw new Error('Cannot delete tagged version');
    }

    await this.prisma.documentVersionV2.delete({
      where: { id: versionId }
    });

    logger.info(`Deleted version ${versionId}`);
  }

  // ==================== 版本对比 ====================

  /**
   * 对比两个版本
   */
  async compareVersions(
    fromVersionId: string,
    toVersionId: string,
    options: DiffOptions = {}
  ): Promise<ComparisonResult> {
    // 检查缓存
    const cached = await this.getCachedComparison(fromVersionId, toVersionId);
    if (cached) {
      return cached;
    }

    // 获取版本内容
    const [fromVersion, toVersion] = await Promise.all([
      this.prisma.documentVersionV2.findUnique({ where: { id: fromVersionId } }),
      this.prisma.documentVersionV2.findUnique({ where: { id: toVersionId } })
    ]);

    if (!fromVersion || !toVersion) {
      throw new Error('Version not found');
    }

    // 计算差异
    const result = DiffEngine.computeDiff(fromVersion.content, toVersion.content, options);
    result.fromVersionId = fromVersionId;
    result.toVersionId = toVersionId;
    result.fromVersionNumber = fromVersion.versionNumber;
    result.toVersionNumber = toVersion.versionNumber;

    // 缓存结果
    await this.cacheComparison(fromVersionId, toVersionId, result);

    return result;
  }

  /**
   * 对比指定版本与当前文档
   */
  async compareWithCurrent(
    documentId: string,
    versionId: string,
    currentContent: string,
    options: DiffOptions = {}
  ): Promise<ComparisonResult> {
    const version = await this.prisma.documentVersionV2.findFirst({
      where: { id: versionId, documentId }
    });

    if (!version) {
      throw new Error('Version not found');
    }

    const result = DiffEngine.computeDiff(version.content, currentContent, options);
    result.fromVersionId = versionId;
    result.toVersionId = 'current';
    result.fromVersionNumber = version.versionNumber;
    result.toVersionNumber = 0;

    return result;
  }

  /**
   * 获取版本间的差异补丁
   */
  async getDiffPatch(fromVersionId: string, toVersionId: string): Promise<string> {
    const [fromVersion, toVersion] = await Promise.all([
      this.prisma.documentVersionV2.findUnique({ where: { id: fromVersionId } }),
      this.prisma.documentVersionV2.findUnique({ where: { id: toVersionId } })
    ]);

    if (!fromVersion || !toVersion) {
      throw new Error('Version not found');
    }

    return DiffEngine.createPatch(
      `v${fromVersion.versionNumber}`,
      `v${toVersion.versionNumber}`,
      fromVersion.content,
      toVersion.content
    );
  }

  // ==================== 分支管理 ====================

  /**
   * 创建分支
   */
  async createBranch(
    userId: string,
    documentId: string,
    name: string,
    description?: string,
    baseVersionId?: string
  ): Promise<BranchInfo> {
    // 检查分支名是否已存在
    const existing = await this.prisma.documentBranch.findFirst({
      where: { documentId, name, deletedAt: null }
    });

    if (existing) {
      throw new Error(`Branch '${name}' already exists`);
    }

    // 如果指定了基础版本，验证版本存在
    let baseVersion: DocumentVersionV2 | null = null;
    if (baseVersionId) {
      baseVersion = await this.prisma.documentVersionV2.findFirst({
        where: { id: baseVersionId, documentId }
      });

      if (!baseVersion) {
        throw new Error('Base version not found');
      }
    }

    // 创建分支
    const branch = await this.prisma.documentBranch.create({
      data: {
        documentId,
        userId,
        name,
        description,
        baseVersionId,
        isDefault: false
      }
    });

    // 如果指定了基础版本，创建分支的第一个版本
    if (baseVersion) {
      await this.prisma.documentVersionV2.create({
        data: {
          documentId,
          branchId: branch.id,
          userId,
          title: baseVersion.title,
          content: baseVersion.content,
          wordCount: baseVersion.wordCount,
          charCount: baseVersion.charCount,
          versionNumber: 1,
          commitMessage: `Branch created from version ${baseVersion.versionNumber}`,
          parentVersionId: baseVersion.id
        }
      });
    }

    logger.info(`Created branch '${name}' for document ${documentId}`);

    return this.mapToBranchInfo(branch);
  }

  /**
   * 获取分支列表
   */
  async getBranches(documentId: string): Promise<BranchInfo[]> {
    const branches = await this.prisma.documentBranch.findMany({
      where: { documentId, deletedAt: null },
      include: {
        versions: {
          orderBy: { versionNumber: 'desc' },
          take: 1
        }
      },
      orderBy: [
        { isDefault: 'desc' },
        { updatedAt: 'desc' }
      ]
    });

    return Promise.all(
      branches.map(async (branch) => {
        const versionCount = await this.prisma.documentVersionV2.count({
          where: { branchId: branch.id }
        });

        return {
          ...this.mapToBranchInfo(branch),
          versionCount,
          latestVersion: branch.versions[0]
            ? this.mapToVersionInfo({ ...branch.versions[0], branch })
            : undefined
        };
      })
    );
  }

  /**
   * 获取分支详情
   */
  async getBranch(branchId: string): Promise<BranchInfo | null> {
    const branch = await this.prisma.documentBranch.findUnique({
      where: { id: branchId },
      include: {
        versions: {
          orderBy: { versionNumber: 'desc' },
          take: 1
        }
      }
    });

    if (!branch || branch.deletedAt) return null;

    const versionCount = await this.prisma.documentVersionV2.count({
      where: { branchId: branch.id }
    });

    return {
      ...this.mapToBranchInfo(branch),
      versionCount,
      latestVersion: branch.versions[0]
        ? this.mapToVersionInfo({ ...branch.versions[0], branch })
        : undefined
    };
  }

  /**
   * 更新分支
   */
  async updateBranch(
    branchId: string,
    userId: string,
    updates: { name?: string; description?: string; isProtected?: boolean }
  ): Promise<BranchInfo> {
    const branch = await this.prisma.documentBranch.findFirst({
      where: { id: branchId, userId }
    });

    if (!branch) {
      throw new Error('Branch not found or access denied');
    }

    // 不能修改默认分支的名称
    if (updates.name && branch.isDefault) {
      throw new Error('Cannot rename default branch');
    }

    // 检查新名称是否冲突
    if (updates.name && updates.name !== branch.name) {
      const existing = await this.prisma.documentBranch.findFirst({
        where: {
          documentId: branch.documentId,
          name: updates.name,
          deletedAt: null
        }
      });

      if (existing) {
        throw new Error(`Branch '${updates.name}' already exists`);
      }
    }

    const updated = await this.prisma.documentBranch.update({
      where: { id: branchId },
      data: {
        ...(updates.name && { name: updates.name }),
        ...(updates.description !== undefined && { description: updates.description }),
        ...(updates.isProtected !== undefined && { isProtected: updates.isProtected }),
        updatedAt: new Date()
      }
    });

    return this.mapToBranchInfo(updated);
  }

  /**
   * 删除分支
   */
  async deleteBranch(branchId: string, userId: string): Promise<void> {
    const branch = await this.prisma.documentBranch.findFirst({
      where: { id: branchId, userId }
    });

    if (!branch) {
      throw new Error('Branch not found or access denied');
    }

    if (branch.isDefault) {
      throw new Error('Cannot delete default branch');
    }

    // 软删除分支
    await this.prisma.documentBranch.update({
      where: { id: branchId },
      data: { deletedAt: new Date() }
    });

    logger.info(`Deleted branch ${branchId}`);
  }

  /**
   * 切换默认分支
   */
  async setDefaultBranch(documentId: string, branchId: string): Promise<void> {
    await this.prisma.$transaction([
      // 取消当前默认分支
      this.prisma.documentBranch.updateMany({
        where: { documentId, isDefault: true },
        data: { isDefault: false }
      }),
      // 设置新的默认分支
      this.prisma.documentBranch.update({
        where: { id: branchId },
        data: { isDefault: true }
      })
    ]);

    logger.info(`Set branch ${branchId} as default for document ${documentId}`);
  }

  // ==================== 合并功能 ====================

  /**
   * 创建合并请求
   */
  async createMergeRequest(
    userId: string,
    documentId: string,
    sourceBranchId: string,
    targetBranchId: string,
    title: string,
    description?: string
  ): Promise<MergeRequest> {
    // 验证分支
    const [sourceBranch, targetBranch] = await Promise.all([
      this.prisma.documentBranch.findFirst({
        where: { id: sourceBranchId, documentId }
      }),
      this.prisma.documentBranch.findFirst({
        where: { id: targetBranchId, documentId }
      })
    ]);

    if (!sourceBranch || !targetBranch) {
      throw new Error('Branch not found');
    }

    // 获取源分支最新版本
    const sourceVersion = await this.prisma.documentVersionV2.findFirst({
      where: { branchId: sourceBranchId },
      orderBy: { versionNumber: 'desc' }
    });

    if (!sourceVersion) {
      throw new Error('Source branch has no versions');
    }

    // 检测冲突
    const targetVersion = await this.prisma.documentVersionV2.findFirst({
      where: { branchId: targetBranchId },
      orderBy: { versionNumber: 'desc' }
    });

    let hasConflicts = false;
    let conflictData: string | undefined;

    if (targetVersion && sourceVersion.baseVersionId) {
      const baseVersion = await this.prisma.documentVersionV2.findUnique({
        where: { id: sourceVersion.baseVersionId }
      });

      if (baseVersion) {
        const conflictResult = DiffEngine.detectConflicts(
          baseVersion.content,
          sourceVersion.content,
          targetVersion.content
        );

        hasConflicts = conflictResult.hasConflicts;
        if (hasConflicts) {
          conflictData = JSON.stringify(conflictResult.conflicts);
        }
      }
    }

    // 创建合并请求
    const mergeRequest = await this.prisma.mergeRequest.create({
      data: {
        documentId,
        sourceBranchId,
        targetBranchId,
        sourceVersionId: sourceVersion.id,
        userId,
        title,
        description,
        hasConflicts,
        conflictData,
        status: hasConflicts ? 'CONFLICT' : 'OPEN'
      }
    });

    logger.info(`Created merge request from ${sourceBranchId} to ${targetBranchId}`);

    return mergeRequest;
  }

  /**
   * 执行合并
   */
  async executeMerge(
    mergeRequestId: string,
    userId: string,
    resolution?: { resolvedContent: string; resolvedConflicts: number[] }
  ): Promise<MergeResult> {
    const mergeRequest = await this.prisma.mergeRequest.findFirst({
      where: { id: mergeRequestId }
    });

    if (!mergeRequest) {
      throw new Error('Merge request not found');
    }

    if (mergeRequest.status === 'MERGED') {
      return { success: false, hasConflicts: false, message: 'Already merged' };
    }

    if (mergeRequest.status === 'REJECTED' || mergeRequest.status === 'CLOSED') {
      return { success: false, hasConflicts: false, message: 'Merge request is closed' };
    }

    // 如果有冲突且没有提供解决方案
    if (mergeRequest.hasConflicts && !resolution) {
      const conflicts: ConflictInfo[] = mergeRequest.conflictData
        ? JSON.parse(mergeRequest.conflictData)
        : [];

      return {
        success: false,
        hasConflicts: true,
        conflicts,
        message: 'Conflicts must be resolved before merging'
      };
    }

    try {
      // 获取源版本
      const sourceVersion = await this.prisma.documentVersionV2.findUnique({
        where: { id: mergeRequest.sourceVersionId }
      });

      if (!sourceVersion) {
        throw new Error('Source version not found');
      }

      // 使用解决后的内容或源版本内容
      const mergedContent = resolution?.resolvedContent || sourceVersion.content;

      // 在目标分支创建合并版本
      const mergedVersion = await this.createVersion(userId, {
        documentId: mergeRequest.documentId,
        branchId: mergeRequest.targetBranchId,
        title: sourceVersion.title,
        content: mergedContent,
        commitMessage: `Merge from branch ${mergeRequest.sourceBranchId}`,
        tags: ['merge']
      });

      // 更新合并请求状态
      await this.prisma.mergeRequest.update({
        where: { id: mergeRequestId },
        data: {
          status: 'MERGED',
          mergedVersionId: mergedVersion.id,
          mergedAt: new Date(),
          reviewedBy: userId,
          reviewedAt: new Date()
        }
      });

      logger.info(`Merged request ${mergeRequestId}`);

      return {
        success: true,
        mergedVersionId: mergedVersion.id,
        hasConflicts: false,
        message: 'Merge completed successfully'
      };
    } catch (error) {
      logger.error('Merge failed:', error);
      return {
        success: false,
        hasConflicts: false,
        message: `Merge failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }

  /**
   * 获取合并请求列表
   */
  async getMergeRequests(
    documentId: string,
    status?: string
  ): Promise<MergeRequest[]> {
    return this.prisma.mergeRequest.findMany({
      where: {
        documentId,
        ...(status && { status: status as any })
      },
      orderBy: { createdAt: 'desc' }
    });
  }

  // ==================== 标签管理 ====================

  /**
   * 为版本添加标签
   */
  async addVersionTag(
    versionId: string,
    userId: string,
    name: string,
    description?: string,
    color: string = '#3b82f6'
  ): Promise<VersionTagInfo> {
    const version = await this.prisma.documentVersionV2.findFirst({
      where: { id: versionId }
    });

    if (!version) {
      throw new Error('Version not found');
    }

    // 创建标签
    const tag = await this.prisma.versionTag.create({
      data: {
        versionId,
        userId,
        name,
        description,
        color
      }
    });

    // 更新版本标签状态
    const currentTags = version.tags || [];
    if (!currentTags.includes(name)) {
      await this.prisma.documentVersionV2.update({
        where: { id: versionId },
        data: {
          tags: [...currentTags, name],
          isTagged: true
        }
      });
    }

    return {
      id: tag.id,
      versionId: tag.versionId,
      name: tag.name,
      description: tag.description || undefined,
      color: tag.color,
      createdAt: tag.createdAt
    };
  }

  /**
   * 获取版本标签
   */
  async getVersionTags(versionId: string): Promise<VersionTagInfo[]> {
    const tags = await this.prisma.versionTag.findMany({
      where: { versionId },
      orderBy: { createdAt: 'desc' }
    });

    return tags.map(tag => ({
      id: tag.id,
      versionId: tag.versionId,
      name: tag.name,
      description: tag.description || undefined,
      color: tag.color,
      createdAt: tag.createdAt
    }));
  }

  /**
   * 删除版本标签
   */
  async removeVersionTag(tagId: string, userId: string): Promise<void> {
    const tag = await this.prisma.versionTag.findFirst({
      where: { id: tagId, userId }
    });

    if (!tag) {
      throw new Error('Tag not found or access denied');
    }

    await this.prisma.versionTag.delete({
      where: { id: tagId }
    });

    // 更新版本标签列表
    const version = await this.prisma.documentVersionV2.findUnique({
      where: { id: tag.versionId }
    });

    if (version) {
      const updatedTags = (version.tags || []).filter(t => t !== tag.name);
      await this.prisma.documentVersionV2.update({
        where: { id: tag.versionId },
        data: {
          tags: updatedTags,
          isTagged: updatedTags.length > 0
        }
      });
    }
  }

  // ==================== 统计与导出 ====================

  /**
   * 获取版本统计
   */
  async getVersionStats(documentId: string): Promise<VersionStats> {
    const [
      totalVersions,
      autoSaveVersions,
      taggedVersions,
      branches,
      firstVersion,
      lastVersion
    ] = await Promise.all([
      this.prisma.documentVersionV2.count({ where: { documentId } }),
      this.prisma.documentVersionV2.count({ where: { documentId, isAutoSave: true } }),
      this.prisma.documentVersionV2.count({ where: { documentId, isTagged: true } }),
      this.prisma.documentBranch.count({ where: { documentId, deletedAt: null } }),
      this.prisma.documentVersionV2.findFirst({
        where: { documentId },
        orderBy: { createdAt: 'asc' }
      }),
      this.prisma.documentVersionV2.findFirst({
        where: { documentId },
        orderBy: { createdAt: 'desc' }
      })
    ]);

    // 计算总变更量
    const versions = await this.prisma.documentVersionV2.findMany({
      where: { documentId },
      select: { changesAdded: true, changesDeleted: true }
    });

    const totalAdditions = versions.reduce((sum, v) => sum + v.changesAdded, 0);
    const totalDeletions = versions.reduce((sum, v) => sum + v.changesDeleted, 0);

    return {
      totalVersions,
      autoSaveVersions,
      taggedVersions,
      branches,
      totalAdditions,
      totalDeletions,
      firstVersionAt: firstVersion?.createdAt,
      lastVersionAt: lastVersion?.createdAt
    };
  }

  /**
   * 导出版本
   */
  async exportVersion(
    versionId: string,
    options: ExportVersionOptions
  ): Promise<{ content: string; filename: string; mimeType: string }> {
    const version = await this.prisma.documentVersionV2.findUnique({
      where: { id: versionId },
      include: { branch: true }
    });

    if (!version) {
      throw new Error('Version not found');
    }

    const { format, includeMetadata = true } = options;
    let content: string;
    let filename: string;
    let mimeType: string;

    const timestamp = version.createdAt.toISOString().split('T')[0];
    const safeTitle = version.title.replace(/[^a-zA-Z0-9\u4e00-\u9fa5]/g, '_');

    switch (format) {
      case 'json':
        const exportData: any = {
          title: version.title,
          content: version.content,
          version: version.versionNumber,
          branch: version.branch.name
        };

        if (includeMetadata) {
          exportData.metadata = {
            createdAt: version.createdAt,
            wordCount: version.wordCount,
            charCount: version.charCount,
            commitMessage: version.commitMessage,
            tags: version.tags
          };
        }

        content = JSON.stringify(exportData, null, 2);
        filename = `${safeTitle}_v${version.versionNumber}_${timestamp}.json`;
        mimeType = 'application/json';
        break;

      case 'markdown':
        let md = `# ${version.title}\n\n`;
        if (includeMetadata) {
          md += `---\n`;
          md += `版本: ${version.versionNumber}\n`;
          md += `分支: ${version.branch.name}\n`;
          md += `创建时间: ${version.createdAt.toISOString()}\n`;
          md += `字数: ${version.wordCount}\n`;
          md += `---\n\n`;
        }
        md += version.content;
        content = md;
        filename = `${safeTitle}_v${version.versionNumber}_${timestamp}.md`;
        mimeType = 'text/markdown';
        break;

      case 'txt':
      default:
        let txt = '';
        if (includeMetadata) {
          txt += `标题: ${version.title}\n`;
          txt += `版本: ${version.versionNumber}\n`;
          txt += `创建时间: ${version.createdAt.toISOString()}\n`;
          txt += `\n---\n\n`;
        }
        txt += version.content;
        content = txt;
        filename = `${safeTitle}_v${version.versionNumber}_${timestamp}.txt`;
        mimeType = 'text/plain';
        break;
    }

    return { content, filename, mimeType };
  }

  // ==================== 私有方法 ====================

  /**
   * 获取或创建默认分支
   */
  private async getOrCreateDefaultBranch(
    documentId: string,
    userId: string
  ): Promise<DocumentBranch> {
    let branch = await this.prisma.documentBranch.findFirst({
      where: { documentId, isDefault: true, deletedAt: null }
    });

    if (!branch) {
      branch = await this.prisma.documentBranch.create({
        data: {
          documentId,
          userId,
          name: 'main',
          description: '默认分支',
          isDefault: true
        }
      });

      logger.info(`Created default branch for document ${documentId}`);
    }

    return branch;
  }

  /**
   * 清理旧版本
   */
  private async cleanupOldVersions(documentId: string, branchId: string): Promise<void> {
    // 获取自动保存配置
    const config = await this.prisma.autoSaveConfig.findFirst({
      where: { documentId }
    });

    const maxVersions = config?.maxVersions || 50;
    const keepDays = config?.keepDays || 30;
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - keepDays);

    // 删除超过保留天数的自动保存版本
    await this.prisma.documentVersionV2.deleteMany({
      where: {
        documentId,
        branchId,
        isAutoSave: true,
        isTagged: false,
        createdAt: { lt: cutoffDate }
      }
    });

    // 如果版本数超过限制，删除最旧的非标签版本
    const versionCount = await this.prisma.documentVersionV2.count({
      where: { documentId, branchId }
    });

    if (versionCount > maxVersions) {
      const versionsToDelete = await this.prisma.documentVersionV2.findMany({
        where: {
          documentId,
          branchId,
          isTagged: false
        },
        orderBy: { createdAt: 'asc' },
        take: versionCount - maxVersions,
        select: { id: true }
      });

      if (versionsToDelete.length > 0) {
        await this.prisma.documentVersionV2.deleteMany({
          where: {
            id: { in: versionsToDelete.map(v => v.id) }
          }
        });
      }
    }
  }

  /**
   * 获取缓存的对比结果
   */
  private async getCachedComparison(
    fromVersionId: string,
    toVersionId: string
  ): Promise<ComparisonResult | null> {
    const cached = await this.prisma.versionComparison.findUnique({
      where: {
        fromVersionId_toVersionId: {
          fromVersionId,
          toVersionId
        }
      }
    });

    if (cached && cached.expiresAt > new Date()) {
      return JSON.parse(cached.diffResult);
    }

    return null;
  }

  /**
   * 缓存对比结果
   */
  private async cacheComparison(
    fromVersionId: string,
    toVersionId: string,
    result: ComparisonResult
  ): Promise<void> {
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 24); // 缓存24小时

    await this.prisma.versionComparison.upsert({
      where: {
        fromVersionId_toVersionId: {
          fromVersionId,
          toVersionId
        }
      },
      create: {
        documentId: result.fromVersionId,
        fromVersionId,
        toVersionId,
        diffResult: JSON.stringify(result),
        additions: result.summary.additions,
        deletions: result.summary.deletions,
        modifications: result.summary.modifications,
        expiresAt
      },
      update: {
        diffResult: JSON.stringify(result),
        additions: result.summary.additions,
        deletions: result.summary.deletions,
        modifications: result.summary.modifications,
        expiresAt
      }
    });
  }

  /**
   * 统计字数
   */
  private countWords(content: string): number {
    // 中文字符 + 英文单词
    const chineseChars = (content.match(/[\u4e00-\u9fa5]/g) || []).length;
    const englishWords = (content.match(/[a-zA-Z]+/g) || []).length;
    return chineseChars + englishWords;
  }

  /**
   * 映射到VersionInfo
   */
  private mapToVersionInfo(version: DocumentVersionV2 & { branch?: DocumentBranch }): VersionInfo {
    return {
      id: version.id,
      documentId: version.documentId,
      branchId: version.branchId,
      branchName: version.branch?.name || '',
      versionNumber: version.versionNumber,
      title: version.title,
      content: version.content,
      wordCount: version.wordCount,
      charCount: version.charCount,
      commitMessage: version.commitMessage || undefined,
      parentVersionId: version.parentVersionId || undefined,
      mergeFromId: version.mergeFromId || undefined,
      mergeFromBranch: version.mergeFromBranch || undefined,
      tags: version.tags || [],
      isTagged: version.isTagged,
      isAutoSave: version.isAutoSave,
      autoSaveSession: version.autoSaveSession || undefined,
      changesAdded: version.changesAdded,
      changesDeleted: version.changesDeleted,
      createdAt: version.createdAt,
      userId: version.userId
    };
  }

  /**
   * 映射到BranchInfo
   */
  private mapToBranchInfo(branch: DocumentBranch): BranchInfo {
    return {
      id: branch.id,
      documentId: branch.documentId,
      name: branch.name,
      description: branch.description || undefined,
      isDefault: branch.isDefault,
      isProtected: branch.isProtected,
      baseVersionId: branch.baseVersionId || undefined,
      versionCount: 0,
      createdAt: branch.createdAt,
      updatedAt: branch.updatedAt
    };
  }
}

export default VersionService;
