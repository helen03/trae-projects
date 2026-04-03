/**
 * 版本控制路由
 * 定义版本控制相关的API端点
 */

import { Router } from 'express';
import { body, param, query } from 'express-validator';
import versionController from '../controllers/version.controller';
import { authenticate } from '../middleware/auth.middleware';
import { validate } from '../middleware/validation.middleware';

const router = Router();

// ==================== 版本管理路由 ====================

// 创建新版本
router.post(
  '/versions',
  authenticate,
  [
    body('documentId').isUUID().withMessage('Valid document ID is required'),
    body('title').trim().notEmpty().withMessage('Title is required'),
    body('content').isString().withMessage('Content is required'),
    body('branchId').optional().isUUID(),
    body('commitMessage').optional().trim(),
    body('tags').optional().isArray(),
    validate
  ],
  versionController.createVersion.bind(versionController)
);

// 获取版本历史
router.get(
  '/documents/:documentId/versions',
  authenticate,
  [
    param('documentId').isUUID(),
    query('branchId').optional().isUUID(),
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('includeAutoSave').optional().isBoolean(),
    validate
  ],
  versionController.getVersionHistory.bind(versionController)
);

// 获取版本详情
router.get(
  '/versions/:versionId',
  authenticate,
  [param('versionId').isUUID(), validate],
  versionController.getVersion.bind(versionController)
);

// 获取特定版本号
router.get(
  '/documents/:documentId/branches/:branchId/versions/:versionNumber',
  authenticate,
  [
    param('documentId').isUUID(),
    param('branchId').isUUID(),
    param('versionNumber').isInt({ min: 1 }),
    validate
  ],
  versionController.getVersionByNumber.bind(versionController)
);

// 回滚到指定版本
router.post(
  '/versions/:versionId/rollback',
  authenticate,
  [
    param('versionId').isUUID(),
    body('documentId').isUUID().withMessage('Document ID is required'),
    body('targetBranchId').optional().isUUID(),
    body('commitMessage').optional().trim(),
    validate
  ],
  versionController.rollbackToVersion.bind(versionController)
);

// 删除版本
router.delete(
  '/versions/:versionId',
  authenticate,
  [param('versionId').isUUID(), validate],
  versionController.deleteVersion.bind(versionController)
);

// ==================== 版本对比路由 ====================

// 对比两个版本
router.get(
  '/compare/:fromVersionId/:toVersionId',
  authenticate,
  [
    param('fromVersionId').isUUID(),
    param('toVersionId').isUUID(),
    query('ignoreWhitespace').optional().isBoolean(),
    query('ignoreCase').optional().isBoolean(),
    query('contextLines').optional().isInt({ min: 0, max: 20 }),
    query('wordLevel').optional().isBoolean(),
    query('charLevel').optional().isBoolean(),
    validate
  ],
  versionController.compareVersions.bind(versionController)
);

// 对比版本与当前内容
router.post(
  '/documents/:documentId/versions/:versionId/compare-current',
  authenticate,
  [
    param('documentId').isUUID(),
    param('versionId').isUUID(),
    body('currentContent').isString().withMessage('Current content is required'),
    validate
  ],
  versionController.compareWithCurrent.bind(versionController)
);

// 获取差异补丁
router.get(
  '/diff/:fromVersionId/:toVersionId/patch',
  authenticate,
  [
    param('fromVersionId').isUUID(),
    param('toVersionId').isUUID(),
    validate
  ],
  versionController.getDiffPatch.bind(versionController)
);

// 生成HTML差异
router.get(
  '/diff/:fromVersionId/:toVersionId/html',
  authenticate,
  [
    param('fromVersionId').isUUID(),
    param('toVersionId').isUUID(),
    validate
  ],
  versionController.generateHtmlDiff.bind(versionController)
);

// ==================== 分支管理路由 ====================

// 创建分支
router.post(
  '/branches',
  authenticate,
  [
    body('documentId').isUUID().withMessage('Document ID is required'),
    body('name').trim().notEmpty().withMessage('Branch name is required'),
    body('description').optional().trim(),
    body('baseVersionId').optional().isUUID(),
    validate
  ],
  versionController.createBranch.bind(versionController)
);

// 获取分支列表
router.get(
  '/documents/:documentId/branches',
  authenticate,
  [param('documentId').isUUID(), validate],
  versionController.getBranches.bind(versionController)
);

// 获取分支详情
router.get(
  '/branches/:branchId',
  authenticate,
  [param('branchId').isUUID(), validate],
  versionController.getBranch.bind(versionController)
);

// 更新分支
router.patch(
  '/branches/:branchId',
  authenticate,
  [
    param('branchId').isUUID(),
    body('name').optional().trim().notEmpty(),
    body('description').optional().trim(),
    body('isProtected').optional().isBoolean(),
    validate
  ],
  versionController.updateBranch.bind(versionController)
);

// 删除分支
router.delete(
  '/branches/:branchId',
  authenticate,
  [param('branchId').isUUID(), validate],
  versionController.deleteBranch.bind(versionController)
);

// 设置默认分支
router.post(
  '/documents/:documentId/branches/:branchId/set-default',
  authenticate,
  [
    param('documentId').isUUID(),
    param('branchId').isUUID(),
    validate
  ],
  versionController.setDefaultBranch.bind(versionController)
);

// ==================== 合并管理路由 ====================

// 创建合并请求
router.post(
  '/merge-requests',
  authenticate,
  [
    body('documentId').isUUID().withMessage('Document ID is required'),
    body('sourceBranchId').isUUID().withMessage('Source branch ID is required'),
    body('targetBranchId').isUUID().withMessage('Target branch ID is required'),
    body('title').trim().notEmpty().withMessage('Title is required'),
    body('description').optional().trim(),
    validate
  ],
  versionController.createMergeRequest.bind(versionController)
);

// 获取合并请求列表
router.get(
  '/documents/:documentId/merge-requests',
  authenticate,
  [
    param('documentId').isUUID(),
    query('status').optional().isIn(['OPEN', 'MERGED', 'REJECTED', 'CONFLICT', 'CLOSED']),
    validate
  ],
  versionController.getMergeRequests.bind(versionController)
);

// 执行合并
router.post(
  '/merge-requests/:mergeRequestId/merge',
  authenticate,
  [
    param('mergeRequestId').isUUID(),
    body('resolution').optional().isObject(),
    validate
  ],
  versionController.executeMerge.bind(versionController)
);

// ==================== 标签管理路由 ====================

// 添加版本标签
router.post(
  '/versions/:versionId/tags',
  authenticate,
  [
    param('versionId').isUUID(),
    body('name').trim().notEmpty().withMessage('Tag name is required'),
    body('description').optional().trim(),
    body('color').optional().isHexColor(),
    validate
  ],
  versionController.addVersionTag.bind(versionController)
);

// 获取版本标签
router.get(
  '/versions/:versionId/tags',
  authenticate,
  [param('versionId').isUUID(), validate],
  versionController.getVersionTags.bind(versionController)
);

// 删除版本标签
router.delete(
  '/tags/:tagId',
  authenticate,
  [param('tagId').isUUID(), validate],
  versionController.removeVersionTag.bind(versionController)
);

// ==================== 自动保存路由 ====================

// 获取自动保存配置
router.get(
  '/auto-save-config',
  authenticate,
  [query('documentId').optional().isUUID(), validate],
  versionController.getAutoSaveConfig.bind(versionController)
);

// 更新自动保存配置
router.patch(
  '/auto-save-config',
  authenticate,
  [
    query('documentId').optional().isUUID(),
    body('enabled').optional().isBoolean(),
    body('intervalSeconds').optional().isInt({ min: 5, max: 300 }),
    body('maxVersions').optional().isInt({ min: 10, max: 200 }),
    body('keepDays').optional().isInt({ min: 1, max: 90 }),
    validate
  ],
  versionController.updateAutoSaveConfig.bind(versionController)
);

// 手动保存
router.post(
  '/save',
  authenticate,
  [
    body('documentId').isUUID().withMessage('Document ID is required'),
    body('branchId').isUUID().withMessage('Branch ID is required'),
    body('title').trim().notEmpty().withMessage('Title is required'),
    body('content').isString().withMessage('Content is required'),
    body('commitMessage').optional().trim(),
    validate
  ],
  versionController.manualSave.bind(versionController)
);

// 获取自动保存历史
router.get(
  '/documents/:documentId/auto-save-history',
  authenticate,
  [
    param('documentId').isUUID(),
    query('branchId').optional().isUUID(),
    query('limit').optional().isInt({ min: 1, max: 50 }),
    validate
  ],
  versionController.getAutoSaveHistory.bind(versionController)
);

// ==================== 统计与导出路由 ====================

// 获取版本统计
router.get(
  '/documents/:documentId/version-stats',
  authenticate,
  [param('documentId').isUUID(), validate],
  versionController.getVersionStats.bind(versionController)
);

// 导出版本
router.get(
  '/versions/:versionId/export',
  authenticate,
  [
    param('versionId').isUUID(),
    query('format').optional().isIn(['json', 'markdown', 'txt']),
    query('includeMetadata').optional().isBoolean(),
    validate
  ],
  versionController.exportVersion.bind(versionController)
);

export default router;
