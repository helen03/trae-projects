/**
 * OpenAI LLM提供商实现
 * 支持GPT-4/GPT-3.5等模型
 */

import { BaseLLMProvider, LLMMessage, LLMResponse } from './base-provider';
import { GenerationOptions, AIServiceError } from '../types';

/**
 * OpenAI API响应结构
 */
interface OpenAIResponse {
  id: string;
  object: string;
  created: number;
  model: string;
  choices: Array<{
    index: number;
    message: {
      role: string;
      content: string;
    };
    finish_reason: string;
  }>;
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

/**
 * OpenAI提供商
 */
export class OpenAIProvider extends BaseLLMProvider {
  private baseURL: string;

  constructor(config: { 
    apiKey: string; 
    baseURL?: string; 
    model?: string;
    maxTokens?: number;
    temperature?: number;
    timeout?: number;
    retryAttempts?: number;
    enabled?: boolean;
  }) {
    super({
      provider: 'openai',
      apiKey: config.apiKey,
      baseURL: config.baseURL || 'https://api.openai.com/v1',
      model: config.model || 'gpt-4',
      maxTokens: config.maxTokens || 2000,
      temperature: config.temperature ?? 0.7,
      timeout: config.timeout || 30000,
      retryAttempts: config.retryAttempts || 3,
      enabled: config.enabled ?? true,
    });
    
    this.baseURL = this.config.baseURL || 'https://api.openai.com/v1';
  }

  /**
   * 发送聊天完成请求
   */
  async chatCompletion(
    messages: LLMMessage[],
    options?: Partial<GenerationOptions>
  ): Promise<LLMResponse> {
    const startTime = Date.now();
    
    return this.withRetry(async () => {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), this.config.timeout);

        const response = await fetch(`${this.baseURL}/chat/completions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${this.config.apiKey}`,
          },
          body: JSON.stringify({
            model: this.config.model,
            messages: messages.map(m => ({
              role: m.role,
              content: m.content,
            })),
            max_tokens: options?.maxTokens || this.config.maxTokens,
            temperature: options?.temperature ?? this.config.temperature,
            top_p: options?.topP,
            frequency_penalty: options?.frequencyPenalty,
            presence_penalty: options?.presencePenalty,
            stop: options?.stopSequences,
          }),
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({})) as { error?: { message?: string } };
          throw new Error(
            `OpenAI API error: ${response.status} - ${errorData.error?.message || response.statusText}`
          );
        }

        const data = await response.json() as OpenAIResponse;
        
        if (!data.choices || data.choices.length === 0) {
          throw new Error('No completion choices returned from OpenAI');
        }

        return {
          content: data.choices[0].message.content,
          usage: {
            promptTokens: data.usage.prompt_tokens,
            completionTokens: data.usage.completion_tokens,
            totalTokens: data.usage.total_tokens,
          },
          model: data.model,
        };
      } catch (error) {
        if (error instanceof AIServiceError) {
          throw error;
        }
        throw this.handleError(error);
      }
    });
  }

  /**
   * 流式聊天完成（用于实时响应）
   */
  async *streamChatCompletion(
    messages: LLMMessage[],
    options?: Partial<GenerationOptions>
  ): AsyncGenerator<string, void, unknown> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.config.timeout);

    try {
      const response = await fetch(`${this.baseURL}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.config.apiKey}`,
        },
        body: JSON.stringify({
          model: this.config.model,
          messages: messages.map(m => ({
            role: m.role,
            content: m.content,
          })),
          max_tokens: options?.maxTokens || this.config.maxTokens,
          temperature: options?.temperature ?? this.config.temperature,
          stream: true,
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`OpenAI API error: ${response.status}`);
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('No response body');
      }

      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (line.trim() === '') continue;
          if (line.trim() === 'data: [DONE]') return;

          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6));
              const content = data.choices?.[0]?.delta?.content;
              if (content) {
                yield content;
              }
            } catch {
              // 忽略解析错误
            }
          }
        }
      }
    } catch (error) {
      throw this.handleError(error);
    }
  }
}
