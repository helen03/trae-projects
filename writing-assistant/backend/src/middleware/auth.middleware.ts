import { Request, Response, NextFunction } from 'express';
import { tokenService, sessionService } from '../services';
import { createLogger, ErrorResponses, AppError } from '../utils';
import { RequestContext } from '../types';

const logger = createLogger('AuthMiddleware');

// 扩展Express请求类型
declare global {
  namespace Express {
    interface Request {
      context?: RequestContext;
      user?: {
        userId: string;
        sessionId: string;
        deviceId: string | null;
        id?: string;
        email?: string | null;
        phone?: string | null;
        nickname?: string | null;
      };
    }
  }
}

/**
 * 认证中间件
 * 验证JWT令牌并设置请求上下文
 */
export async function authMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    // 获取Authorization头
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      ErrorResponses.unauthorized(res, '缺少访问令牌');
      return;
    }

    // 提取令牌
    const token = authHeader.substring(7);

    if (!token) {
      ErrorResponses.unauthorized(res, '无效的访问令牌');
      return;
    }

    // 验证令牌
    const payload = tokenService.verifyAccessToken(token);

    // 验证会话状态
    const session = await sessionService.validateSession(payload.sessionId);

    // 更新会话活动时间
    await sessionService.updateSessionActivity(payload.sessionId);

    // 设置请求上下文
    req.context = {
      userId: payload.userId,
      sessionId: payload.sessionId,
      deviceId: payload.deviceId,
      ipAddress: getClientIp(req),
      userAgent: req.headers['user-agent'] || '',
    };

    // 设置用户信息（可选）
    req.user = {
      userId: payload.userId,
      sessionId: payload.sessionId,
      deviceId: payload.deviceId,
      id: payload.userId,
      email: null, // 可以从数据库查询填充
      phone: null,
      nickname: null,
    };

    next();
  } catch (error) {
    if (error instanceof AppError) {
      ErrorResponses.unauthorized(res, error.message);
      return;
    }
    
    logger.error('Authentication error', { error });
    ErrorResponses.unauthorized(res, '认证失败');
  }
}

/**
 * 可选认证中间件
 * 验证令牌但不强制要求
 */
export async function optionalAuthMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      next();
      return;
    }

    const token = authHeader.substring(7);

    if (!token) {
      next();
      return;
    }

    try {
      const payload = tokenService.verifyAccessToken(token);
      const session = await sessionService.validateSession(payload.sessionId);

      req.context = {
        userId: payload.userId,
        sessionId: payload.sessionId,
        deviceId: payload.deviceId,
        ipAddress: getClientIp(req),
        userAgent: req.headers['user-agent'] || '',
      };

      await sessionService.updateSessionActivity(payload.sessionId);
    } catch {
      // 可选认证，验证失败不阻止请求
    }

    next();
  } catch (error) {
    next();
  }
}

/**
 * 刷新令牌中间件
 * 验证刷新令牌
 */
export async function refreshTokenMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      ErrorResponses.badRequest(res, '缺少刷新令牌');
      return;
    }

    // 验证刷新令牌
    const payload = await tokenService.verifyRefreshToken(refreshToken);

    // 设置请求上下文
    req.context = {
      userId: payload.userId,
      sessionId: payload.sessionId,
      deviceId: payload.deviceId,
      ipAddress: getClientIp(req),
      userAgent: req.headers['user-agent'] || '',
    };

    // 将刷新令牌附加到请求
    req.body._refreshToken = refreshToken;

    next();
  } catch (error) {
    if (error instanceof AppError) {
      ErrorResponses.unauthorized(res, error.message);
      return;
    }
    
    logger.error('Refresh token error', { error });
    ErrorResponses.unauthorized(res, '无效的刷新令牌');
  }
}

/**
 * 获取客户端IP地址
 */
function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  const realIp = req.headers['x-real-ip'];
  
  if (typeof forwarded === 'string') {
    return forwarded.split(',')[0].trim();
  }
  
  if (typeof realIp === 'string') {
    return realIp;
  }
  
  return req.ip || req.socket.remoteAddress || 'unknown';
}

/**
 * 角色权限检查中间件工厂
 */
export function requireRole(...allowedRoles: string[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.context) {
      ErrorResponses.unauthorized(res);
      return;
    }

    // 这里可以实现角色检查逻辑
    // 例如从数据库查询用户角色
    
    next();
  };
}

/**
 * 设备验证中间件
 * 验证请求是否来自已注册设备
 */
export async function deviceMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.context) {
      next();
      return;
    }

    const deviceId = req.headers['x-device-id'] as string;
    
    if (deviceId && req.context.deviceId && deviceId !== req.context.deviceId) {
      logger.warn('Device ID mismatch', {
        expected: req.context.deviceId,
        received: deviceId,
        userId: req.context.userId,
      });
    }

    next();
  } catch (error) {
    next();
  }
}

/**
 * 认证中间件别名
 * 用于简化导入
 */
export const authenticate = authMiddleware;
export const optionalAuth = optionalAuthMiddleware;

export default {
  authMiddleware,
  authenticate,
  optionalAuthMiddleware,
  optionalAuth,
  refreshTokenMiddleware,
  requireRole,
  deviceMiddleware,
};
