/**
 * AI服务路由
 * 提供文本续写、语法检查、标题优化等API端点
 */

import { Router, Request, Response } from 'express';
import { body, validationResult } from 'express-validator';
import { aiServiceManager } from '../services/ai';
import { quotaMiddleware, attachQuotaUsage } from '../services/ai/middleware/quota.middleware';
import { authenticate } from '../middleware/auth.middleware';
import { asyncHandler } from '../utils/errors';
import logger from '../utils/logger';

const router = Router();

// 所有AI路由都需要认证
router.use(authenticate);

// 附加配额信息到响应
router.use(attachQuotaUsage());

/**
 * @route POST /api/v1/ai/continuation
 * @desc 文本续写 - 基于上下文生成3-5个续写选项
 * @access Private
 */
router.post(
  '/continuation',
  quotaMiddleware('continuation'),
  [
    body('context').isString().notEmpty().withMessage('Context is required'),
    body('scenario')
      .optional()
      .isIn(['novel', 'article', 'script', 'screenplay', 'general'])
      .withMessage('Invalid scenario'),
    body('style')
      .optional()
      .isIn(['formal', 'casual', 'creative', 'professional', 'humorous', 'serious'])
      .withMessage('Invalid style'),
    body('maxOptions')
      .optional()
      .isInt({ min: 3, max: 5 })
      .withMessage('maxOptions must be between 3 and 5'),
    body('maxLength')
      .optional()
      .isInt({ min: 50, max: 500 })
      .withMessage('maxLength must be between 50 and 500'),
    body('temperature')
      .optional()
      .isFloat({ min: 0.3, max: 1.0 })
      .withMessage('temperature must be between 0.3 and 1.0'),
  ],
  asyncHandler(async (req: Request, res: Response) => {
    // 验证请求
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid request parameters',
          details: errors.array(),
        },
      });
    }

    const userId = req.user!.userId;
    const { context, scenario, style, maxOptions, maxLength, temperature } = req.body;

    logger.info('Continuation request', { userId, scenario, style });

    const result = await aiServiceManager.generateContinuation(userId, {
      context,
      scenario: scenario || 'general',
      style,
      maxOptions,
      maxLength,
      temperature,
    });

    if (!result.success) {
      return res.status(400).json({
        success: false,
        error: result.error,
        metadata: result.metadata,
      });
    }

    return res.json({
      success: true,
      data: result.data,
      metadata: result.metadata,
    });
  })
);

/**
 * @route POST /api/v1/ai/grammar
 * @desc 语法检查 - 实时检查语法错误并高亮
 * @access Private
 */
router.post(
  '/grammar',
  quotaMiddleware('grammar'),
  [
    body('text').isString().notEmpty().withMessage('Text is required'),
    body('checkSpelling').optional().isBoolean(),
    body('checkGrammar').optional().isBoolean(),
    body('checkStyle').optional().isBoolean(),
    body('scenario')
      .optional()
      .isIn(['novel', 'article', 'script', 'screenplay', 'general']),
  ],
  asyncHandler(async (req: Request, res: Response) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid request parameters',
          details: errors.array(),
        },
      });
    }

    const userId = req.user!.userId;
    const { text, checkSpelling, checkGrammar, checkStyle, scenario } = req.body;

    logger.info('Grammar check request', { userId, textLength: text.length });

    const result = await aiServiceManager.checkGrammar(userId, {
      text,
      checkSpelling,
      checkGrammar,
      checkStyle,
      scenario,
    });

    if (!result.success) {
      return res.status(400).json({
        success: false,
        error: result.error,
        metadata: result.metadata,
      });
    }

    return res.json({
      success: true,
      data: result.data,
      metadata: result.metadata,
    });
  })
);

/**
 * @route POST /api/v1/ai/grammar/quick
 * @desc 快速语法检查 - 使用本地规则进行快速检查（不消耗配额）
 * @access Private
 */
router.post(
  '/grammar/quick',
  [body('text').isString().notEmpty().withMessage('Text is required')],
  asyncHandler(async (req: Request, res: Response) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid request parameters',
          details: errors.array(),
        },
      });
    }

    const { text } = req.body;

    const result = aiServiceManager.quickGrammarCheck(text);

    return res.json({
      success: result.success,
      data: result.data,
      metadata: result.metadata,
    });
  })
);

/**
 * @route POST /api/v1/ai/title
 * @desc 标题优化 - 生成5-10个标题候选
 * @access Private
 */
router.post(
  '/title',
  quotaMiddleware('title'),
  [
    body('content').isString().notEmpty().withMessage('Content is required'),
    body('currentTitle').optional().isString(),
    body('scenario')
      .optional()
      .isIn(['novel', 'article', 'script', 'screenplay', 'general'])
      .withMessage('Invalid scenario'),
    body('style')
      .optional()
      .isIn(['formal', 'casual', 'creative', 'professional', 'humorous', 'serious'])
      .withMessage('Invalid style'),
    body('count')
      .optional()
      .isInt({ min: 5, max: 10 })
      .withMessage('count must be between 5 and 10'),
    body('keywords').optional().isArray(),
  ],
  asyncHandler(async (req: Request, res: Response) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid request parameters',
          details: errors.array(),
        },
      });
    }

    const userId = req.user!.userId;
    const { content, currentTitle, scenario, style, count, keywords } = req.body;

    logger.info('Title optimization request', { userId, scenario, count });

    const result = await aiServiceManager.optimizeTitle(userId, {
      content,
      currentTitle,
      scenario: scenario || 'general',
      style,
      count,
      keywords,
    });

    if (!result.success) {
      return res.status(400).json({
        success: false,
        error: result.error,
        metadata: result.metadata,
      });
    }

    return res.json({
      success: true,
      data: result.data,
      metadata: result.metadata,
    });
  })
);

/**
 * @route GET /api/v1/ai/quota
 * @desc 获取用户配额使用情况
 * @access Private
 */
router.get(
  '/quota',
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.userId;

    const quotaUsage = await aiServiceManager.getQuotaUsage(userId);

    return res.json({
      success: true,
      data: quotaUsage,
    });
  })
);

/**
 * @route GET /api/v1/ai/status
 * @desc 获取AI服务状态
 * @access Private
 */
router.get(
  '/status',
  asyncHandler(async (req: Request, res: Response) => {
    const status = aiServiceManager.getServiceStatus();

    return res.json({
      success: true,
      data: status,
    });
  })
);

export default router;
