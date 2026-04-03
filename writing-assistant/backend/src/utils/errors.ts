/**
 * 自定义错误类
 */

export class AppError extends Error {
  public readonly code: string;
  public readonly statusCode: number;
  public readonly details?: unknown;

  constructor(message: string, code: string, statusCode: number = 500, details?: unknown) {
    super(message);
    this.name = this.constructor.name;
    this.code = code;
    this.statusCode = statusCode;
    this.details = details;
    Error.captureStackTrace(this, this.constructor);
  }
}

export class ValidationError extends AppError {
  constructor(message: string, details?: unknown) {
    super(message, 'VALIDATION_ERROR', 422, details);
  }
}

export class AuthenticationError extends AppError {
  constructor(message: string = '认证失败') {
    super(message, 'AUTHENTICATION_ERROR', 401);
  }
}

export class AuthorizationError extends AppError {
  constructor(message: string = '权限不足') {
    super(message, 'AUTHORIZATION_ERROR', 403);
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string = '资源') {
    super(`${resource}不存在`, 'NOT_FOUND', 404);
  }
}

export class ConflictError extends AppError {
  constructor(message: string) {
    super(message, 'CONFLICT', 409);
  }
}

export class RateLimitError extends AppError {
  constructor(message: string = '请求过于频繁') {
    super(message, 'RATE_LIMIT_EXCEEDED', 429);
  }
}

export class ServiceUnavailableError extends AppError {
  constructor(message: string = '服务暂时不可用') {
    super(message, 'SERVICE_UNAVAILABLE', 503);
  }
}

export class TokenExpiredError extends AppError {
  constructor(message: string = '令牌已过期') {
    super(message, 'TOKEN_EXPIRED', 401);
  }
}

export class InvalidTokenError extends AppError {
  constructor(message: string = '无效的令牌') {
    super(message, 'INVALID_TOKEN', 401);
  }
}

export class InvalidCredentialsError extends AppError {
  constructor(message: string = '用户名或密码错误') {
    super(message, 'INVALID_CREDENTIALS', 401);
  }
}

export class AccountLockedError extends AppError {
  constructor(message: string = '账户已被锁定') {
    super(message, 'ACCOUNT_LOCKED', 403);
  }
}

export class AccountSuspendedError extends AppError {
  constructor(message: string = '账户已被暂停') {
    super(message, 'ACCOUNT_SUSPENDED', 403);
  }
}

export class VerificationError extends AppError {
  constructor(message: string = '验证码错误') {
    super(message, 'VERIFICATION_ERROR', 400);
  }
}

export class VerificationExpiredError extends AppError {
  constructor(message: string = '验证码已过期') {
    super(message, 'VERIFICATION_EXPIRED', 400);
  }
}

export class DeviceLimitExceededError extends AppError {
  constructor(message: string = '设备数量超过限制') {
    super(message, 'DEVICE_LIMIT_EXCEEDED', 403);
  }
}

export class SessionExpiredError extends AppError {
  constructor(message: string = '会话已过期') {
    super(message, 'SESSION_EXPIRED', 401);
  }
}

export class SessionRevokedError extends AppError {
  constructor(message: string = '会话已被撤销') {
    super(message, 'SESSION_REVOKED', 401);
  }
}

/**
 * 异步处理包装器
 * 用于自动捕获Express路由中的异步错误
 */
export const asyncHandler = (fn: Function) => {
  return (req: unknown, res: unknown, next: (err?: unknown) => void) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

export default {
  AppError,
  ValidationError,
  AuthenticationError,
  AuthorizationError,
  NotFoundError,
  ConflictError,
  RateLimitError,
  ServiceUnavailableError,
  TokenExpiredError,
  InvalidTokenError,
  InvalidCredentialsError,
  AccountLockedError,
  AccountSuspendedError,
  VerificationError,
  VerificationExpiredError,
  DeviceLimitExceededError,
  SessionExpiredError,
  SessionRevokedError,
};
