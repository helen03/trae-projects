/**
 * AI服务配置
 * 管理所有AI服务相关的配置信息
 */

import dotenv from 'dotenv';
import path from 'path';
import { LLMConfig, LLMProvider, AIServiceConfig, UserQuotaConfig } from './types';

// 加载环境变量
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

/**
 * 获取环境变量
 */
function getEnv(key: string, defaultValue?: string): string {
  const value = process.env[key];
  if (value === undefined && defaultValue === undefined) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value || defaultValue || '';
}

function getEnvNumber(key: string, defaultValue: number): number {
  const value = process.env[key];
  return value ? parseInt(value, 10) : defaultValue;
}

function getEnvBoolean(key: string, defaultValue: boolean): boolean {
  const value = process.env[key];
  if (value === undefined) return defaultValue;
  return value.toLowerCase() === 'true';
}

// ==================== LLM提供商配置 ====================

/**
 * OpenAI配置
 */
const openaiConfig: LLMConfig = {
  provider: 'openai',
  apiKey: getEnv('OPENAI_API_KEY', ''),
  baseURL: getEnv('OPENAI_BASE_URL', 'https://api.openai.com/v1'),
  model: getEnv('OPENAI_MODEL', 'gpt-4'),
  maxTokens: getEnvNumber('OPENAI_MAX_TOKENS', 2000),
  temperature: parseFloat(getEnv('OPENAI_TEMPERATURE', '0.7')),
  timeout: getEnvNumber('OPENAI_TIMEOUT', 30000),
  retryAttempts: getEnvNumber('OPENAI_RETRY_ATTEMPTS', 3),
  enabled: getEnvBoolean('OPENAI_ENABLED', true),
};

/**
 * Claude配置
 */
const claudeConfig: LLMConfig = {
  provider: 'claude',
  apiKey: getEnv('CLAUDE_API_KEY', ''),
  baseURL: getEnv('CLAUDE_BASE_URL', 'https://api.anthropic.com/v1'),
  model: getEnv('CLAUDE_MODEL', 'claude-3-sonnet-20240229'),
  maxTokens: getEnvNumber('CLAUDE_MAX_TOKENS', 2000),
  temperature: parseFloat(getEnv('CLAUDE_TEMPERATURE', '0.7')),
  timeout: getEnvNumber('CLAUDE_TIMEOUT', 30000),
  retryAttempts: getEnvNumber('CLAUDE_RETRY_ATTEMPTS', 3),
  enabled: getEnvBoolean('CLAUDE_ENABLED', false),
};

/**
 * 文心一言配置
 */
const wenxinConfig: LLMConfig = {
  provider: 'wenxin',
  apiKey: getEnv('WENXIN_API_KEY', ''),
  apiSecret: getEnv('WENXIN_API_SECRET', ''),
  baseURL: getEnv('WENXIN_BASE_URL', 'https://aip.baidubce.com/rpc/2.0/ai_custom/v1/wenxinworkshop/chat'),
  model: getEnv('WENXIN_MODEL', 'ernie-bot-4'),
  maxTokens: getEnvNumber('WENXIN_MAX_TOKENS', 2000),
  temperature: parseFloat(getEnv('WENXIN_TEMPERATURE', '0.7')),
  timeout: getEnvNumber('WENXIN_TIMEOUT', 30000),
  retryAttempts: getEnvNumber('WENXIN_RETRY_ATTEMPTS', 3),
  enabled: getEnvBoolean('WENXIN_ENABLED', false),
};

/**
 * Fallback配置（用于降级）
 */
const fallbackConfig: LLMConfig = {
  provider: 'fallback',
  apiKey: '',
  model: 'fallback',
  maxTokens: 1000,
  temperature: 0.5,
  timeout: 10000,
  retryAttempts: 1,
  enabled: true,
};

// ==================== AI服务主配置 ====================

/**
 * AI服务配置
 */
export const aiServiceConfig: AIServiceConfig = {
  providers: {
    openai: openaiConfig,
    claude: claudeConfig,
    wenxin: wenxinConfig,
    fallback: fallbackConfig,
  },
  defaultProvider: (getEnv('AI_DEFAULT_PROVIDER', 'openai') as LLMProvider),
  fallbackEnabled: getEnvBoolean('AI_FALLBACK_ENABLED', true),
  cacheEnabled: getEnvBoolean('AI_CACHE_ENABLED', true),
  cacheTTL: getEnvNumber('AI_CACHE_TTL', 3600), // 1小时
};

// ==================== 配额配置 ====================

/**
 * 默认配额配置
 */
export const defaultQuotaConfigs: Record<string, UserQuotaConfig> = {
  free: {
    userId: '',
    tier: 'free',
    quotas: {
      continuation: { daily: 10, monthly: 100 },
      grammar: { daily: 20, monthly: 200 },
      title: { daily: 5, monthly: 50 },
      total: { daily: 35, monthly: 350 },
    },
    resetTime: {
      daily: '00:00',
      monthly: 1,
    },
  },
  basic: {
    userId: '',
    tier: 'basic',
    quotas: {
      continuation: { daily: 50, monthly: 500 },
      grammar: { daily: 100, monthly: 1000 },
      title: { daily: 20, monthly: 200 },
      total: { daily: 170, monthly: 1700 },
    },
    resetTime: {
      daily: '00:00',
      monthly: 1,
    },
  },
  premium: {
    userId: '',
    tier: 'premium',
    quotas: {
      continuation: { daily: 200, monthly: 2000 },
      grammar: { daily: 500, monthly: 5000 },
      title: { daily: 100, monthly: 1000 },
      total: { daily: 800, monthly: 8000 },
    },
    resetTime: {
      daily: '00:00',
      monthly: 1,
    },
  },
  enterprise: {
    userId: '',
    tier: 'enterprise',
    quotas: {
      continuation: { daily: 1000, monthly: 10000 },
      grammar: { daily: 2000, monthly: 20000 },
      title: { daily: 500, monthly: 5000 },
      total: { daily: 3500, monthly: 35000 },
    },
    resetTime: {
      daily: '00:00',
      monthly: 1,
    },
  },
};

// ==================== 功能配置 ====================

/**
 * 文本续写配置
 */
export const continuationConfig = {
  minOptions: 3,
  maxOptions: 5,
  defaultOptions: 3,
  minLength: 50,
  maxLength: 500,
  defaultLength: 200,
  temperatureRange: { min: 0.3, max: 1.0 },
  defaultTemperature: 0.7,
};

/**
 * 语法检查配置
 */
export const grammarConfig = {
  maxTextLength: 10000,
  batchSize: 1000,
  defaultCheckSpelling: true,
  defaultCheckGrammar: true,
  defaultCheckStyle: false,
};

/**
 * 标题优化配置
 */
export const titleConfig = {
  minCount: 5,
  maxCount: 10,
  defaultCount: 8,
  minContentLength: 50,
  maxContentLength: 10000,
};

/**
 * 重试配置
 */
export const retryConfig = {
  maxAttempts: 3,
  initialDelay: 1000,
  maxDelay: 10000,
  backoffMultiplier: 2,
};

/**
 * 速率限制配置
 */
export const rateLimitConfig = {
  windowMs: 60 * 1000, // 1分钟
  maxRequests: 30, // 每分钟最大请求数
  skipSuccessfulRequests: false,
};

// ==================== 提示词模板 ====================

/**
 * 场景提示词映射
 */
export const scenarioPrompts: Record<string, string> = {
  novel: '小说创作场景，注重情节发展和人物刻画',
  article: '公众号文章场景，注重吸引力和传播性',
  script: '视频脚本场景，注重画面感和节奏',
  screenplay: '影视剧本场景，遵循标准剧本格式',
  general: '通用写作场景',
};

/**
 * 风格提示词映射
 */
export const stylePrompts: Record<string, string> = {
  formal: '正式、严谨的风格',
  casual: '轻松、随意的风格',
  creative: '富有创意和想象力的风格',
  professional: '专业、商务的风格',
  humorous: '幽默、风趣的风格',
  serious: '严肃、深刻的风格',
};

// ==================== 导出配置 ====================

export default {
  service: aiServiceConfig,
  quotas: defaultQuotaConfigs,
  continuation: continuationConfig,
  grammar: grammarConfig,
  title: titleConfig,
  retry: retryConfig,
  rateLimit: rateLimitConfig,
  scenarioPrompts,
  stylePrompts,
};
