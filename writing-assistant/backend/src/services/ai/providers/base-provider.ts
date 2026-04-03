/**
 * LLM提供商基类
 * 定义所有LLM提供商的通用接口和抽象方法
 */

import { LLMConfig, LLMProvider, GenerationOptions, AIResponseMetadata, AIServiceError } from '../types';
import { v4 as uuidv4 } from 'uuid';

/**
 * LLM消息接口
 */
export interface LLMMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

/**
 * LLM响应接口
 */
export interface LLMResponse {
  content: string;
  usage: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  model: string;
}

/**
 * LLM提供商基类
 */
export abstract class BaseLLMProvider {
  protected config: LLMConfig;
  protected provider: LLMProvider;

  constructor(config: LLMConfig) {
    this.config = config;
    this.provider = config.provider;
  }

  /**
   * 检查提供商是否可用
   */
  isAvailable(): boolean {
    return this.config.enabled && !!this.config.apiKey;
  }

  /**
   * 获取提供商名称
   */
  getProvider(): LLMProvider {
    return this.provider;
  }

  /**
   * 获取配置
   */
  getConfig(): LLMConfig {
    return { ...this.config };
  }

  /**
   * 发送聊天完成请求（抽象方法，子类必须实现）
   */
  abstract chatCompletion(
    messages: LLMMessage[],
    options?: Partial<GenerationOptions>
  ): Promise<LLMResponse>;

  /**
   * 生成元数据
   */
  protected generateMetadata(
    response: LLMResponse,
    startTime: number
  ): AIResponseMetadata {
    return {
      provider: this.provider,
      model: response.model,
      tokensUsed: {
        prompt: response.usage.promptTokens,
        completion: response.usage.completionTokens,
        total: response.usage.totalTokens,
      },
      processingTime: Date.now() - startTime,
      cached: false,
      requestId: uuidv4(),
    };
  }

  /**
   * 处理错误
   */
  protected handleError(error: unknown): AIServiceError {
    if (error instanceof AIServiceError) {
      return error;
    }

    const message = error instanceof Error ? error.message : 'Unknown error';
    
    // 根据错误信息判断错误类型
    if (message.includes('timeout') || message.includes('ETIMEDOUT')) {
      return new AIServiceError('TIMEOUT', 'Request timeout', error, this.provider);
    }
    
    if (message.includes('rate limit') || message.includes('429')) {
      return new AIServiceError('RATE_LIMIT_EXCEEDED', 'Rate limit exceeded', error, this.provider);
    }
    
    if (message.includes('quota') || message.includes('insufficient')) {
      return new AIServiceError('QUOTA_EXCEEDED', 'API quota exceeded', error, this.provider);
    }
    
    if (message.includes('invalid') || message.includes('400')) {
      return new AIServiceError('INVALID_REQUEST', 'Invalid request', error, this.provider);
    }

    return new AIServiceError('PROVIDER_ERROR', message, error, this.provider);
  }

  /**
   * 带重试的请求包装器
   */
  protected async withRetry<T>(
    operation: () => Promise<T>,
    maxAttempts: number = this.config.retryAttempts
  ): Promise<T> {
    let lastError: Error | undefined;
    
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        return await operation();
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));
        
        // 最后一次尝试，直接抛出错误
        if (attempt === maxAttempts) {
          break;
        }
        
        // 计算延迟时间（指数退避）
        const delay = Math.min(
          1000 * Math.pow(2, attempt - 1),
          10000
        );
        
        await this.sleep(delay);
      }
    }
    
    throw lastError;
  }

  /**
   * 延迟函数
   */
  protected sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * 构建系统提示词
   */
  protected buildSystemPrompt(basePrompt: string, context?: Record<string, string>): string {
    let prompt = basePrompt;
    
    if (context) {
      Object.entries(context).forEach(([key, value]) => {
        prompt = prompt.replace(`{{${key}}}`, value);
      });
    }
    
    return prompt;
  }
}
