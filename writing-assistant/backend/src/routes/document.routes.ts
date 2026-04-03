/**
 * 文档管理路由
 */

import { Router } from 'express';
import { body, param, query } from 'express-validator';
import documentController from '../controllers/document.controller';
import { authenticate } from '../middleware/auth.middleware';
import { validate } from '../middleware/validation.middleware';
import multer from 'multer';
import * as path from 'path';

const router = Router();

// 配置 multer 存储
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, process.env.UPLOAD_DIR || '/tmp/uploads');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['.docx', '.doc', '.md', '.txt', '.rtf'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowedTypes.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('不支持的文件类型'));
    }
  },
});

// 所有路由都需要认证
router.use(authenticate);

// ==================== 项目路由 ====================

// 创建项目
router.post(
  '/projects',
  [
    body('name')
      .trim()
      .notEmpty()
      .withMessage('项目名称不能为空')
      .isLength({ max: 100 })
      .withMessage('项目名称不能超过100个字符'),
    body('description')
      .optional()
      .trim()
      .isLength({ max: 500 })
      .withMessage('项目描述不能超过500个字符'),
    validate,
  ],
  documentController.createProject
);

// 获取项目列表
router.get(
  '/projects',
  [
    query('page').optional().isInt({ min: 1 }).toInt(),
    query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
    query('status').optional().isIn(['ACTIVE', 'ARCHIVED', 'ALL']),
    query('search').optional().trim(),
    query('sortBy').optional().isIn(['name', 'createdAt', 'updatedAt']),
    query('sortOrder').optional().isIn(['asc', 'desc']),
    validate,
  ],
  documentController.getProjects
);

// 获取项目详情
router.get(
  '/projects/:projectId',
  [param('projectId').isUUID().withMessage('无效的项目ID'), validate],
  documentController.getProject
);

// 更新项目
router.patch(
  '/projects/:projectId',
  [
    param('projectId').isUUID().withMessage('无效的项目ID'),
    body('name').optional().trim().isLength({ min: 1, max: 100 }),
    body('description').optional().trim().isLength({ max: 500 }),
    body('status').optional().isIn(['ACTIVE', 'ARCHIVED']),
    validate,
  ],
  documentController.updateProject
);

// 删除项目（移动到回收站）
router.delete(
  '/projects/:projectId',
  [param('projectId').isUUID().withMessage('无效的项目ID'), validate],
  documentController.deleteProject
);

// 归档项目
router.post(
  '/projects/:projectId/archive',
  [param('projectId').isUUID().withMessage('无效的项目ID'), validate],
  documentController.archiveProject
);

// 恢复归档项目
router.post(
  '/projects/:projectId/unarchive',
  [param('projectId').isUUID().withMessage('无效的项目ID'), validate],
  documentController.unarchiveProject
);

// ==================== 文件夹路由 ====================

// 创建文件夹
router.post(
  '/folders',
  [
    body('projectId').isUUID().withMessage('无效的项目ID'),
    body('name')
      .trim()
      .notEmpty()
      .withMessage('文件夹名称不能为空')
      .isLength({ max: 100 })
      .withMessage('文件夹名称不能超过100个字符'),
    body('parentId').optional().isUUID().withMessage('无效的父文件夹ID'),
    body('sortOrder').optional().isInt().toInt(),
    validate,
  ],
  documentController.createFolder
);

// 获取文件夹详情
router.get(
  '/folders/:folderId',
  [param('folderId').isUUID().withMessage('无效的文件夹ID'), validate],
  documentController.getFolder
);

// 获取项目文件夹树
router.get(
  '/projects/:projectId/folders',
  [param('projectId').isUUID().withMessage('无效的项目ID'), validate],
  documentController.getFolderTree
);

// 更新文件夹
router.patch(
  '/folders/:folderId',
  [
    param('folderId').isUUID().withMessage('无效的文件夹ID'),
    body('name').optional().trim().isLength({ min: 1, max: 100 }),
    body('parentId').optional({ nullable: true }).isUUID().withMessage('无效的父文件夹ID'),
    body('sortOrder').optional().isInt().toInt(),
    validate,
  ],
  documentController.updateFolder
);

// 删除文件夹（移动到回收站）
router.delete(
  '/folders/:folderId',
  [param('folderId').isUUID().withMessage('无效的文件夹ID'), validate],
  documentController.deleteFolder
);

// 移动文件夹
router.post(
  '/folders/:folderId/move',
  [
    param('folderId').isUUID().withMessage('无效的文件夹ID'),
    body('targetParentId').optional({ nullable: true }).isUUID().withMessage('无效的目标文件夹ID'),
    validate,
  ],
  documentController.moveFolder
);

// ==================== 文档路由 ====================

// 创建文档
router.post(
  '/documents',
  [
    body('projectId').isUUID().withMessage('无效的项目ID'),
    body('folderId').optional({ nullable: true }).isUUID().withMessage('无效的文件夹ID'),
    body('title')
      .trim()
      .notEmpty()
      .withMessage('文档标题不能为空')
      .isLength({ max: 200 })
      .withMessage('文档标题不能超过200个字符'),
    body('content').optional().trim(),
    body('status').optional().isIn(['DRAFT', 'PUBLISHED', 'ARCHIVED']),
    validate,
  ],
  documentController.createDocument
);

// 获取文档列表
router.get(
  '/documents',
  [
    query('page').optional().isInt({ min: 1 }).toInt(),
    query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
    query('projectId').optional().isUUID().withMessage('无效的项目ID'),
    query('folderId').optional(),
    query('status').optional().isIn(['DRAFT', 'PUBLISHED', 'ARCHIVED', 'ALL']),
    query('isFavorite').optional().isBoolean().toBoolean(),
    query('search').optional().trim(),
    query('sortBy').optional().isIn(['title', 'createdAt', 'updatedAt', 'wordCount']),
    query('sortOrder').optional().isIn(['asc', 'desc']),
    validate,
  ],
  documentController.getDocuments
);

// 搜索文档
router.get(
  '/documents/search',
  [
    query('q').trim().notEmpty().withMessage('搜索关键词不能为空'),
    query('projectId').optional().isUUID().withMessage('无效的项目ID'),
    query('page').optional().isInt({ min: 1 }).toInt(),
    query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
    validate,
  ],
  documentController.searchDocuments
);

// 获取文档详情
router.get(
  '/documents/:documentId',
  [param('documentId').isUUID().withMessage('无效的文档ID'), validate],
  documentController.getDocument
);

// 获取文档内容（用于编辑）
router.get(
  '/documents/:documentId/content',
  [param('documentId').isUUID().withMessage('无效的文档ID'), validate],
  documentController.getDocumentContent
);

// 更新文档
router.patch(
  '/documents/:documentId',
  [
    param('documentId').isUUID().withMessage('无效的文档ID'),
    body('title').optional().trim().isLength({ min: 1, max: 200 }),
    body('content').optional().trim(),
    body('folderId').optional({ nullable: true }).isUUID().withMessage('无效的文件夹ID'),
    body('status').optional().isIn(['DRAFT', 'PUBLISHED', 'ARCHIVED']),
    body('isFavorite').optional().isBoolean().toBoolean(),
    body('sortOrder').optional().isInt().toInt(),
    validate,
  ],
  documentController.updateDocument
);

// 删除文档（移动到回收站）
router.delete(
  '/documents/:documentId',
  [param('documentId').isUUID().withMessage('无效的文档ID'), validate],
  documentController.deleteDocument
);

// 批量删除文档
router.post(
  '/documents/batch-delete',
  [
    body('documentIds').isArray({ min: 1 }).withMessage('请提供要删除的文档ID列表'),
    body('documentIds.*').isUUID().withMessage('无效的文档ID'),
    validate,
  ],
  documentController.batchDeleteDocuments
);

// 切换收藏状态
router.post(
  '/documents/:documentId/favorite',
  [param('documentId').isUUID().withMessage('无效的文档ID'), validate],
  documentController.toggleFavorite
);

// 移动文档
router.post(
  '/documents/:documentId/move',
  [
    param('documentId').isUUID().withMessage('无效的文档ID'),
    body('targetFolderId').optional({ nullable: true }).isUUID().withMessage('无效的目标文件夹ID'),
    validate,
  ],
  documentController.moveDocument
);

// 复制文档
router.post(
  '/documents/:documentId/copy',
  [
    param('documentId').isUUID().withMessage('无效的文档ID'),
    body('targetProjectId').optional().isUUID().withMessage('无效的目标项目ID'),
    body('targetFolderId').optional({ nullable: true }).isUUID().withMessage('无效的目标文件夹ID'),
    validate,
  ],
  documentController.copyDocument
);

// ==================== 版本管理路由 ====================

// 获取文档版本列表
router.get(
  '/documents/:documentId/versions',
  [
    param('documentId').isUUID().withMessage('无效的文档ID'),
    query('page').optional().isInt({ min: 1 }).toInt(),
    query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
    validate,
  ],
  documentController.getDocumentVersions
);

// 获取指定版本内容
router.get(
  '/documents/:documentId/versions/:versionId',
  [
    param('documentId').isUUID().withMessage('无效的文档ID'),
    param('versionId').isUUID().withMessage('无效的版本ID'),
    validate,
  ],
  documentController.getVersionContent
);

// 恢复到指定版本
router.post(
  '/documents/:documentId/versions/:versionId/restore',
  [
    param('documentId').isUUID().withMessage('无效的文档ID'),
    param('versionId').isUUID().withMessage('无效的版本ID'),
    validate,
  ],
  documentController.restoreVersion
);

// ==================== 导入导出路由 ====================

// 导入文档
router.post(
  '/documents/import',
  [
    body('projectId').isUUID().withMessage('无效的项目ID'),
    body('folderId').optional({ nullable: true }).isUUID().withMessage('无效的文件夹ID'),
    validate,
  ],
  upload.single('file'),
  documentController.importDocument
);

// 导出文档
router.post(
  '/documents/:documentId/export',
  [
    param('documentId').isUUID().withMessage('无效的文档ID'),
    body('fileType').isIn(['DOCX', 'MD', 'TXT', 'HTML']).withMessage('不支持的导出格式'),
    validate,
  ],
  documentController.exportDocument
);

// 下载导出文件
router.get(
  '/exports/:exportId/download',
  [param('exportId').isUUID().withMessage('无效的导出ID'), validate],
  documentController.downloadExport
);

// ==================== 回收站路由 ====================

// 获取回收站列表
router.get(
  '/recycle-bin',
  [
    query('page').optional().isInt({ min: 1 }).toInt(),
    query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
    query('itemType').optional().isIn(['PROJECT', 'FOLDER', 'DOCUMENT']),
    validate,
  ],
  documentController.getRecycleBin
);

// 恢复回收站项目
router.post(
  '/recycle-bin/:itemId/restore',
  [
    param('itemId').isUUID().withMessage('无效的项目ID'),
    body('targetProjectId').optional().isUUID().withMessage('无效的目标项目ID'),
    body('targetFolderId').optional({ nullable: true }).isUUID().withMessage('无效的目标文件夹ID'),
    validate,
  ],
  documentController.restoreRecycleItem
);

// 彻底删除回收站项目
router.delete(
  '/recycle-bin/:itemId',
  [param('itemId').isUUID().withMessage('无效的项目ID'), validate],
  documentController.permanentlyDeleteItem
);

// 批量恢复回收站项目
router.post(
  '/recycle-bin/batch-restore',
  [
    body('itemIds').isArray({ min: 1 }).withMessage('请提供要恢复的项目ID列表'),
    body('itemIds.*').isUUID().withMessage('无效的项目ID'),
    body('targetProjectId').optional().isUUID().withMessage('无效的目标项目ID'),
    body('targetFolderId').optional({ nullable: true }).isUUID().withMessage('无效的目标文件夹ID'),
    validate,
  ],
  documentController.batchRestoreItems
);

// 批量彻底删除
router.post(
  '/recycle-bin/batch-delete',
  [
    body('itemIds').isArray({ min: 1 }).withMessage('请提供要删除的项目ID列表'),
    body('itemIds.*').isUUID().withMessage('无效的项目ID'),
    validate,
  ],
  documentController.batchPermanentlyDelete
);

// 清空回收站
router.delete('/recycle-bin', documentController.emptyRecycleBin);

// 获取回收站统计
router.get('/recycle-bin/stats', documentController.getRecycleBinStats);

// ==================== 统计路由 ====================

// 获取文档统计
router.get('/stats', documentController.getDocumentStats);

export default router;
