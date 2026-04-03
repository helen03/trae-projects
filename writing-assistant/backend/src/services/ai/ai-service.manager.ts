/**
 * AI服务管理器
 * 统一管理所有AI服务，处理提供商选择、故障转移、缓存等
 */

import {
  LLMProvider,
  AIServiceConfig,
  TextContinuationRequest,
  TextContinuationResponse,
  GrammarCheckRequest,
  GrammarCheckResponse,
  TitleOptimizationRequest,
  TitleOptimizationResponse,
  AIServiceResponse,
  AIResponseMetadata,
  AIServiceError,
} from './types';
import {
  BaseLLMProvider,
  OpenAIProvider,
  ClaudeProvider,
  WenxinProvider,
  FallbackProvider,
} from './providers';
import { ContinuationService } from './continuation.service';
import { GrammarService } from './grammar.service';
import { TitleService } from './title.service';
import { QuotaService } from './quota.service';
import { aiServiceConfig } from './config';
import logger from '../../utils/logger';
import { v4 as uuidv4 } from 'uuid';

/**
 * AI服务管理器
 */
export class AIServiceManager {
  private providers: Map<LLMProvider, BaseLLMProvider> = new Map();
  private config: AIServiceConfig;
  private continuationService: ContinuationService | null = null;
  private grammarService: GrammarService | null = null;
  private titleService: TitleService | null = null;
  private quotaService: QuotaService;
  private cache: Map<string, { data: unknown; expiry: number }> = new Map();

  constructor(config: AIServiceConfig = aiServiceConfig) {
    this.config = config;
    this.quotaService = new QuotaService();
    this.initializeProviders();
  }

  /**
   * 初始化所有提供商
   */
  private initializeProviders(): void {
    // OpenAI
    if (this.config.providers.openai.enabled && this.config.providers.openai.apiKey) {
      try {
        const openai = new OpenAIProvider({
          apiKey: this.config.providers.openai.apiKey,
          baseURL: this.config.providers.openai.baseURL,
          model: this.config.providers.openai.model,
          maxTokens: this.config.providers.openai.maxTokens,
          temperature: this.config.providers.openai.temperature,
          timeout: this.config.providers.openai.timeout,
          retryAttempts: this.config.providers.openai.retryAttempts,
          enabled: this.config.providers.openai.enabled,
        });
        this.providers.set('openai', openai);
        logger.info('OpenAI provider initialized');
      } catch (error) {
        logger.error('Failed to initialize OpenAI provider', { error });
      }
    }

    // Claude
    if (this.config.providers.claude.enabled && this.config.providers.claude.apiKey) {
      try {
        const claude = new ClaudeProvider({
          apiKey: this.config.providers.claude.apiKey,
          baseURL: this.config.providers.claude.baseURL,
          model: this.config.providers.claude.model,
          maxTokens: this.config.providers.claude.maxTokens,
          temperature: this.config.providers.claude.temperature,
          timeout: this.config.providers.claude.timeout,
          retryAttempts: this.config.providers.claude.retryAttempts,
          enabled: this.config.providers.claude.enabled,
        });
        this.providers.set('claude', claude);
        logger.info('Claude provider initialized');
      } catch (error) {
        logger.error('Failed to initialize Claude provider', { error });
      }
    }

    // 文心一言
    if (this.config.providers.wenxin.enabled && 
        this.config.providers.wenxin.apiKey && 
        this.config.providers.wenxin.apiSecret) {
      try {
        const wenxin = new WenxinProvider({
          apiKey: this.config.providers.wenxin.apiKey,
          apiSecret: this.config.providers.wenxin.apiSecret!,
          baseURL: this.config.providers.wenxin.baseURL,
          model: this.config.providers.wenxin.model,
          maxTokens: this.config.providers.wenxin.maxTokens,
          temperature: this.config.providers.wenxin.temperature,
          timeout: this.config.providers.wenxin.timeout,
          retryAttempts: this.config.providers.wenxin.retryAttempts,
          enabled: this.config.providers.wenxin.enabled,
        });
        this.providers.set('wenxin', wenxin);
        logger.info('Wenxin provider initialized');
      } catch (error) {
        logger.error('Failed to initialize Wenxin provider', { error });
      }
    }

    // Fallback（始终可用）
    const fallback = new FallbackProvider();
    this.providers.set('fallback', fallback);
    logger.info('Fallback provider initialized');
  }

  /**
   * 获取可用的提供商
   */
  private getAvailableProvider(): BaseLLMProvider {
    // 优先使用默认提供商
    const defaultProvider = this.providers.get(this.config.defaultProvider);
    if (defaultProvider && defaultProvider.isAvailable()) {
      return defaultProvider;
    }

    // 尝试其他可用的提供商
    for (const [name, provider] of this.providers) {
      if (name !== 'fallback' && provider.isAvailable()) {
        logger.warn(`Using fallback provider: ${name}`);
        return provider;
      }
    }

    // 使用fallback
    logger.warn('All providers unavailable, using fallback');
    return this.providers.get('fallback')!;
  }

  /**
   * 获取缓存键
   */
  private getCacheKey(feature: string, request: unknown): string {
    const requestHash = Buffer.from(JSON.stringify(request)).toString('base64');
    return `ai:${feature}:${requestHash}`;
  }

  /**
   * 获取缓存
   */
  private getCache<T>(key: string): T | null {
    if (!this.config.cacheEnabled) return null;

    const cached = this.cache.get(key);
    if (cached && cached.expiry > Date.now()) {
      return cached.data as T;
    }

    // 清理过期缓存
    if (cached) {
      this.cache.delete(key);
    }

    return null;
  }

  /**
   * 设置缓存
   */
  private setCache<T>(key: string, data: T): void {
    if (!this.config.cacheEnabled) return;

    this.cache.set(key, {
      data,
      expiry: Date.now() + this.config.cacheTTL * 1000,
    });

    // 清理旧缓存（如果超过1000条）
    if (this.cache.size > 1000) {
      const oldestKey = this.cache.keys().next().value;
      this.cache.delete(oldestKey);
    }
  }

  /**
   * 生成响应元数据
   */
  private generateMetadata(
    provider: LLMProvider,
    startTime: number,
    cached: boolean = false
  ): AIResponseMetadata {
    return {
      provider,
      model: this.config.providers[provider]?.model || 'unknown',
      tokensUsed: { prompt: 0, completion: 0, total: 0 },
      processingTime: Date.now() - startTime,
      cached,
      requestId: uuidv4(),
    };
  }

  // ==================== 文本续写 ====================

  /**
   * 文本续写
   */
  async generateContinuation(
    userId: string,
    request: TextContinuationRequest
  ): Promise<AIServiceResponse<TextContinuationResponse>> {
    const startTime = Date.now();

    try {
      // 消耗配额
      await this.quotaService.consumeQuota(userId, 'continuation', 1, 'continuation', { request });

      // 检查缓存
      const cacheKey = this.getCacheKey('continuation', request);
      const cached = this.getCache<TextContinuationResponse>(cacheKey);
      if (cached) {
        return {
          success: true,
          data: { ...cached, cached: true },
          metadata: this.generateMetadata('openai', startTime, true),
        };
      }

      // 获取提供商
      const provider = this.getAvailableProvider();

      // 初始化或更新服务
      if (!this.continuationService) {
        this.continuationService = new ContinuationService(provider);
      } else {
        this.continuationService = new ContinuationService(provider);
      }

      // 生成续写
      const result = await this.continuationService.generateContinuation(request);

      // 缓存结果
      this.setCache(cacheKey, result);

      return {
        success: true,
        data: result,
        metadata: this.generateMetadata(provider.getProvider(), startTime),
      };
    } catch (error) {
      logger.error('Continuation service error', { error, request });
      
      if (error instanceof AIServiceError && error.code === 'QUOTA_EXCEEDED') {
        return {
          success: false,
          error: { code: 'QUOTA_EXCEEDED', message: error.message },
          metadata: this.generateMetadata('openai', startTime),
        };
      }

      return {
        success: false,
        error: {
          code: 'SERVICE_ERROR',
          message: error instanceof Error ? error.message : 'Unknown error',
        },
        metadata: this.generateMetadata('openai', startTime),
      };
    }
  }

  // ==================== 语法检查 ====================

  /**
   * 语法检查
   */
  async checkGrammar(
    userId: string,
    request: GrammarCheckRequest
  ): Promise<AIServiceResponse<GrammarCheckResponse>> {
    const startTime = Date.now();

    try {
      // 消耗配额
      await this.quotaService.consumeQuota(userId, 'grammar', 1, 'grammar', { request });

      // 获取提供商
      const provider = this.getAvailableProvider();

      // 初始化或更新服务
      this.grammarService = new GrammarService(provider);

      // 执行检查
      const result = await this.grammarService.checkGrammar(request);

      return {
        success: true,
        data: result,
        metadata: this.generateMetadata(provider.getProvider(), startTime),
      };
    } catch (error) {
      logger.error('Grammar service error', { error, request });

      if (error instanceof AIServiceError && error.code === 'QUOTA_EXCEEDED') {
        return {
          success: false,
          error: { code: 'QUOTA_EXCEEDED', message: error.message },
          metadata: this.generateMetadata('openai', startTime),
        };
      }

      return {
        success: false,
        error: {
          code: 'SERVICE_ERROR',
          message: error instanceof Error ? error.message : 'Unknown error',
        },
        metadata: this.generateMetadata('openai', startTime),
      };
    }
  }

  /**
   * 快速语法检查（本地规则）
   */
  quickGrammarCheck(text: string): AIServiceResponse<GrammarCheckResponse> {
    const startTime = Date.now();

    try {
      const provider = new FallbackProvider();
      const service = new GrammarService(provider);
      const issues = service.quickCheck(text);

      return {
        success: true,
        data: {
          issues,
          stats: {
            errorCount: issues.filter(i => i.severity === 'error').length,
            warningCount: issues.filter(i => i.severity === 'warning').length,
            suggestionCount: issues.filter(i => i.severity === 'suggestion').length,
          },
          provider: 'fallback',
          processingTime: Date.now() - startTime,
        },
        metadata: this.generateMetadata('fallback', startTime),
      };
    } catch (error) {
      return {
        success: false,
        error: {
          code: 'SERVICE_ERROR',
          message: error instanceof Error ? error.message : 'Unknown error',
        },
        metadata: this.generateMetadata('fallback', startTime),
      };
    }
  }

  // ==================== 标题优化 ====================

  /**
   * 标题优化
   */
  async optimizeTitle(
    userId: string,
    request: TitleOptimizationRequest
  ): Promise<AIServiceResponse<TitleOptimizationResponse>> {
    const startTime = Date.now();

    try {
      // 消耗配额
      await this.quotaService.consumeQuota(userId, 'title', 1, 'title', { request });

      // 检查缓存
      const cacheKey = this.getCacheKey('title', request);
      const cached = this.getCache<TitleOptimizationResponse>(cacheKey);
      if (cached) {
        return {
          success: true,
          data: { ...cached, processingTime: Date.now() - startTime },
          metadata: this.generateMetadata('openai', startTime, true),
        };
      }

      // 获取提供商
      const provider = this.getAvailableProvider();

      // 初始化或更新服务
      this.titleService = new TitleService(provider);

      // 生成标题
      const result = await this.titleService.optimizeTitle(request);

      // 缓存结果
      this.setCache(cacheKey, result);

      return {
        success: true,
        data: result,
        metadata: this.generateMetadata(provider.getProvider(), startTime),
      };
    } catch (error) {
      logger.error('Title service error', { error, request });

      if (error instanceof AIServiceError && error.code === 'QUOTA_EXCEEDED') {
        return {
          success: false,
          error: { code: 'QUOTA_EXCEEDED', message: error.message },
          metadata: this.generateMetadata('openai', startTime),
        };
      }

      return {
        success: false,
        error: {
          code: 'SERVICE_ERROR',
          message: error instanceof Error ? error.message : 'Unknown error',
        },
        metadata: this.generateMetadata('openai', startTime),
      };
    }
  }

  // ==================== 配额管理 ====================

  /**
   * 获取用户配额使用情况
   */
  async getQuotaUsage(userId: string) {
    return this.quotaService.getAllQuotaUsage(userId);
  }

  /**
   * 获取服务状态
   */
  getServiceStatus(): {
    providers: Array<{ name: LLMProvider; available: boolean }>;
    defaultProvider: LLMProvider;
    cacheEnabled: boolean;
    cacheSize: number;
  } {
    return {
      providers: Array.from(this.providers.entries()).map(([name, provider]) => ({
        name,
        available: provider.isAvailable(),
      })),
      defaultProvider: this.config.defaultProvider,
      cacheEnabled: this.config.cacheEnabled,
      cacheSize: this.cache.size,
    };
  }

  /**
   * 关闭服务
   */
  async close(): Promise<void> {
    await this.quotaService.close();
    this.cache.clear();
  }
}

// 导出单例实例
export const aiServiceManager = new AIServiceManager();
