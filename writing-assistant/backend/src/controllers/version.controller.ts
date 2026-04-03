/**
 * 版本控制控制器
 * 处理版本相关的HTTP请求
 */

import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { VersionService } from '../services/version/version.service';
import { AutoSaveService } from '../services/version/auto-save.service';
import { DiffEngine } from '../services/version/diff-engine';
import { successResponse, errorResponse, paginatedResponse } from '../utils/response';
import { logger } from '../utils/logger';

const prisma = new PrismaClient();
const versionService = new VersionService(prisma);
const autoSaveService = new AutoSaveService(prisma);

export class VersionController {
  // ==================== 版本管理 ====================

  /**
   * 创建新版本
   */
  async createVersion(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json(errorResponse('Unauthorized', 401));
        return;
      }

      const { documentId, branchId, title, content, commitMessage, tags } = req.body;

      if (!documentId || !title || content === undefined) {
        res.status(400).json(errorResponse('Missing required fields: documentId, title, content', 400));
        return;
      }

      const version = await versionService.createVersion(userId, {
        documentId,
        branchId,
        title,
        content,
        commitMessage,
        tags
      });

      res.status(201).json(successResponse(version, 'Version created successfully'));
    } catch (error) {
      logger.error('Create version error:', error);
      res.status(500).json(errorResponse(
        error instanceof Error ? error.message : 'Failed to create version',
        500
      ));
    }
  }

  /**
   * 获取版本历史
   */
  async getVersionHistory(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json(errorResponse('Unauthorized', 401));
        return;
      }

      const { documentId } = req.params;
      const {
        branchId,
        page = '1',
        limit = '20',
        includeAutoSave = 'false',
        startDate,
        endDate
      } = req.query;

      const result = await versionService.getVersionHistory(userId, {
        documentId,
        branchId: branchId as string,
        page: parseInt(page as string),
        limit: parseInt(limit as string),
        includeAutoSave: includeAutoSave === 'true',
        startDate: startDate ? new Date(startDate as string) : undefined,
        endDate: endDate ? new Date(endDate as string) : undefined
      });

      res.json(paginatedResponse(
        result.versions,
        result.total,
        result.page,
        result.limit,
        'Version history retrieved successfully'
      ));
    } catch (error) {
      logger.error('Get version history error:', error);
      res.status(500).json(errorResponse(
        error instanceof Error ? error.message : 'Failed to get version history',
        500
      ));
    }
  }

  /**
   * 获取版本详情
   */
  async getVersion(req: Request, res: Response): Promise<void> {
    try {
      const { versionId } = req.params;

      const version = await versionService.getVersion(versionId);

      if (!version) {
        res.status(404).json(errorResponse('Version not found', 404));
        return;
      }

      res.json(successResponse(version, 'Version retrieved successfully'));
    } catch (error) {
      logger.error('Get version error:', error);
      res.status(500).json(errorResponse(
        error instanceof Error ? error.message : 'Failed to get version',
        500
      ));
    }
  }

  /**
   * 获取特定版本号
   */
  async getVersionByNumber(req: Request, res: Response): Promise<void> {
    try {
      const { documentId, branchId, versionNumber } = req.params;

      const version = await versionService.getVersionByNumber(
        documentId,
        branchId,
        parseInt(versionNumber)
      );

      if (!version) {
        res.status(404).json(errorResponse('Version not found', 404));
        return;
      }

      res.json(successResponse(version, 'Version retrieved successfully'));
    } catch (error) {
      logger.error('Get version by number error:', error);
      res.status(500).json(errorResponse(
        error instanceof Error ? error.message : 'Failed to get version',
        500
      ));
    }
  }

  /**
   * 回滚到指定版本
   */
  async rollbackToVersion(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json(errorResponse('Unauthorized', 401));
        return;
      }

      const { versionId } = req.params;
      const { targetBranchId, commitMessage } = req.body;

      const version = await versionService.rollbackToVersion(userId, {
        documentId: req.body.documentId,
        versionId,
        targetBranchId,
        commitMessage
      });

      res.json(successResponse(version, 'Rollback successful'));
    } catch (error) {
      logger.error('Rollback error:', error);
      res.status(500).json(errorResponse(
        error instanceof Error ? error.message : 'Failed to rollback',
        500
      ));
    }
  }

  /**
   * 删除版本
   */
  async deleteVersion(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json(errorResponse('Unauthorized', 401));
        return;
      }

      const { versionId } = req.params;

      await versionService.deleteVersion(versionId, userId);

      res.json(successResponse(null, 'Version deleted successfully'));
    } catch (error) {
      logger.error('Delete version error:', error);
      res.status(500).json(errorResponse(
        error instanceof Error ? error.message : 'Failed to delete version',
        500
      ));
    }
  }

  // ==================== 版本对比 ====================

  /**
   * 对比两个版本
   */
  async compareVersions(req: Request, res: Response): Promise<void> {
    try {
      const { fromVersionId, toVersionId } = req.params;
      const {
        ignoreWhitespace = 'false',
        ignoreCase = 'false',
        contextLines = '3',
        wordLevel = 'false',
        charLevel = 'false'
      } = req.query;

      const result = await versionService.compareVersions(
        fromVersionId,
        toVersionId,
        {
          ignoreWhitespace: ignoreWhitespace === 'true',
          ignoreCase: ignoreCase === 'true',
          contextLines: parseInt(contextLines as string),
          wordLevel: wordLevel === 'true',
          charLevel: charLevel === 'true'
        }
      );

      res.json(successResponse(result, 'Comparison completed'));
    } catch (error) {
      logger.error('Compare versions error:', error);
      res.status(500).json(errorResponse(
        error instanceof Error ? error.message : 'Failed to compare versions',
        500
      ));
    }
  }

  /**
   * 对比版本与当前内容
   */
  async compareWithCurrent(req: Request, res: Response): Promise<void> {
    try {
      const { documentId, versionId } = req.params;
      const { currentContent } = req.body;
      const {
        ignoreWhitespace = 'false',
        ignoreCase = 'false',
        contextLines = '3'
      } = req.query;

      if (!currentContent) {
        res.status(400).json(errorResponse('Current content is required', 400));
        return;
      }

      const result = await versionService.compareWithCurrent(
        documentId,
        versionId,
        currentContent,
        {
          ignoreWhitespace: ignoreWhitespace === 'true',
          ignoreCase: ignoreCase === 'true',
          contextLines: parseInt(contextLines as string)
        }
      );

      res.json(successResponse(result, 'Comparison completed'));
    } catch (error) {
      logger.error('Compare with current error:', error);
      res.status(500).json(errorResponse(
        error instanceof Error ? error.message : 'Failed to compare',
        500
      ));
    }
  }

  /**
   * 获取差异补丁
   */
  async getDiffPatch(req: Request, res: Response): Promise<void> {
    try {
      const { fromVersionId, toVersionId } = req.params;

      const patch = await versionService.getDiffPatch(fromVersionId, toVersionId);

      res.setHeader('Content-Type', 'text/plain');
      res.send(patch);
    } catch (error) {
      logger.error('Get diff patch error:', error);
      res.status(500).json(errorResponse(
        error instanceof Error ? error.message : 'Failed to get diff patch',
        500
      ));
    }
  }

  /**
   * 生成HTML差异
   */
  async generateHtmlDiff(req: Request, res: Response): Promise<void> {
    try {
      const { fromVersionId, toVersionId } = req.params;

      const [fromVersion, toVersion] = await Promise.all([
        versionService.getVersion(fromVersionId),
        versionService.getVersion(toVersionId)
      ]);

      if (!fromVersion || !toVersion) {
        res.status(404).json(errorResponse('Version not found', 404));
        return;
      }

      const html = DiffEngine.generateHtmlDiff(
        fromVersion.content,
        toVersion.content
      );

      res.setHeader('Content-Type', 'text/html');
      res.send(html);
    } catch (error) {
      logger.error('Generate HTML diff error:', error);
      res.status(500).json(errorResponse(
        error instanceof Error ? error.message : 'Failed to generate HTML diff',
        500
      ));
    }
  }

  // ==================== 分支管理 ====================

  /**
   * 创建分支
   */
  async createBranch(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json(errorResponse('Unauthorized', 401));
        return;
      }

      const { documentId, name, description, baseVersionId } = req.body;

      if (!documentId || !name) {
        res.status(400).json(errorResponse('Missing required fields: documentId, name', 400));
        return;
      }

      const branch = await versionService.createBranch(
        userId,
        documentId,
        name,
        description,
        baseVersionId
      );

      res.status(201).json(successResponse(branch, 'Branch created successfully'));
    } catch (error) {
      logger.error('Create branch error:', error);
      res.status(500).json(errorResponse(
        error instanceof Error ? error.message : 'Failed to create branch',
        500
      ));
    }
  }

  /**
   * 获取分支列表
   */
  async getBranches(req: Request, res: Response): Promise<void> {
    try {
      const { documentId } = req.params;

      const branches = await versionService.getBranches(documentId);

      res.json(successResponse(branches, 'Branches retrieved successfully'));
    } catch (error) {
      logger.error('Get branches error:', error);
      res.status(500).json(errorResponse(
        error instanceof Error ? error.message : 'Failed to get branches',
        500
      ));
    }
  }

  /**
   * 获取分支详情
   */
  async getBranch(req: Request, res: Response): Promise<void> {
    try {
      const { branchId } = req.params;

      const branch = await versionService.getBranch(branchId);

      if (!branch) {
        res.status(404).json(errorResponse('Branch not found', 404));
        return;
      }

      res.json(successResponse(branch, 'Branch retrieved successfully'));
    } catch (error) {
      logger.error('Get branch error:', error);
      res.status(500).json(errorResponse(
        error instanceof Error ? error.message : 'Failed to get branch',
        500
      ));
    }
  }

  /**
   * 更新分支
   */
  async updateBranch(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json(errorResponse('Unauthorized', 401));
        return;
      }

      const { branchId } = req.params;
      const { name, description, isProtected } = req.body;

      const branch = await versionService.updateBranch(branchId, userId, {
        name,
        description,
        isProtected
      });

      res.json(successResponse(branch, 'Branch updated successfully'));
    } catch (error) {
      logger.error('Update branch error:', error);
      res.status(500).json(errorResponse(
        error instanceof Error ? error.message : 'Failed to update branch',
        500
      ));
    }
  }

  /**
   * 删除分支
   */
  async deleteBranch(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json(errorResponse('Unauthorized', 401));
        return;
      }

      const { branchId } = req.params;

      await versionService.deleteBranch(branchId, userId);

      res.json(successResponse(null, 'Branch deleted successfully'));
    } catch (error) {
      logger.error('Delete branch error:', error);
      res.status(500).json(errorResponse(
        error instanceof Error ? error.message : 'Failed to delete branch',
        500
      ));
    }
  }

  /**
   * 设置默认分支
   */
  async setDefaultBranch(req: Request, res: Response): Promise<void> {
    try {
      const { documentId, branchId } = req.params;

      await versionService.setDefaultBranch(documentId, branchId);

      res.json(successResponse(null, 'Default branch updated successfully'));
    } catch (error) {
      logger.error('Set default branch error:', error);
      res.status(500).json(errorResponse(
        error instanceof Error ? error.message : 'Failed to set default branch',
        500
      ));
    }
  }

  // ==================== 合并管理 ====================

  /**
   * 创建合并请求
   */
  async createMergeRequest(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json(errorResponse('Unauthorized', 401));
        return;
      }

      const { documentId, sourceBranchId, targetBranchId, title, description } = req.body;

      if (!documentId || !sourceBranchId || !targetBranchId || !title) {
        res.status(400).json(errorResponse(
          'Missing required fields: documentId, sourceBranchId, targetBranchId, title',
          400
        ));
        return;
      }

      const mergeRequest = await versionService.createMergeRequest(
        userId,
        documentId,
        sourceBranchId,
        targetBranchId,
        title,
        description
      );

      res.status(201).json(successResponse(mergeRequest, 'Merge request created successfully'));
    } catch (error) {
      logger.error('Create merge request error:', error);
      res.status(500).json(errorResponse(
        error instanceof Error ? error.message : 'Failed to create merge request',
        500
      ));
    }
  }

  /**
   * 获取合并请求列表
   */
  async getMergeRequests(req: Request, res: Response): Promise<void> {
    try {
      const { documentId } = req.params;
      const { status } = req.query;

      const mergeRequests = await versionService.getMergeRequests(
        documentId,
        status as string
      );

      res.json(successResponse(mergeRequests, 'Merge requests retrieved successfully'));
    } catch (error) {
      logger.error('Get merge requests error:', error);
      res.status(500).json(errorResponse(
        error instanceof Error ? error.message : 'Failed to get merge requests',
        500
      ));
    }
  }

  /**
   * 执行合并
   */
  async executeMerge(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json(errorResponse('Unauthorized', 401));
        return;
      }

      const { mergeRequestId } = req.params;
      const { resolution } = req.body;

      const result = await versionService.executeMerge(
        mergeRequestId,
        userId,
        resolution
      );

      if (result.success) {
        res.json(successResponse(result, 'Merge completed successfully'));
      } else {
        res.status(409).json(errorResponse(result.message, 409, result));
      }
    } catch (error) {
      logger.error('Execute merge error:', error);
      res.status(500).json(errorResponse(
        error instanceof Error ? error.message : 'Failed to execute merge',
        500
      ));
    }
  }

  // ==================== 标签管理 ====================

  /**
   * 添加版本标签
   */
  async addVersionTag(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json(errorResponse('Unauthorized', 401));
        return;
      }

      const { versionId } = req.params;
      const { name, description, color } = req.body;

      if (!name) {
        res.status(400).json(errorResponse('Tag name is required', 400));
        return;
      }

      const tag = await versionService.addVersionTag(
        versionId,
        userId,
        name,
        description,
        color
      );

      res.status(201).json(successResponse(tag, 'Tag added successfully'));
    } catch (error) {
      logger.error('Add version tag error:', error);
      res.status(500).json(errorResponse(
        error instanceof Error ? error.message : 'Failed to add tag',
        500
      ));
    }
  }

  /**
   * 获取版本标签
   */
  async getVersionTags(req: Request, res: Response): Promise<void> {
    try {
      const { versionId } = req.params;

      const tags = await versionService.getVersionTags(versionId);

      res.json(successResponse(tags, 'Tags retrieved successfully'));
    } catch (error) {
      logger.error('Get version tags error:', error);
      res.status(500).json(errorResponse(
        error instanceof Error ? error.message : 'Failed to get tags',
        500
      ));
    }
  }

  /**
   * 删除版本标签
   */
  async removeVersionTag(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json(errorResponse('Unauthorized', 401));
        return;
      }

      const { tagId } = req.params;

      await versionService.removeVersionTag(tagId, userId);

      res.json(successResponse(null, 'Tag removed successfully'));
    } catch (error) {
      logger.error('Remove version tag error:', error);
      res.status(500).json(errorResponse(
        error instanceof Error ? error.message : 'Failed to remove tag',
        500
      ));
    }
  }

  // ==================== 自动保存 ====================

  /**
   * 获取自动保存配置
   */
  async getAutoSaveConfig(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json(errorResponse('Unauthorized', 401));
        return;
      }

      const { documentId } = req.query;

      const config = await autoSaveService.getOrCreateConfig(
        userId,
        documentId as string
      );

      res.json(successResponse(config, 'Auto-save config retrieved'));
    } catch (error) {
      logger.error('Get auto-save config error:', error);
      res.status(500).json(errorResponse(
        error instanceof Error ? error.message : 'Failed to get config',
        500
      ));
    }
  }

  /**
   * 更新自动保存配置
   */
  async updateAutoSaveConfig(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json(errorResponse('Unauthorized', 401));
        return;
      }

      const { documentId } = req.query;
      const { enabled, intervalSeconds, maxVersions, keepDays } = req.body;

      const config = await autoSaveService.updateConfig(
        userId,
        {
          enabled,
          intervalSeconds,
          maxVersions,
          keepDays
        },
        documentId as string
      );

      res.json(successResponse(config, 'Auto-save config updated'));
    } catch (error) {
      logger.error('Update auto-save config error:', error);
      res.status(500).json(errorResponse(
        error instanceof Error ? error.message : 'Failed to update config',
        500
      ));
    }
  }

  /**
   * 手动保存
   */
  async manualSave(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json(errorResponse('Unauthorized', 401));
        return;
      }

      const { documentId, branchId, title, content, commitMessage } = req.body;

      if (!documentId || !branchId || !title || content === undefined) {
        res.status(400).json(errorResponse(
          'Missing required fields: documentId, branchId, title, content',
          400
        ));
        return;
      }

      await autoSaveService.saveNow(
        userId,
        documentId,
        branchId,
        title,
        content,
        commitMessage
      );

      res.json(successResponse(null, 'Document saved successfully'));
    } catch (error) {
      logger.error('Manual save error:', error);
      res.status(500).json(errorResponse(
        error instanceof Error ? error.message : 'Failed to save',
        500
      ));
    }
  }

  /**
   * 获取自动保存历史
   */
  async getAutoSaveHistory(req: Request, res: Response): Promise<void> {
    try {
      const { documentId } = req.params;
      const { branchId, limit = '10' } = req.query;

      const history = await autoSaveService.getAutoSaveHistory(
        documentId,
        branchId as string,
        parseInt(limit as string)
      );

      res.json(successResponse(history, 'Auto-save history retrieved'));
    } catch (error) {
      logger.error('Get auto-save history error:', error);
      res.status(500).json(errorResponse(
        error instanceof Error ? error.message : 'Failed to get history',
        500
      ));
    }
  }

  // ==================== 统计与导出 ====================

  /**
   * 获取版本统计
   */
  async getVersionStats(req: Request, res: Response): Promise<void> {
    try {
      const { documentId } = req.params;

      const stats = await versionService.getVersionStats(documentId);

      res.json(successResponse(stats, 'Version stats retrieved successfully'));
    } catch (error) {
      logger.error('Get version stats error:', error);
      res.status(500).json(errorResponse(
        error instanceof Error ? error.message : 'Failed to get stats',
        500
      ));
    }
  }

  /**
   * 导出版本
   */
  async exportVersion(req: Request, res: Response): Promise<void> {
    try {
      const { versionId } = req.params;
      const {
        format = 'json',
        includeMetadata = 'true'
      } = req.query;

      const { content, filename, mimeType } = await versionService.exportVersion(
        versionId,
        {
          format: format as 'json' | 'markdown' | 'txt',
          includeMetadata: includeMetadata === 'true'
        }
      );

      res.setHeader('Content-Type', mimeType);
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(content);
    } catch (error) {
      logger.error('Export version error:', error);
      res.status(500).json(errorResponse(
        error instanceof Error ? error.message : 'Failed to export version',
        500
      ));
    }
  }
}

export default new VersionController();
