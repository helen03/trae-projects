import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/errors';
import { createLogger, sendError } from '../utils';
import { serverConfig } from '../config';

const logger = createLogger('ErrorMiddleware');

/**
 * 全局错误处理中间件
 */
export function errorHandler(
  error: Error,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  // 记录错误日志
  logger.error('Unhandled error', {
    error: error.message,
    stack: error.stack,
    path: req.path,
    method: req.method,
    ip: req.ip,
  });

  // 处理自定义应用错误
  if (error instanceof AppError) {
    sendError(res, error.code, error.message, error.statusCode, error.details);
    return;
  }

  // 处理Prisma错误
  if (error.name === 'PrismaClientKnownRequestError') {
    const prismaError = error as { code: string; meta?: Record<string, unknown> };
    
    // 唯一约束冲突
    if (prismaError.code === 'P2002') {
      const target = prismaError.meta?.target as string[];
      sendError(
        res,
        'DUPLICATE_ENTRY',
        `该${target?.join(', ') || '数据'}已被使用`,
        409
      );
      return;
    }
    
    // 外键约束失败
    if (prismaError.code === 'P2003') {
      sendError(res, 'REFERENCE_ERROR', '引用的数据不存在', 400);
      return;
    }
    
    // 记录未找到
    if (prismaError.code === 'P2025') {
      sendError(res, 'NOT_FOUND', '请求的数据不存在', 404);
      return;
    }
  }

  // 处理验证错误
  if (error.name === 'ValidationError') {
    sendError(res, 'VALIDATION_ERROR', error.message, 422);
    return;
  }

  // 处理JWT错误
  if (error.name === 'JsonWebTokenError') {
    sendError(res, 'INVALID_TOKEN', '无效的令牌', 401);
    return;
  }

  if (error.name === 'TokenExpiredError') {
    sendError(res, 'TOKEN_EXPIRED', '令牌已过期', 401);
    return;
  }

  // 处理语法错误（通常是JSON解析错误）
  if (error instanceof SyntaxError && 'body' in error) {
    sendError(res, 'INVALID_JSON', '请求体JSON格式错误', 400);
    return;
  }

  // 生产环境不暴露内部错误详情
  if (serverConfig.isProduction) {
    sendError(res, 'INTERNAL_ERROR', '服务器内部错误', 500);
  } else {
    // 开发环境返回详细错误信息
    sendError(res, 'INTERNAL_ERROR', error.message, 500, {
      stack: error.stack,
      name: error.name,
    });
  }
}

/**
 * 404 处理中间件
 */
export function notFoundHandler(
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  sendError(res, 'NOT_FOUND', `路径 ${req.path} 不存在`, 404);
}

/**
 * 异步错误包装器
 * 用于包装异步路由处理器，自动捕获错误
 */
export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<void>
) {
  return (req: Request, res: Response, next: NextFunction): void => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

export default {
  errorHandler,
  notFoundHandler,
  asyncHandler,
};
