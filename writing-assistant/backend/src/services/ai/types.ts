/**
 * AI服务类型定义
 * 定义AI辅助创作系统的所有接口类型
 */

// ==================== 基础类型 ====================

/**
 * LLM提供商类型
 */
export type LLMProvider = 'openai' | 'claude' | 'wenxin' | 'fallback';

/**
 * 写作场景类型
 */
export type WritingScenario = 'novel' | 'article' | 'script' | 'screenplay' | 'general';

/**
 * 内容风格类型
 */
export type ContentStyle = 'formal' | 'casual' | 'creative' | 'professional' | 'humorous' | 'serious';

/**
 * 语言类型
 */
export type Language = 'zh' | 'en' | 'ja' | 'ko' | 'other';

// ==================== AI服务配置类型 ====================

/**
 * LLM配置接口
 */
export interface LLMConfig {
  provider: LLMProvider;
  apiKey: string;
  apiSecret?: string; // 文心一言需要
  baseURL?: string;
  model: string;
  maxTokens: number;
  temperature: number;
  timeout: number;
  retryAttempts: number;
  enabled: boolean;
}

/**
 * AI服务配置
 */
export interface AIServiceConfig {
  providers: Record<LLMProvider, LLMConfig>;
  defaultProvider: LLMProvider;
  fallbackEnabled: boolean;
  cacheEnabled: boolean;
  cacheTTL: number; // 缓存时间（秒）
}

// ==================== 文本续写相关类型 ====================

/**
 * 续写选项
 */
export interface ContinuationOption {
  id: string;
  text: string;
  confidence: number; // 置信度 0-1
  style: ContentStyle;
  wordCount: number;
}

/**
 * 文本续写请求
 */
export interface TextContinuationRequest {
  context: string; // 前文内容
  scenario: WritingScenario;
  style?: ContentStyle;
  language?: Language;
  maxOptions?: number; // 最大选项数 3-5
  maxLength?: number; // 每个选项最大长度
  temperature?: number; // 创造性程度
}

/**
 * 文本续写响应
 */
export interface TextContinuationResponse {
  options: ContinuationOption[];
  provider: LLMProvider;
  processingTime: number; // 处理时间（毫秒）
  cached: boolean;
}

// ==================== 语法检查相关类型 ====================

/**
 * 语法问题类型
 */
export type GrammarIssueType = 'spelling' | 'grammar' | 'punctuation' | 'style' | 'word_choice';

/**
 * 语法问题严重程度
 */
export type IssueSeverity = 'error' | 'warning' | 'suggestion';

/**
 * 语法问题位置
 */
export interface IssuePosition {
  start: number; // 起始字符位置
  end: number; // 结束字符位置
  line?: number; // 行号
  column?: number; // 列号
}

/**
 * 语法问题
 */
export interface GrammarIssue {
  id: string;
  type: GrammarIssueType;
  severity: IssueSeverity;
  message: string;
  original: string;
  suggestion: string;
  position: IssuePosition;
  explanation?: string;
}

/**
 * 语法检查请求
 */
export interface GrammarCheckRequest {
  text: string;
  language?: Language;
  checkSpelling?: boolean;
  checkGrammar?: boolean;
  checkStyle?: boolean;
  scenario?: WritingScenario;
}

/**
 * 语法检查响应
 */
export interface GrammarCheckResponse {
  issues: GrammarIssue[];
  stats: {
    errorCount: number;
    warningCount: number;
    suggestionCount: number;
  };
  provider: LLMProvider;
  processingTime: number;
}

// ==================== 标题优化相关类型 ====================

/**
 * 标题选项
 */
export interface TitleOption {
  id: string;
  title: string;
  score: number; // 吸引力评分 0-100
  style: ContentStyle;
  tags: string[]; // 标签：如"悬念"、"数字"、"提问"等
  explanation?: string; // 为什么这个标题好
}

/**
 * 标题优化请求
 */
export interface TitleOptimizationRequest {
  content: string; // 文章内容
  currentTitle?: string; // 当前标题（可选）
  scenario: WritingScenario;
  count?: number; // 生成标题数量 5-10
  style?: ContentStyle;
  keywords?: string[]; // 希望包含的关键词
  language?: Language;
}

/**
 * 标题优化响应
 */
export interface TitleOptimizationResponse {
  titles: TitleOption[];
  provider: LLMProvider;
  processingTime: number;
}

// ==================== 配额管理相关类型 ====================

/**
 * 配额类型
 */
export type QuotaType = 'continuation' | 'grammar' | 'title' | 'total';

/**
 * 配额周期
 */
export type QuotaPeriod = 'daily' | 'monthly';

/**
 * 用户配额配置
 */
export interface UserQuotaConfig {
  userId: string;
  tier: 'free' | 'basic' | 'premium' | 'enterprise';
  quotas: Record<QuotaType, {
    daily: number;
    monthly: number;
  }>;
  resetTime: {
    daily: string; // HH:mm 格式
    monthly: number; // 每月几号
  };
}

/**
 * 配额使用情况
 */
export interface QuotaUsage {
  userId: string;
  type: QuotaType;
  period: QuotaPeriod;
  used: number;
  limit: number;
  remaining: number;
  resetAt: Date;
}

/**
 * 配额检查请求
 */
export interface QuotaCheckRequest {
  userId: string;
  type: QuotaType;
  count?: number; // 本次请求消耗的配额数
}

/**
 * 配额检查结果
 */
export interface QuotaCheckResult {
  allowed: boolean;
  currentUsage: QuotaUsage;
  reason?: string;
}

/**
 * 配额消耗记录
 */
export interface QuotaConsumptionRecord {
  id: string;
  userId: string;
  type: QuotaType;
  count: number;
  feature: string;
  timestamp: Date;
  metadata?: Record<string, unknown>;
}

// ==================== AI服务通用类型 ====================

/**
 * AI生成选项
 */
export interface GenerationOptions {
  temperature?: number;
  maxTokens?: number;
  topP?: number;
  frequencyPenalty?: number;
  presencePenalty?: number;
  stopSequences?: string[];
}

/**
 * AI服务响应元数据
 */
export interface AIResponseMetadata {
  provider: LLMProvider;
  model: string;
  tokensUsed: {
    prompt: number;
    completion: number;
    total: number;
  };
  processingTime: number;
  cached: boolean;
  requestId: string;
}

/**
 * AI服务统一响应
 */
export interface AIServiceResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: unknown;
  };
  metadata: AIResponseMetadata;
}

// ==================== 缓存相关类型 ====================

/**
 * 缓存键
 */
export interface CacheKey {
  feature: string;
  hash: string;
}

/**
 * 缓存条目
 */
export interface CacheEntry<T> {
  data: T;
  timestamp: number;
  ttl: number;
  metadata: AIResponseMetadata;
}

// ==================== 错误类型 ====================

/**
 * AI服务错误码
 */
export type AIErrorCode = 
  | 'PROVIDER_ERROR'
  | 'RATE_LIMIT_EXCEEDED'
  | 'QUOTA_EXCEEDED'
  | 'INVALID_REQUEST'
  | 'TIMEOUT'
  | 'CACHE_ERROR'
  | 'FALLBACK_FAILED'
  | 'UNKNOWN_ERROR';

/**
 * AI服务错误
 */
export class AIServiceError extends Error {
  constructor(
    public code: AIErrorCode,
    message: string,
    public details?: unknown,
    public provider?: LLMProvider
  ) {
    super(message);
    this.name = 'AIServiceError';
  }
}
