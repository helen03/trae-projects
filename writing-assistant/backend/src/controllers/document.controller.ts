/**
 * 文档管理控制器
 */

import { Request, Response, NextFunction } from 'express';
import { DocumentManager } from '../services/document';
import { getPrismaClient } from '../models/prisma';
import { asyncHandler, NotFoundError, ValidationError } from '../utils/errors';
import { createLogger } from '../utils/logger';
import { successResponse, paginatedResponse } from '../utils/response';

const logger = createLogger('DocumentController');

// 获取服务实例
const getDocumentManager = () => {
  const prisma = getPrismaClient();
  return new DocumentManager(prisma);
};

export class DocumentController {
  // ==================== 项目相关 ====================

  /**
   * 创建项目
   */
  createProject = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const { name, description, coverImage } = req.body;

    const manager = getDocumentManager();
    const project = await manager.project.createProject(userId, {
      name,
      description,
      coverImage,
    });

    successResponse(res, project, '项目创建成功', 201);
  });

  /**
   * 获取项目列表
   */
  getProjects = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const {
      page = 1,
      limit = 20,
      status = 'ALL',
      search,
      sortBy = 'updatedAt',
      sortOrder = 'desc',
    } = req.query;

    const manager = getDocumentManager();
    const result = await manager.project.getProjects(userId, {
      page: parseInt(page as string, 10),
      limit: parseInt(limit as string, 10),
      status: status as 'ACTIVE' | 'ARCHIVED' | 'ALL',
      search: search as string,
      sortBy: sortBy as 'name' | 'createdAt' | 'updatedAt',
      sortOrder: sortOrder as 'asc' | 'desc',
    });

    paginatedResponse(
      res,
      result.items,
      result.pagination,
      '获取项目列表成功'
    );
  });

  /**
   * 获取项目详情
   */
  getProject = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const { projectId } = req.params;

    const manager = getDocumentManager();
    const project = await manager.project.getProject(userId, projectId);

    successResponse(res, project, '获取项目详情成功');
  });

  /**
   * 更新项目
   */
  updateProject = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const { projectId } = req.params;
    const { name, description, coverImage, status } = req.body;

    const manager = getDocumentManager();
    const project = await manager.project.updateProject(userId, projectId, {
      name,
      description,
      coverImage,
      status,
    });

    successResponse(res, project, '项目更新成功');
  });

  /**
   * 删除项目（移动到回收站）
   */
  deleteProject = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const { projectId } = req.params;

    const manager = getDocumentManager();
    await manager.project.deleteProject(userId, projectId);

    successResponse(res, null, '项目已删除');
  });

  /**
   * 归档项目
   */
  archiveProject = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const { projectId } = req.params;

    const manager = getDocumentManager();
    const project = await manager.project.archiveProject(userId, projectId);

    successResponse(res, project, '项目已归档');
  });

  /**
   * 恢复归档项目
   */
  unarchiveProject = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const { projectId } = req.params;

    const manager = getDocumentManager();
    const project = await manager.project.unarchiveProject(userId, projectId);

    successResponse(res, project, '项目已恢复');
  });

  // ==================== 文件夹相关 ====================

  /**
   * 创建文件夹
   */
  createFolder = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const { projectId, name, parentId, sortOrder } = req.body;

    const manager = getDocumentManager();
    const folder = await manager.folder.createFolder(userId, {
      projectId,
      name,
      parentId,
      sortOrder,
    });

    successResponse(res, folder, '文件夹创建成功', 201);
  });

  /**
   * 获取文件夹详情
   */
  getFolder = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const { folderId } = req.params;

    const manager = getDocumentManager();
    const folder = await manager.folder.getFolder(userId, folderId);

    successResponse(res, folder, '获取文件夹详情成功');
  });

  /**
   * 获取项目文件夹树
   */
  getFolderTree = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const { projectId } = req.params;

    const manager = getDocumentManager();
    const tree = await manager.folder.getFolderTree(userId, projectId);

    successResponse(res, tree, '获取文件夹树成功');
  });

  /**
   * 更新文件夹
   */
  updateFolder = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const { folderId } = req.params;
    const { name, parentId, sortOrder } = req.body;

    const manager = getDocumentManager();
    const folder = await manager.folder.updateFolder(userId, folderId, {
      name,
      parentId,
      sortOrder,
    });

    successResponse(res, folder, '文件夹更新成功');
  });

  /**
   * 删除文件夹（移动到回收站）
   */
  deleteFolder = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const { folderId } = req.params;

    const manager = getDocumentManager();
    await manager.folder.deleteFolder(userId, folderId);

    successResponse(res, null, '文件夹已删除');
  });

  /**
   * 移动文件夹
   */
  moveFolder = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const { folderId } = req.params;
    const { targetParentId } = req.body;

    const manager = getDocumentManager();
    const folder = await manager.folder.moveFolder(userId, folderId, targetParentId);

    successResponse(res, folder, '文件夹移动成功');
  });

  // ==================== 文档相关 ====================

  /**
   * 创建文档
   */
  createDocument = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const { projectId, folderId, title, content, status } = req.body;

    const manager = getDocumentManager();
    const document = await manager.document.createDocument(userId, {
      projectId,
      folderId,
      title,
      content,
      status,
    });

    successResponse(res, document, '文档创建成功', 201);
  });

  /**
   * 获取文档列表
   */
  getDocuments = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.userId;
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
    } = req.query;

    const manager = getDocumentManager();
    const result = await manager.document.getDocuments(userId, {
      page: parseInt(page as string, 10),
      limit: parseInt(limit as string, 10),
      projectId: projectId as string,
      folderId: folderId as string | 'root' | 'all',
      status: status as 'DRAFT' | 'PUBLISHED' | 'ARCHIVED' | 'ALL',
      isFavorite: isFavorite !== undefined ? isFavorite === 'true' : undefined,
      search: search as string,
      sortBy: sortBy as 'title' | 'createdAt' | 'updatedAt' | 'wordCount',
      sortOrder: sortOrder as 'asc' | 'desc',
    });

    paginatedResponse(
      res,
      result.items,
      result.pagination,
      '获取文档列表成功'
    );
  });

  /**
   * 获取文档详情
   */
  getDocument = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const { documentId } = req.params;

    const manager = getDocumentManager();
    const document = await manager.document.getDocument(userId, documentId);

    successResponse(res, document, '获取文档详情成功');
  });

  /**
   * 获取文档内容（用于编辑）
   */
  getDocumentContent = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const { documentId } = req.params;

    const manager = getDocumentManager();
    const document = await manager.document.getDocumentContent(userId, documentId);

    successResponse(res, document, '获取文档内容成功');
  });

  /**
   * 更新文档
   */
  updateDocument = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const { documentId } = req.params;
    const { title, content, folderId, status, isFavorite, sortOrder } = req.body;

    const manager = getDocumentManager();
    const document = await manager.document.updateDocument(userId, documentId, {
      title,
      content,
      folderId,
      status,
      isFavorite,
      sortOrder,
    });

    successResponse(res, document, '文档更新成功');
  });

  /**
   * 删除文档（移动到回收站）
   */
  deleteDocument = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const { documentId } = req.params;

    const manager = getDocumentManager();
    await manager.document.deleteDocument(userId, documentId);

    successResponse(res, null, '文档已删除');
  });

  /**
   * 批量删除文档
   */
  batchDeleteDocuments = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const { documentIds } = req.body;

    if (!Array.isArray(documentIds) || documentIds.length === 0) {
      throw new ValidationError('请提供要删除的文档ID列表');
    }

    const manager = getDocumentManager();
    const result = await manager.document.batchDeleteDocuments(userId, documentIds);

    successResponse(res, result, `成功删除 ${result.success} 个文档`);
  });

  /**
   * 搜索文档
   */
  searchDocuments = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const { q: query, projectId, page = 1, limit = 20 } = req.query;

    if (!query) {
      throw new ValidationError('搜索关键词不能为空');
    }

    const manager = getDocumentManager();
    const result = await manager.document.searchDocuments(userId, {
      query: query as string,
      projectId: projectId as string,
      page: parseInt(page as string, 10),
      limit: parseInt(limit as string, 10),
    });

    paginatedResponse(
      res,
      result.documents,
      {
        page: result.page,
        limit: result.limit,
        total: result.total,
        totalPages: Math.ceil(result.total / parseInt(limit as string, 10)),
      },
      '搜索成功'
    );
  });

  /**
   * 切换收藏状态
   */
  toggleFavorite = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const { documentId } = req.params;

    const manager = getDocumentManager();
    const document = await manager.document.toggleFavorite(userId, documentId);

    successResponse(res, document, document.isFavorite ? '已添加到收藏' : '已取消收藏');
  });

  /**
   * 移动文档
   */
  moveDocument = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const { documentId } = req.params;
    const { targetFolderId } = req.body;

    const manager = getDocumentManager();
    const document = await manager.document.moveDocument(userId, documentId, targetFolderId);

    successResponse(res, document, '文档移动成功');
  });

  /**
   * 复制文档
   */
  copyDocument = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const { documentId } = req.params;
    const { targetProjectId, targetFolderId } = req.body;

    const manager = getDocumentManager();
    const document = await manager.document.copyDocument(
      userId,
      documentId,
      targetProjectId,
      targetFolderId
    );

    successResponse(res, document, '文档复制成功', 201);
  });

  // ==================== 版本管理 ====================

  /**
   * 获取文档版本列表
   */
  getDocumentVersions = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const { documentId } = req.params;
    const { page = 1, limit = 20 } = req.query;

    const manager = getDocumentManager();
    const result = await manager.document.getDocumentVersions(userId, documentId, {
      page: parseInt(page as string, 10),
      limit: parseInt(limit as string, 10),
    });

    paginatedResponse(res, result.items, result.pagination, '获取版本列表成功');
  });

  /**
   * 获取指定版本内容
   */
  getVersionContent = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const { documentId, versionId } = req.params;

    const manager = getDocumentManager();
    const version = await manager.document.getVersionContent(userId, documentId, versionId);

    successResponse(res, version, '获取版本内容成功');
  });

  /**
   * 恢复到指定版本
   */
  restoreVersion = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const { documentId, versionId } = req.params;

    const manager = getDocumentManager();
    const document = await manager.document.restoreVersion(userId, documentId, versionId);

    successResponse(res, document, '版本恢复成功');
  });

  // ==================== 导入导出 ====================

  /**
   * 导入文档
   */
  importDocument = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const { projectId, folderId } = req.body;

    if (!req.file) {
      throw new ValidationError('请上传文件');
    }

    const file = req.file;
    const fileType = this.getFileTypeFromExtension(file.originalname);

    if (!fileType) {
      throw new ValidationError('不支持的文件格式');
    }

    const manager = getDocumentManager();
    const result = await manager.importExport.importDocument(userId, {
      projectId,
      folderId,
      filePath: file.path,
      originalName: file.originalname,
      fileType,
      fileSize: file.size,
    });

    if (!result.success) {
      throw new ValidationError(result.error || '导入失败');
    }

    successResponse(res, result, '文档导入成功', 201);
  });

  /**
   * 导出文档
   */
  exportDocument = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const { documentId } = req.params;
    const { fileType } = req.body;

    if (!fileType) {
      throw new ValidationError('请指定导出格式');
    }

    const manager = getDocumentManager();
    const result = await manager.importExport.exportDocument(userId, {
      documentId,
      fileType,
    });

    if (!result.success) {
      throw new ValidationError(result.error || '导出失败');
    }

    successResponse(res, result, '文档导出成功');
  });

  /**
   * 下载导出文件
   */
  downloadExport = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const { exportId } = req.params;

    const manager = getDocumentManager();
    const { filePath, fileName } = await manager.importExport.getExportFile(userId, exportId);

    res.download(filePath, fileName);
  });

  /**
   * 从文件名获取文件类型
   */
  private getFileTypeFromExtension(filename: string): 'DOCX' | 'DOC' | 'MD' | 'TXT' | 'RTF' | null {
    const ext = filename.split('.').pop()?.toLowerCase();
    const typeMap: Record<string, 'DOCX' | 'DOC' | 'MD' | 'TXT' | 'RTF'> = {
      docx: 'DOCX',
      doc: 'DOC',
      md: 'MD',
      txt: 'TXT',
      rtf: 'RTF',
    };
    return typeMap[ext || ''] || null;
  }

  // ==================== 回收站 ====================

  /**
   * 获取回收站列表
   */
  getRecycleBin = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const { page = 1, limit = 20, itemType } = req.query;

    const manager = getDocumentManager();
    const result = await manager.recycleBin.getRecycleBinItems(userId, {
      page: parseInt(page as string, 10),
      limit: parseInt(limit as string, 10),
      itemType: itemType as 'PROJECT' | 'FOLDER' | 'DOCUMENT',
    });

    paginatedResponse(res, result.items, result.pagination, '获取回收站列表成功');
  });

  /**
   * 恢复回收站项目
   */
  restoreRecycleItem = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const { itemId } = req.params;
    const { targetProjectId, targetFolderId } = req.body;

    const manager = getDocumentManager();
    const result = await manager.recycleBin.restoreItem(userId, itemId, {
      targetProjectId,
      targetFolderId,
    });

    if (!result.success) {
      throw new ValidationError(result.error || '恢复失败');
    }

    successResponse(res, result, '项目恢复成功');
  });

  /**
   * 彻底删除回收站项目
   */
  permanentlyDeleteItem = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const { itemId } = req.params;

    const manager = getDocumentManager();
    await manager.recycleBin.permanentlyDeleteItem(userId, itemId);

    successResponse(res, null, '项目已彻底删除');
  });

  /**
   * 批量恢复回收站项目
   */
  batchRestoreItems = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const { itemIds, targetProjectId, targetFolderId } = req.body;

    if (!Array.isArray(itemIds) || itemIds.length === 0) {
      throw new ValidationError('请提供要恢复的项目ID列表');
    }

    const manager = getDocumentManager();
    const result = await manager.recycleBin.batchRestoreItems(userId, itemIds, {
      targetProjectId,
      targetFolderId,
    });

    successResponse(res, result, `成功恢复 ${result.success} 个项目`);
  });

  /**
   * 批量彻底删除
   */
  batchPermanentlyDelete = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const { itemIds } = req.body;

    if (!Array.isArray(itemIds) || itemIds.length === 0) {
      throw new ValidationError('请提供要删除的项目ID列表');
    }

    const manager = getDocumentManager();
    const result = await manager.recycleBin.batchPermanentlyDelete(userId, itemIds);

    successResponse(res, result, `成功彻底删除 ${result.success} 个项目`);
  });

  /**
   * 清空回收站
   */
  emptyRecycleBin = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.userId;

    const manager = getDocumentManager();
    const result = await manager.recycleBin.emptyRecycleBin(userId);

    successResponse(res, result, `回收站已清空，删除 ${result.deleted} 个项目`);
  });

  /**
   * 获取回收站统计
   */
  getRecycleBinStats = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.userId;

    const manager = getDocumentManager();
    const stats = await manager.recycleBin.getRecycleBinStats(userId);

    successResponse(res, stats, '获取回收站统计成功');
  });

  // ==================== 统计 ====================

  /**
   * 获取文档统计
   */
  getDocumentStats = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.userId;

    const manager = getDocumentManager();
    const stats = await manager.document.getDocumentStats(userId);

    successResponse(res, stats, '获取文档统计成功');
  });
}

export default new DocumentController();
