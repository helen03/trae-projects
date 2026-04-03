/**
 * 文档服务 - 管理用户的写作文档
 */

import { PrismaClient, Document, DocumentStatus, Prisma } from '@prisma/client';
import { NotFoundError, ConflictError, ValidationError, AuthorizationError } from '../../utils/errors';
import { createLogger } from '../../utils/logger';
import {
  CreateDocumentInput,
  UpdateDocumentInput,
  DocumentQueryParams,
  DocumentWithVersion,
  CreateVersionInput,
  VersionQueryParams,
  PaginatedResult,
  SearchDocumentsParams,
  SearchResult,
  DocumentStats,
  documentSelect,
  documentVersionSelect,
} from './types';

const logger = createLogger('DocumentService');

export class DocumentService {
  constructor(private prisma: PrismaClient) {}

  /**
   * 计算字数和字符数
   */
  private calculateCounts(content: string): { wordCount: number; charCount: number } {
    // 中文字符计数
    const chineseChars = (content.match(/[\u4e00-\u9fa5]/g) || []).length;
    // 英文单词计数（简化处理）
    const englishWords = (content.match(/[a-zA-Z]+/g) || []).length;
    // 总字符数（包括空格和标点）
    const charCount = content.length;

    return {
      wordCount: chineseChars + englishWords,
      charCount,
    };
  }

  /**
   * 创建新文档
   */
  async createDocument(userId: string, input: CreateDocumentInput): Promise<Document> {
    const { projectId, folderId, title, content = '', status = DocumentStatus.DRAFT } = input;

    // 检查项目是否存在且属于当前用户
    const project = await this.prisma.project.findFirst({
      where: {
        id: projectId,
        userId,
        deletedAt: null,
      },
    });

    if (!project) {
      throw new NotFoundError('项目');
    }

    // 如果指定了文件夹，检查文件夹是否存在
    if (folderId) {
      const folder = await this.prisma.folder.findFirst({
        where: {
          id: folderId,
          projectId,
          deletedAt: null,
        },
      });

      if (!folder) {
        throw new NotFoundError('文件夹');
      }
    }

    // 计算字数
    const { wordCount, charCount } = this.calculateCounts(content);

    // 获取当前最大排序号
    const lastDoc = await this.prisma.document.findFirst({
      where: {
        projectId,
        folderId: folderId || null,
        deletedAt: null,
      },
      orderBy: { sortOrder: 'desc' },
      select: { sortOrder: true },
    });

    const sortOrder = (lastDoc?.sortOrder || 0) + 1;

    const document = await this.prisma.document.create({
      data: {
        projectId,
        userId,
        folderId: folderId || null,
        title,
        content,
        wordCount,
        charCount,
        status,
        sortOrder,
      },
      select: documentSelect,
    });

    // 创建初始版本
    await this.prisma.documentVersion.create({
      data: {
        documentId: document.id,
        userId,
        title,
        content,
        wordCount,
        charCount,
        version: 1,
        changeSummary: '创建文档',
      },
    });

    logger.info(`Document created: ${document.id} in project: ${projectId}`);
    return document;
  }

  /**
   * 获取文档详情
   */
  async getDocument(userId: string, documentId: string): Promise<DocumentWithVersion> {
    const document = await this.prisma.document.findFirst({
      where: {
        id: documentId,
        userId,
        deletedAt: null,
      },
      select: {
        ...documentSelect,
        _count: {
          select: { versions: true },
        },
      },
    });

    if (!document) {
      throw new NotFoundError('文档');
    }

    return {
      ...document,
      versionCount: document._count.versions,
    };
  }

  /**
   * 获取文档内容（用于编辑）
   */
  async getDocumentContent(userId: string, documentId: string): Promise<Document> {
    const document = await this.prisma.document.findFirst({
      where: {
        id: documentId,
        userId,
        deletedAt: null,
      },
      select: documentSelect,
    });

    if (!document) {
      throw new NotFoundError('文档');
    }

    return document;
  }

  /**
   * 更新文档
   */
  async updateDocument(
    userId: string,
    documentId: string,
    input: UpdateDocumentInput
  ): Promise<Document> {
    const { title, content, folderId, status, isFavorite, sortOrder } = input;

    const document = await this.prisma.document.findFirst({
      where: {
        id: documentId,
        userId,
        deletedAt: null,
      },
    });

    if (!document) {
      throw new NotFoundError('文档');
    }

    // 如果更改文件夹，验证目标文件夹
    if (folderId !== undefined && folderId !== document.folderId) {
      if (folderId) {
        const folder = await this.prisma.folder.findFirst({
          where: {
            id: folderId,
            projectId: document.projectId,
            deletedAt: null,
          },
        });

        if (!folder) {
          throw new NotFoundError('目标文件夹');
        }
      }
    }

    // 计算新的字数统计
    let wordCount = document.wordCount;
    let charCount = document.charCount;
    if (content !== undefined && content !== document.content) {
      const counts = this.calculateCounts(content);
      wordCount = counts.wordCount;
      charCount = counts.charCount;
    }

    const updatedDocument = await this.prisma.document.update({
      where: { id: documentId },
      data: {
        ...(title !== undefined && { title }),
        ...(content !== undefined && { content }),
        ...(folderId !== undefined && { folderId: folderId || null }),
        ...(status !== undefined && { status }),
        ...(isFavorite !== undefined && { isFavorite }),
        ...(sortOrder !== undefined && { sortOrder }),
        ...(content !== undefined && { wordCount }),
        ...(content !== undefined && { charCount }),
      },
      select: documentSelect,
    });

    // 如果内容有变化，创建新版本
    if (content !== undefined && content !== document.content) {
      const lastVersion = await this.prisma.documentVersion.findFirst({
        where: { documentId },
        orderBy: { version: 'desc' },
        select: { version: true },
      });

      await this.prisma.documentVersion.create({
        data: {
          documentId,
          userId,
          title: title || document.title,
          content,
          wordCount,
          charCount,
          version: (lastVersion?.version || 0) + 1,
          changeSummary: '编辑文档',
        },
      });
    }

    logger.info(`Document updated: ${documentId}`);
    return updatedDocument;
  }

  /**
   * 获取文档列表
   */
  async getDocuments(
    userId: string,
    params: DocumentQueryParams = {}
  ): Promise<PaginatedResult<Document>> {
    const {
      page = 1,
      limit = 20,
      projectId,
      folderId,
      status = 'ALL',
      isFavorite,
      search,
      sortBy = 'updatedAt',
      sortOrder = 'desc',
    } = params;

    const where: Prisma.DocumentWhereInput = {
      userId,
      deletedAt: null,
    };

    // 项目筛选
    if (projectId) {
      where.projectId = projectId;
    }

    // 文件夹筛选
    if (folderId === 'root') {
      where.folderId = null;
    } else if (folderId && folderId !== 'all') {
      where.folderId = folderId;
    }

    // 状态筛选
    if (status !== 'ALL') {
      where.status = status as DocumentStatus;
    }

    // 收藏筛选
    if (isFavorite !== undefined) {
      where.isFavorite = isFavorite;
    }

    // 搜索筛选
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { content: { contains: search, mode: 'insensitive' } },
      ];
    }

    // 排序配置
    const orderBy: Prisma.DocumentOrderByWithRelationInput = {};
    if (sortBy === 'title') {
      orderBy.title = sortOrder;
    } else if (sortBy === 'createdAt') {
      orderBy.createdAt = sortOrder;
    } else if (sortBy === 'wordCount') {
      orderBy.wordCount = sortOrder;
    } else {
      orderBy.updatedAt = sortOrder;
    }

    // 查询总数
    const total = await this.prisma.document.count({ where });

    // 查询文档列表
    const documents = await this.prisma.document.findMany({
      where,
      orderBy,
      skip: (page - 1) * limit,
      take: limit,
      select: documentSelect,
    });

    return {
      items: documents,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * 搜索文档（全文搜索）
   */
  async searchDocuments(
    userId: string,
    params: SearchDocumentsParams
  ): Promise<SearchResult> {
    const { query, projectId, page = 1, limit = 20 } = params;

    if (!query || query.trim().length === 0) {
      throw new ValidationError('搜索关键词不能为空');
    }

    const where: Prisma.DocumentWhereInput = {
      userId,
      deletedAt: null,
      OR: [
        { title: { contains: query, mode: 'insensitive' } },
        { content: { contains: query, mode: 'insensitive' } },
      ],
    };

    if (projectId) {
      where.projectId = projectId;
    }

    const total = await this.prisma.document.count({ where });

    const documents = await this.prisma.document.findMany({
      where,
      orderBy: { updatedAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
      select: documentSelect,
    });

    return {
      documents,
      total,
      page,
      limit,
    };
  }

  /**
   * 删除文档（软删除）
   */
  async deleteDocument(userId: string, documentId: string): Promise<void> {
    const document = await this.prisma.document.findFirst({
      where: {
        id: documentId,
        userId,
        deletedAt: null,
      },
    });

    if (!document) {
      throw new NotFoundError('文档');
    }

    await this.prisma.$transaction(async (tx) => {
      const now = new Date();
      const expiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

      // 添加到回收站
      await tx.recycleBin.create({
        data: {
          userId,
          itemType: 'DOCUMENT',
          itemId: documentId,
          itemData: JSON.stringify(document),
          originalPath: await this.getDocumentPath(documentId),
          deletedAt: now,
          expiresAt,
        },
      });

      // 软删除文档
      await tx.document.update({
        where: { id: documentId },
        data: {
          deletedAt: now,
        },
      });
    });

    logger.info(`Document deleted (soft): ${documentId}`);
  }

  /**
   * 批量删除文档
   */
  async batchDeleteDocuments(userId: string, documentIds: string[]): Promise<{ success: number; failed: number }> {
    let success = 0;
    let failed = 0;

    for (const documentId of documentIds) {
      try {
        await this.deleteDocument(userId, documentId);
        success++;
      } catch (error) {
        failed++;
        logger.error(`Failed to delete document: ${documentId}`, { error });
      }
    }

    return { success, failed };
  }

  /**
   * 获取文档路径
   */
  private async getDocumentPath(documentId: string): Promise<string> {
    const document = await this.prisma.document.findUnique({
      where: { id: documentId },
      include: {
        project: {
          select: { name: true },
        },
        folder: {
          select: { name: true },
        },
      },
    });

    if (!document) return '';

    const parts = [document.project.name];
    if (document.folder) {
      parts.push(document.folder.name);
    }
    parts.push(document.title);

    return parts.join(' / ');
  }

  /**
   * 切换收藏状态
   */
  async toggleFavorite(userId: string, documentId: string): Promise<Document> {
    const document = await this.prisma.document.findFirst({
      where: {
        id: documentId,
        userId,
        deletedAt: null,
      },
    });

    if (!document) {
      throw new NotFoundError('文档');
    }

    const updatedDocument = await this.prisma.document.update({
      where: { id: documentId },
      data: {
        isFavorite: !document.isFavorite,
      },
      select: documentSelect,
    });

    logger.info(`Document favorite toggled: ${documentId}, isFavorite: ${updatedDocument.isFavorite}`);
    return updatedDocument;
  }

  /**
   * 移动文档
   */
  async moveDocument(
    userId: string,
    documentId: string,
    targetFolderId: string | null
  ): Promise<Document> {
    const document = await this.prisma.document.findFirst({
      where: {
        id: documentId,
        userId,
        deletedAt: null,
      },
    });

    if (!document) {
      throw new NotFoundError('文档');
    }

    // 验证目标文件夹
    if (targetFolderId) {
      const folder = await this.prisma.folder.findFirst({
        where: {
          id: targetFolderId,
          projectId: document.projectId,
          deletedAt: null,
        },
      });

      if (!folder) {
        throw new NotFoundError('目标文件夹');
      }
    }

    const updatedDocument = await this.prisma.document.update({
      where: { id: documentId },
      data: {
        folderId: targetFolderId,
      },
      select: documentSelect,
    });

    logger.info(`Document moved: ${documentId} to folder: ${targetFolderId}`);
    return updatedDocument;
  }

  /**
   * 复制文档
   */
  async copyDocument(
    userId: string,
    documentId: string,
    targetProjectId?: string,
    targetFolderId?: string | null
  ): Promise<Document> {
    const document = await this.prisma.document.findFirst({
      where: {
        id: documentId,
        userId,
        deletedAt: null,
      },
    });

    if (!document) {
      throw new NotFoundError('文档');
    }

    const projectId = targetProjectId || document.projectId;
    const folderId = targetFolderId !== undefined ? targetFolderId : document.folderId;

    // 验证目标项目
    if (targetProjectId) {
      const project = await this.prisma.project.findFirst({
        where: {
          id: targetProjectId,
          userId,
          deletedAt: null,
        },
      });

      if (!project) {
        throw new NotFoundError('目标项目');
      }
    }

    // 验证目标文件夹
    if (folderId) {
      const folder = await this.prisma.folder.findFirst({
        where: {
          id: folderId,
          projectId,
          deletedAt: null,
        },
      });

      if (!folder) {
        throw new NotFoundError('目标文件夹');
      }
    }

    // 获取当前最大排序号
    const lastDoc = await this.prisma.document.findFirst({
      where: {
        projectId,
        folderId: folderId || null,
        deletedAt: null,
      },
      orderBy: { sortOrder: 'desc' },
      select: { sortOrder: true },
    });

    const sortOrder = (lastDoc?.sortOrder || 0) + 1;

    // 创建副本
    const copiedDocument = await this.prisma.document.create({
      data: {
        projectId,
        userId,
        folderId: folderId || null,
        title: `${document.title} (副本)`,
        content: document.content,
        wordCount: document.wordCount,
        charCount: document.charCount,
        status: DocumentStatus.DRAFT,
        sortOrder,
      },
      select: documentSelect,
    });

    logger.info(`Document copied: ${documentId} to new document: ${copiedDocument.id}`);
    return copiedDocument;
  }

  // ==================== 版本管理 ====================

  /**
   * 获取文档版本列表
   */
  async getDocumentVersions(
    userId: string,
    documentId: string,
    params: VersionQueryParams = {}
  ): Promise<PaginatedResult<{
    id: string;
    documentId: string;
    title: string;
    wordCount: number;
    charCount: number;
    version: number;
    changeSummary: string | null;
    createdAt: Date;
  }>> {
    const { page = 1, limit = 20 } = params;

    // 验证文档所有权
    const document = await this.prisma.document.findFirst({
      where: {
        id: documentId,
        userId,
        deletedAt: null,
      },
    });

    if (!document) {
      throw new NotFoundError('文档');
    }

    const where = { documentId };

    const total = await this.prisma.documentVersion.count({ where });

    const versions = await this.prisma.documentVersion.findMany({
      where,
      orderBy: { version: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
      select: documentVersionSelect,
    });

    return {
      items: versions,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * 获取指定版本内容
   */
  async getVersionContent(userId: string, documentId: string, versionId: string) {
    // 验证文档所有权
    const document = await this.prisma.document.findFirst({
      where: {
        id: documentId,
        userId,
        deletedAt: null,
      },
    });

    if (!document) {
      throw new NotFoundError('文档');
    }

    const version = await this.prisma.documentVersion.findFirst({
      where: {
        id: versionId,
        documentId,
      },
    });

    if (!version) {
      throw new NotFoundError('版本');
    }

    return version;
  }

  /**
   * 恢复到指定版本
   */
  async restoreVersion(userId: string, documentId: string, versionId: string): Promise<Document> {
    // 验证文档所有权
    const document = await this.prisma.document.findFirst({
      where: {
        id: documentId,
        userId,
        deletedAt: null,
      },
    });

    if (!document) {
      throw new NotFoundError('文档');
    }

    const version = await this.prisma.documentVersion.findFirst({
      where: {
        id: versionId,
        documentId,
      },
    });

    if (!version) {
      throw new NotFoundError('版本');
    }

    // 恢复到指定版本
    const updatedDocument = await this.prisma.document.update({
      where: { id: documentId },
      data: {
        title: version.title,
        content: version.content,
        wordCount: version.wordCount,
        charCount: version.charCount,
      },
      select: documentSelect,
    });

    // 创建新版本记录
    const lastVersion = await this.prisma.documentVersion.findFirst({
      where: { documentId },
      orderBy: { version: 'desc' },
      select: { version: true },
    });

    await this.prisma.documentVersion.create({
      data: {
        documentId,
        userId,
        title: version.title,
        content: version.content,
        wordCount: version.wordCount,
        charCount: version.charCount,
        version: (lastVersion?.version || 0) + 1,
        changeSummary: `恢复到版本 ${version.version}`,
      },
    });

    logger.info(`Document restored to version: ${version.version}, document: ${documentId}`);
    return updatedDocument;
  }

  // ==================== 统计 ====================

  /**
   * 获取文档统计信息
   */
  async getDocumentStats(userId: string): Promise<DocumentStats> {
    // 基础统计
    const totalStats = await this.prisma.document.aggregate({
      where: {
        userId,
        deletedAt: null,
      },
      _count: { id: true },
      _sum: {
        wordCount: true,
        charCount: true,
      },
    });

    // 按状态统计
    const statusStats = await this.prisma.document.groupBy({
      by: ['status'],
      where: {
        userId,
        deletedAt: null,
      },
      _count: { id: true },
    });

    // 按项目统计
    const projectStats = await this.prisma.document.groupBy({
      by: ['projectId'],
      where: {
        userId,
        deletedAt: null,
      },
      _count: { id: true },
    });

    // 获取项目名称
    const projectIds = projectStats.map((s) => s.projectId);
    const projects = await this.prisma.project.findMany({
      where: {
        id: { in: projectIds },
      },
      select: { id: true, name: true },
    });

    const projectMap = new Map(projects.map((p) => [p.id, p.name]));

    // 最近编辑的文档
    const recentDocuments = await this.prisma.document.findMany({
      where: {
        userId,
        deletedAt: null,
      },
      orderBy: { updatedAt: 'desc' },
      take: 5,
      select: documentSelect,
    });

    // 收藏的文档
    const favoriteDocuments = await this.prisma.document.findMany({
      where: {
        userId,
        deletedAt: null,
        isFavorite: true,
      },
      orderBy: { updatedAt: 'desc' },
      take: 5,
      select: documentSelect,
    });

    return {
      totalDocuments: totalStats._count.id,
      totalWordCount: totalStats._sum.wordCount || 0,
      totalCharCount: totalStats._sum.charCount || 0,
      documentsByStatus: statusStats.map((s) => ({
        status: s.status,
        count: s._count.id,
      })),
      documentsByProject: projectStats.map((s) => ({
        projectId: s.projectId,
        projectName: projectMap.get(s.projectId) || '未知项目',
        count: s._count.id,
      })),
      recentDocuments,
      favoriteDocuments,
    };
  }

  /**
   * 验证文档所有权
   */
  async validateDocumentOwnership(userId: string, documentId: string): Promise<boolean> {
    const document = await this.prisma.document.findFirst({
      where: {
        id: documentId,
        userId,
        deletedAt: null,
      },
    });

    return !!document;
  }
}

export default DocumentService;
