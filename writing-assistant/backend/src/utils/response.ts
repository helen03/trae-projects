import { Response } from 'express';
import { ApiResponse } from '../types';

/**
 * 生成请求ID
 */
export function generateRequestId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * 发送成功响应
 */
export function sendSuccess<T>(
  res: Response,
  data: T,
  statusCode: number = 200,
  meta?: Record<string, unknown>
): void {
  const response: ApiResponse<T> = {
    success: true,
    data,
    meta: {
      timestamp: new Date().toISOString(),
      requestId: res.locals.requestId || generateRequestId(),
      ...meta,
    },
  };
  res.status(statusCode).json(response);
}

/**
 * 发送错误响应
 */
export function sendError(
  res: Response,
  code: string,
  message: string,
  statusCode: number = 400,
  details?: unknown
): void {
  const response: ApiResponse = {
    success: false,
    error: {
      code,
      message,
      details,
    },
    meta: {
      timestamp: new Date().toISOString(),
      requestId: res.locals.requestId || generateRequestId(),
    },
  };
  res.status(statusCode).json(response);
}

/**
 * 发送分页响应
 */
export function sendPaginated<T>(
  res: Response,
  data: T[],
  page: number,
  limit: number,
  total: number
): void {
  const totalPages = Math.ceil(total / limit);
  
  sendSuccess(res, data, 200, {
    pagination: {
      page,
      limit,
      total,
      totalPages,
    },
  });
}

/**
 * 常见错误响应
 */
export const ErrorResponses = {
  unauthorized: (res: Response, message: string = '未授权访问') => {
    sendError(res, 'UNAUTHORIZED', message, 401);
  },
  
  forbidden: (res: Response, message: string = '禁止访问') => {
    sendError(res, 'FORBIDDEN', message, 403);
  },
  
  notFound: (res: Response, resource: string = '资源') => {
    sendError(res, 'NOT_FOUND', `${resource}不存在`, 404);
  },
  
  badRequest: (res: Response, message: string, details?: unknown) => {
    sendError(res, 'BAD_REQUEST', message, 400, details);
  },
  
  validationError: (res: Response, details: unknown) => {
    sendError(res, 'VALIDATION_ERROR', '请求参数验证失败', 422, details);
  },
  
  tooManyRequests: (res: Response, message: string = '请求过于频繁') => {
    sendError(res, 'TOO_MANY_REQUESTS', message, 429);
  },
  
  internalError: (res: Response, message: string = '服务器内部错误') => {
    sendError(res, 'INTERNAL_ERROR', message, 500);
  },
  
  serviceUnavailable: (res: Response, message: string = '服务暂时不可用') => {
    sendError(res, 'SERVICE_UNAVAILABLE', message, 503);
  },
};

/**
 * 发送成功响应（简化版）
 */
export function successResponse<T>(
  res: Response,
  data: T,
  message: string = '操作成功',
  statusCode: number = 200
): void {
  const response: ApiResponse<T> = {
    success: true,
    data,
    meta: {
      timestamp: new Date().toISOString(),
      requestId: res.locals.requestId || generateRequestId(),
      message,
    },
  };
  res.status(statusCode).json(response);
}

/**
 * 发送分页响应（简化版）
 */
export function paginatedResponse<T>(
  res: Response,
  items: T[],
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  },
  message: string = '获取成功'
): void {
  const response: ApiResponse<T[]> = {
    success: true,
    data: items,
    meta: {
      timestamp: new Date().toISOString(),
      requestId: res.locals.requestId || generateRequestId(),
      message,
      pagination,
    },
  };
  res.status(200).json(response);
}

export default {
  sendSuccess,
  sendError,
  sendPaginated,
  successResponse,
  paginatedResponse,
  ErrorResponses,
  generateRequestId,
};
