/**
 * 模板市场路由
 */
import { Router } from 'express';
import { body, param, query, validationResult } from 'express-validator';
import multer from 'multer';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import {
  templateService,
  categoryService,
  tagService,
  TemplateMarketStatus,
} from '../services/template-market';
import { authenticate, optionalAuth } from '../middleware/auth.middleware';
import { ApiError } from '../utils';

const router = Router();

// 配置 multer
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/templates/');
  },
  filename: (req, file, cb) => {
    const uniqueName = `${uuidv4()}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/msword',
      'text/markdown',
      'text/plain',
      'application/json',
    ];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type'));
    }
  },
});

// 验证中间件
const validate = (req: any, res: any, next: any) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array(),
    });
  }
  next();
};

// ==================== 模板路由 ====================

// 搜索模板
router.get(
  '/templates',
  optionalAuth,
  [
    query('query').optional().isString().trim(),
    query('categoryId').optional().isUUID(),
    query('tagIds').optional().isString(),
    query('sortBy')
      .optional()
      .isIn(['createdAt', 'updatedAt', 'downloadCount', 'favoriteCount', 'rating', 'viewCount']),
    query('sortOrder').optional().isIn(['asc', 'desc']),
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    validate,
  ],
  async (req, res, next) => {
    try {
      const userId = req.user?.id;
      const tagIds = req.query.tagIds
        ? (req.query.tagIds as string).split(',')
        : undefined;

      const result = await templateService.searchTemplates(
        {
          query: req.query.query as string,
          categoryId: req.query.categoryId as string,
          tagIds,
          sortBy: req.query.sortBy as any,
          sortOrder: req.query.sortOrder as any,
          page: req.query.page ? parseInt(req.query.page as string) : 1,
          limit: req.query.limit ? parseInt(req.query.limit as string) : 20,
        },
        userId
      );

      res.json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }
);

// 获取推荐模板
router.get('/templates/featured', optionalAuth, async (req, res, next) => {
  try {
    const userId = req.user?.id;
    const limit = req.query.limit ? parseInt(req.query.limit as string) : 10;
    const templates = await templateService.getFeaturedTemplates(limit, userId);

    res.json({
      success: true,
      data: templates,
    });
  } catch (error) {
    next(error);
  }
});

// 获取热门模板
router.get('/templates/popular', optionalAuth, async (req, res, next) => {
  try {
    const userId = req.user?.id;
    const limit = req.query.limit ? parseInt(req.query.limit as string) : 10;
    const templates = await templateService.getPopularTemplates(limit, userId);

    res.json({
      success: true,
      data: templates,
    });
  } catch (error) {
    next(error);
  }
});

// 获取最新模板
router.get('/templates/new', optionalAuth, async (req, res, next) => {
  try {
    const userId = req.user?.id;
    const limit = req.query.limit ? parseInt(req.query.limit as string) : 10;
    const templates = await templateService.getNewTemplates(limit, userId);

    res.json({
      success: true,
      data: templates,
    });
  } catch (error) {
    next(error);
  }
});

// 获取模板统计
router.get('/templates/statistics', async (req, res, next) => {
  try {
    const stats = await templateService.getStatistics();

    res.json({
      success: true,
      data: stats,
    });
  } catch (error) {
    next(error);
  }
});

// 获取用户模板统计
router.get('/templates/my-statistics', authenticate, async (req, res, next) => {
  try {
    const userId = req.user!.id;
    const stats = await templateService.getUserStatistics(userId);

    res.json({
      success: true,
      data: stats,
    });
  } catch (error) {
    next(error);
  }
});

// 获取用户收藏的模板
router.get('/templates/favorites', authenticate, async (req, res, next) => {
  try {
    const userId = req.user!.id;
    const page = req.query.page ? parseInt(req.query.page as string) : 1;
    const limit = req.query.limit ? parseInt(req.query.limit as string) : 20;

    const result = await templateService.getUserFavorites(userId, page, limit);

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
});

// 获取模板详情
router.get(
  '/templates/:idOrSlug',
  optionalAuth,
  [param('idOrSlug').isString().trim(), validate],
  async (req, res, next) => {
    try {
      const userId = req.user?.id;
      const { idOrSlug } = req.params;

      // 判断是 ID 还是 slug
      const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(idOrSlug);

      const template = isUUID
        ? await templateService.getTemplateById(idOrSlug, userId)
        : await templateService.getTemplateBySlug(idOrSlug, userId);

      if (!template) {
        throw new ApiError(404, 'Template not found');
      }

      res.json({
        success: true,
        data: template,
      });
    } catch (error) {
      next(error);
    }
  }
);

// 创建模板
router.post(
  '/templates',
  authenticate,
  upload.single('file'),
  [
    body('name').isString().trim().notEmpty().isLength({ max: 100 }),
    body('description').optional().isString().trim(),
    body('summary').optional().isString().trim().isLength({ max: 200 }),
    body('categoryId').isUUID(),
    body('tagIds').optional().isArray(),
    body('content').optional().isString(),
    body('structure').optional().isJSON(),
    body('variables').optional().isJSON(),
    body('version').optional().isString(),
    body('language').optional().isString(),
    body('license').optional().isString(),
    body('authorName').optional().isString().trim(),
    body('authorUrl').optional().isURL(),
    body('isPublic').optional().isBoolean(),
    validate,
  ],
  async (req, res, next) => {
    try {
      const userId = req.user!.id;

      if (!req.file) {
        throw new ApiError(400, 'Template file is required');
      }

      const fileInfo = {
        url: `/uploads/templates/${req.file.filename}`,
        size: req.file.size,
        type: path.extname(req.file.originalname).slice(1),
      };

      const template = await templateService.createTemplate(
        userId,
        {
          name: req.body.name,
          description: req.body.description,
          summary: req.body.summary,
          categoryId: req.body.categoryId,
          tagIds: req.body.tagIds,
          content: req.body.content,
          structure: req.body.structure ? JSON.parse(req.body.structure) : undefined,
          variables: req.body.variables ? JSON.parse(req.body.variables) : undefined,
          version: req.body.version,
          language: req.body.language,
          license: req.body.license,
          authorName: req.body.authorName,
          authorUrl: req.body.authorUrl,
          isPublic: req.body.isPublic,
        },
        fileInfo
      );

      res.status(201).json({
        success: true,
        data: template,
      });
    } catch (error) {
      next(error);
    }
  }
);

// 更新模板
router.patch(
  '/templates/:id',
  authenticate,
  [
    param('id').isUUID(),
    body('name').optional().isString().trim().notEmpty().isLength({ max: 100 }),
    body('description').optional().isString().trim(),
    body('summary').optional().isString().trim().isLength({ max: 200 }),
    body('categoryId').optional().isUUID(),
    body('tagIds').optional().isArray(),
    body('content').optional().isString(),
    body('structure').optional().isJSON(),
    body('variables').optional().isJSON(),
    body('version').optional().isString(),
    body('language').optional().isString(),
    body('license').optional().isString(),
    body('authorName').optional().isString().trim(),
    body('authorUrl').optional().isURL(),
    body('isPublic').optional().isBoolean(),
    validate,
  ],
  async (req, res, next) => {
    try {
      const userId = req.user!.id;
      const { id } = req.params;
      const isAdmin = req.user!.role === 'admin';

      const template = await templateService.updateTemplate(
        id,
        userId,
        {
          name: req.body.name,
          description: req.body.description,
          summary: req.body.summary,
          categoryId: req.body.categoryId,
          tagIds: req.body.tagIds,
          content: req.body.content,
          structure: req.body.structure ? JSON.parse(req.body.structure) : undefined,
          variables: req.body.variables ? JSON.parse(req.body.variables) : undefined,
          version: req.body.version,
          language: req.body.language,
          license: req.body.license,
          authorName: req.body.authorName,
          authorUrl: req.body.authorUrl,
          isPublic: req.body.isPublic,
        },
        isAdmin
      );

      res.json({
        success: true,
        data: template,
      });
    } catch (error) {
      next(error);
    }
  }
);

// 删除模板
router.delete(
  '/templates/:id',
  authenticate,
  [param('id').isUUID(), validate],
  async (req, res, next) => {
    try {
      const userId = req.user!.id;
      const { id } = req.params;
      const isAdmin = req.user!.role === 'admin';

      await templateService.deleteTemplate(id, userId, isAdmin);

      res.json({
        success: true,
        message: 'Template deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  }
);

// 下载模板
router.post(
  '/templates/:id/download',
  optionalAuth,
  [param('id').isUUID(), validate],
  async (req, res, next) => {
    try {
      const userId = req.user?.id;
      const { id } = req.params;
      const ipAddress = req.ip;
      const userAgent = req.headers['user-agent'];

      const result = await templateService.downloadTemplate(
        id,
        userId,
        ipAddress,
        userAgent
      );

      res.json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }
);

// 收藏/取消收藏模板
router.post(
  '/templates/:id/favorite',
  authenticate,
  [param('id').isUUID(), validate],
  async (req, res, next) => {
    try {
      const userId = req.user!.id;
      const { id } = req.params;

      const result = await templateService.toggleFavorite(id, userId);

      res.json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }
);

// 评分模板
router.post(
  '/templates/:id/rate',
  authenticate,
  [
    param('id').isUUID(),
    body('rating').isInt({ min: 1, max: 5 }),
    body('comment').optional().isString().trim(),
    validate,
  ],
  async (req, res, next) => {
    try {
      const userId = req.user!.id;
      const { id } = req.params;

      const rating = await templateService.rateTemplate(id, userId, {
        rating: parseInt(req.body.rating),
        comment: req.body.comment,
      });

      res.json({
        success: true,
        data: rating,
      });
    } catch (error) {
      next(error);
    }
  }
);

// 获取模板评分列表
router.get(
  '/templates/:id/ratings',
  [param('id').isUUID(), validate],
  async (req, res, next) => {
    try {
      const { id } = req.params;
      const page = req.query.page ? parseInt(req.query.page as string) : 1;
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 20;

      const result = await templateService.getTemplateRatings(id, page, limit);

      res.json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }
);

// 应用模板
router.post(
  '/templates/:id/apply',
  authenticate,
  [
    param('id').isUUID(),
    body('targetType').isString().notEmpty(),
    body('targetId').isString().notEmpty(),
    body('targetTitle').isString().notEmpty(),
    body('variables').optional().isObject(),
    validate,
  ],
  async (req, res, next) => {
    try {
      const userId = req.user!.id;
      const { id } = req.params;

      const application = await templateService.applyTemplate(id, userId, {
        targetType: req.body.targetType,
        targetId: req.body.targetId,
        targetTitle: req.body.targetTitle,
        variables: req.body.variables,
      });

      res.json({
        success: true,
        data: application,
      });
    } catch (error) {
      next(error);
    }
  }
);

// 获取用户应用历史
router.get('/templates/applications/my', authenticate, async (req, res, next) => {
  try {
    const userId = req.user!.id;
    const page = req.query.page ? parseInt(req.query.page as string) : 1;
    const limit = req.query.limit ? parseInt(req.query.limit as string) : 20;

    const result = await templateService.getUserApplications(userId, page, limit);

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
});

// 审核模板（管理员）
router.post(
  '/templates/:id/review',
  authenticate,
  [
    param('id').isUUID(),
    body('status').isIn(Object.values(TemplateMarketStatus)),
    body('comment').optional().isString().trim(),
    validate,
  ],
  async (req, res, next) => {
    try {
      // 检查是否是管理员
      if (req.user!.role !== 'admin') {
        throw new ApiError(403, 'Permission denied');
      }

      const reviewerId = req.user!.id;
      const { id } = req.params;

      const template = await templateService.reviewTemplate(
        id,
        reviewerId,
        req.body.status as TemplateMarketStatus,
        req.body.comment
      );

      res.json({
        success: true,
        data: template,
      });
    } catch (error) {
      next(error);
    }
  }
);

// ==================== 分类路由 ====================

// 获取所有分类
router.get('/categories', async (req, res, next) => {
  try {
    const includeInactive = req.query.includeInactive === 'true';
    const categories = await categoryService.getAllCategories(includeInactive);

    res.json({
      success: true,
      data: categories,
    });
  } catch (error) {
    next(error);
  }
});

// 获取分类列表（扁平结构）
router.get('/categories/list', async (req, res, next) => {
  try {
    const includeInactive = req.query.includeInactive === 'true';
    const page = req.query.page ? parseInt(req.query.page as string) : 1;
    const limit = req.query.limit ? parseInt(req.query.limit as string) : 50;

    const result = await categoryService.getCategoryList(includeInactive, page, limit);

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
});

// 获取分类详情
router.get(
  '/categories/:idOrSlug',
  [param('idOrSlug').isString().trim(), validate],
  async (req, res, next) => {
    try {
      const { idOrSlug } = req.params;
      const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(idOrSlug);

      const category = isUUID
        ? await categoryService.getCategoryById(idOrSlug)
        : await categoryService.getCategoryBySlug(idOrSlug);

      if (!category) {
        throw new ApiError(404, 'Category not found');
      }

      res.json({
        success: true,
        data: category,
      });
    } catch (error) {
      next(error);
    }
  }
);

// 创建分类（管理员）
router.post(
  '/categories',
  authenticate,
  [
    body('name').isString().trim().notEmpty(),
    body('slug').optional().isString().trim(),
    body('description').optional().isString().trim(),
    body('icon').optional().isString(),
    body('color').optional().isString(),
    body('parentId').optional().isUUID(),
    body('sortOrder').optional().isInt(),
    validate,
  ],
  async (req, res, next) => {
    try {
      if (req.user!.role !== 'admin') {
        throw new ApiError(403, 'Permission denied');
      }

      const category = await categoryService.createCategory({
        name: req.body.name,
        slug: req.body.slug,
        description: req.body.description,
        icon: req.body.icon,
        color: req.body.color,
        parentId: req.body.parentId,
        sortOrder: req.body.sortOrder,
      });

      res.status(201).json({
        success: true,
        data: category,
      });
    } catch (error) {
      next(error);
    }
  }
);

// 更新分类（管理员）
router.patch(
  '/categories/:id',
  authenticate,
  [
    param('id').isUUID(),
    body('name').optional().isString().trim().notEmpty(),
    body('slug').optional().isString().trim(),
    body('description').optional().isString().trim(),
    body('icon').optional().isString(),
    body('color').optional().isString(),
    body('parentId').optional().isUUID(),
    body('sortOrder').optional().isInt(),
    body('isActive').optional().isBoolean(),
    validate,
  ],
  async (req, res, next) => {
    try {
      if (req.user!.role !== 'admin') {
        throw new ApiError(403, 'Permission denied');
      }

      const { id } = req.params;

      const category = await categoryService.updateCategory(id, {
        name: req.body.name,
        slug: req.body.slug,
        description: req.body.description,
        icon: req.body.icon,
        color: req.body.color,
        parentId: req.body.parentId,
        sortOrder: req.body.sortOrder,
        isActive: req.body.isActive,
      });

      res.json({
        success: true,
        data: category,
      });
    } catch (error) {
      next(error);
    }
  }
);

// 删除分类（管理员）
router.delete(
  '/categories/:id',
  authenticate,
  [param('id').isUUID(), validate],
  async (req, res, next) => {
    try {
      if (req.user!.role !== 'admin') {
        throw new ApiError(403, 'Permission denied');
      }

      const { id } = req.params;
      await categoryService.deleteCategory(id);

      res.json({
        success: true,
        message: 'Category deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  }
);

// ==================== 标签路由 ====================

// 获取所有标签
router.get('/tags', async (req, res, next) => {
  try {
    const sortBy = req.query.sortBy as any || 'useCount';
    const sortOrder = req.query.sortOrder as any || 'desc';
    const limit = req.query.limit ? parseInt(req.query.limit as string) : undefined;

    const tags = await tagService.getAllTags(sortBy, sortOrder, limit);

    res.json({
      success: true,
      data: tags,
    });
  } catch (error) {
    next(error);
  }
});

// 获取热门标签
router.get('/tags/popular', async (req, res, next) => {
  try {
    const limit = req.query.limit ? parseInt(req.query.limit as string) : 20;
    const tags = await tagService.getPopularTags(limit);

    res.json({
      success: true,
      data: tags,
    });
  } catch (error) {
    next(error);
  }
});

// 搜索标签
router.get('/tags/search', async (req, res, next) => {
  try {
    const query = req.query.query as string;
    const limit = req.query.limit ? parseInt(req.query.limit as string) : 20;

    if (!query) {
      throw new ApiError(400, 'Query is required');
    }

    const tags = await tagService.searchTags(query, limit);

    res.json({
      success: true,
      data: tags,
    });
  } catch (error) {
    next(error);
  }
});

// 获取标签云
router.get('/tags/cloud', async (req, res, next) => {
  try {
    const limit = req.query.limit ? parseInt(req.query.limit as string) : 50;
    const cloud = await tagService.getTagCloud(limit);

    res.json({
      success: true,
      data: cloud,
    });
  } catch (error) {
    next(error);
  }
});

// 获取标签详情
router.get(
  '/tags/:idOrSlug',
  [param('idOrSlug').isString().trim(), validate],
  async (req, res, next) => {
    try {
      const { idOrSlug } = req.params;
      const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(idOrSlug);

      const tag = isUUID
        ? await tagService.getTagById(idOrSlug)
        : await tagService.getTagBySlug(idOrSlug);

      if (!tag) {
        throw new ApiError(404, 'Tag not found');
      }

      res.json({
        success: true,
        data: tag,
      });
    } catch (error) {
      next(error);
    }
  }
);

// 创建标签
router.post(
  '/tags',
  authenticate,
  [
    body('name').isString().trim().notEmpty(),
    body('slug').optional().isString().trim(),
    body('description').optional().isString().trim(),
    body('color').optional().isString(),
    body('icon').optional().isString(),
    validate,
  ],
  async (req, res, next) => {
    try {
      const tag = await tagService.createTag({
        name: req.body.name,
        slug: req.body.slug,
        description: req.body.description,
        color: req.body.color,
        icon: req.body.icon,
      });

      res.status(201).json({
        success: true,
        data: tag,
      });
    } catch (error) {
      next(error);
    }
  }
);

// 更新标签（管理员）
router.patch(
  '/tags/:id',
  authenticate,
  [
    param('id').isUUID(),
    body('name').optional().isString().trim().notEmpty(),
    body('slug').optional().isString().trim(),
    body('description').optional().isString().trim(),
    body('color').optional().isString(),
    body('icon').optional().isString(),
    validate,
  ],
  async (req, res, next) => {
    try {
      if (req.user!.role !== 'admin') {
        throw new ApiError(403, 'Permission denied');
      }

      const { id } = req.params;

      const tag = await tagService.updateTag(id, {
        name: req.body.name,
        slug: req.body.slug,
        description: req.body.description,
        color: req.body.color,
        icon: req.body.icon,
      });

      res.json({
        success: true,
        data: tag,
      });
    } catch (error) {
      next(error);
    }
  }
);

// 删除标签（管理员）
router.delete(
  '/tags/:id',
  authenticate,
  [param('id').isUUID(), validate],
  async (req, res, next) => {
    try {
      if (req.user!.role !== 'admin') {
        throw new ApiError(403, 'Permission denied');
      }

      const { id } = req.params;
      await tagService.deleteTag(id);

      res.json({
        success: true,
        message: 'Tag deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
