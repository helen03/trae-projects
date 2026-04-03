import rateLimit from 'express-rate-limit';
import { securityConfig } from '../config';
import { ErrorResponses } from '../utils';

/**
 * 通用限流中间件
 */
export const generalRateLimit = rateLimit({
  windowMs: securityConfig.rateLimitWindow,
  max: securityConfig.rateLimitMaxRequests,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    // 优先使用用户ID，其次是IP地址
    return req.context?.userId || req.ip || 'unknown';
  },
  handler: (req, res) => {
    ErrorResponses.tooManyRequests(res, '请求过于频繁，请稍后再试');
  },
});

/**
 * 严格限流中间件（用于敏感操作）
 */
export const strictRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15分钟
  max: 10, // 最多10次
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    return req.context?.userId || req.ip || 'unknown';
  },
  handler: (req, res) => {
    ErrorResponses.tooManyRequests(res, '操作过于频繁，请15分钟后再试');
  },
});

/**
 * 验证码发送限流
 */
export const verificationRateLimit = rateLimit({
  windowMs: 60 * 1000, // 1分钟
  max: 1, // 每分钟最多1次
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    const identifier = req.body?.identifier || req.body?.email || req.body?.phone;
    return `${req.ip}:${identifier}`;
  },
  handler: (req, res) => {
    ErrorResponses.tooManyRequests(res, '验证码发送过于频繁，请1分钟后再试');
  },
  skipSuccessfulRequests: false,
});

/**
 * 登录限流
 */
export const loginRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15分钟
  max: 5, // 最多5次尝试
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    const identifier = req.body?.email || req.body?.phone || req.ip;
    return `${req.ip}:${identifier}`;
  },
  handler: (req, res) => {
    ErrorResponses.tooManyRequests(res, '登录尝试次数过多，请15分钟后再试');
  },
  skipSuccessfulRequests: true,
});

/**
 * API密钥限流（用于第三方API）
 */
export const apiKeyRateLimit = rateLimit({
  windowMs: 60 * 1000, // 1分钟
  max: 60, // 每分钟60次
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    return req.headers['x-api-key'] as string || req.ip || 'unknown';
  },
  handler: (req, res) => {
    ErrorResponses.tooManyRequests(res, 'API调用次数超过限制');
  },
});

export default {
  generalRateLimit,
  strictRateLimit,
  verificationRateLimit,
  loginRateLimit,
  apiKeyRateLimit,
};
