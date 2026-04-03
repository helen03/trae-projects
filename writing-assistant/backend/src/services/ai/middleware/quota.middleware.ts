/**
 * 配额管理中间件
 * 限制用户每日/每月AI调用次数
 */

import { Request, Response, NextFunction } from 'express';
import { QuotaType, QuotaCheckResult } from '../types';
import { quotaService } from '../quota.service';
import logger from '../../../utils/logger';

// 扩展Express请求类型
declare global {
  namespace Express {
    interface Request {
      quotaCheck?: QuotaCheckResult;
      quotaUsage?: {
        daily: Record<string, { used: number; limit: number; remaining: number }>;
        monthly: Record<string, { used: number; limit: number; remaining: number }>;
      };
    }
  }
}

/**
 * 配额检查中间件
 * @param type 配额类型
 * @param count 消耗数量（默认1）
 */
export function quotaMiddleware(type: QuotaType, count: number = 1) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      // 从认证信息中获取用户ID
      const userId = req.user?.userId;
      
      if (!userId) {
        return res.status(401).json({
          success: false,
          error: {
            code: 'UNAUTHORIZED',
            message: 'User not authenticated',
          },
        });
      }

      // 检查配额
      const checkResult = await quotaService.checkQuota({
        userId,
        type,
        count,
      });

      // 将检查结果附加到请求对象
      req.quotaCheck = checkResult;

      if (!checkResult.allowed) {
        logger.warn('Quota exceeded', {
          userId,
          type,
          count,
          reason: checkResult.reason,
        });

        return res.status(429).json({
          success: false,
          error: {
            code: 'QUOTA_EXCEEDED',
            message: 'AI service quota exceeded',
            details: {
              type,
              currentUsage: checkResult.currentUsage,
              reason: checkResult.reason,
            },
          },
        });
      }

      // 获取配额使用情况并附加到请求
      const allQuotaUsage = await quotaService.getAllQuotaUsage(userId);
      req.quotaUsage = {
        daily: {
          continuation: {
            used: allQuotaUsage.daily.continuation.used,
            limit: allQuotaUsage.daily.continuation.limit,
            remaining: allQuotaUsage.daily.continuation.remaining,
          },
          grammar: {
            used: allQuotaUsage.daily.grammar.used,
            limit: allQuotaUsage.daily.grammar.limit,
            remaining: allQuotaUsage.daily.grammar.remaining,
          },
          title: {
            used: allQuotaUsage.daily.title.used,
            limit: allQuotaUsage.daily.title.limit,
            remaining: allQuotaUsage.daily.title.remaining,
          },
          total: {
            used: allQuotaUsage.daily.total.used,
            limit: allQuotaUsage.daily.total.limit,
            remaining: allQuotaUsage.daily.total.remaining,
          },
        },
        monthly: {
          continuation: {
            used: allQuotaUsage.monthly.continuation.used,
            limit: allQuotaUsage.monthly.continuation.limit,
            remaining: allQuotaUsage.monthly.continuation.remaining,
          },
          grammar: {
            used: allQuotaUsage.monthly.grammar.used,
            limit: allQuotaUsage.monthly.grammar.limit,
            remaining: allQuotaUsage.monthly.grammar.remaining,
          },
          title: {
            used: allQuotaUsage.monthly.title.used,
            limit: allQuotaUsage.monthly.title.limit,
            remaining: allQuotaUsage.monthly.title.remaining,
          },
          total: {
            used: allQuotaUsage.monthly.total.used,
            limit: allQuotaUsage.monthly.total.limit,
            remaining: allQuotaUsage.monthly.total.remaining,
          },
        },
      };

      next();
    } catch (error) {
      logger.error('Quota middleware error', { error, type, count });
      
      return res.status(500).json({
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Failed to check quota',
        },
      });
    }
  };
}

/**
 * 获取配额使用情况中间件
 * 将配额信息附加到响应中
 */
export function attachQuotaUsage() {
  return async (req: Request, res: Response, next: NextFunction) => {
    const originalJson = res.json.bind(res);

    res.json = function(body: unknown) {
      // 如果请求中有配额信息，添加到响应中
      if (req.quotaUsage && typeof body === 'object' && body !== null) {
        const bodyWithQuota = {
          ...body,
          quota: req.quotaUsage,
        };
        return originalJson(bodyWithQuota);
      }

      return originalJson(body);
    };

    next();
  };
}
