/**
 * Claude LLM提供商实现
 * 支持Claude 3系列模型
 */

import { BaseLLMProvider, LLMMessage, LLMResponse } from './base-provider';
import { GenerationOptions, AIServiceError } from '../types';

/**
 * Claude API响应结构
 */
interface ClaudeResponse {
  id: string;
  type: string;
  role: string;
  model: string;
  content: Array<{
    type: string;
    text: string;
  }>;
  stop_reason: string | null;
  stop_sequence: string | null;
  usage: {
    input_tokens: number;
    output_tokens: number;
  };
}

/**
 * Claude提供商
 */
export class ClaudeProvider extends BaseLLMProvider {
  private baseURL: string;
  private apiVersion: string;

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
      provider: 'claude',
      apiKey: config.apiKey,
      baseURL: config.baseURL || 'https://api.anthropic.com',
      model: config.model || 'claude-3-sonnet-20240229',
      maxTokens: config.maxTokens || 2000,
      temperature: config.temperature ?? 0.7,
      timeout: config.timeout || 30000,
      retryAttempts: config.retryAttempts || 3,
      enabled: config.enabled ?? true,
    });

    this.baseURL = this.config.baseURL || 'https://api.anthropic.com';
    this.apiVersion = '2023-06-01';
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
        // Claude使用不同的消息格式，需要转换
        const { system, convertedMessages } = this.convertMessages(messages);

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), this.config.timeout);

        const requestBody: Record<string, unknown> = {
          model: this.config.model,
          messages: convertedMessages,
          max_tokens: options?.maxTokens || this.config.maxTokens,
          temperature: options?.temperature ?? this.config.temperature,
          top_p: options?.topP,
        };

        // Claude支持system参数
        if (system) {
          requestBody.system = system;
        }

        const response = await fetch(`${this.baseURL}/v1/messages`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': this.config.apiKey,
            'anthropic-version': this.apiVersion,
          },
          body: JSON.stringify(requestBody),
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({})) as { error?: { message?: string } };
          throw new Error(
            `Claude API error: ${response.status} - ${errorData.error?.message || response.statusText}`
          );
        }

        const data = await response.json() as ClaudeResponse;

        if (!data.content || data.content.length === 0) {
          throw new Error('No content returned from Claude');
        }

        return {
          content: data.content.map(c => c.text).join(''),
          usage: {
            promptTokens: data.usage.input_tokens,
            completionTokens: data.usage.output_tokens,
            totalTokens: data.usage.input_tokens + data.usage.output_tokens,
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
   * 转换消息格式为Claude格式
   * Claude不支持system角色的消息，需要特殊处理
   */
  private convertMessages(messages: LLMMessage[]): {
    system?: string;
    convertedMessages: Array<{ role: 'user' | 'assistant'; content: string }>;
  } {
    let system: string | undefined;
    const convertedMessages: Array<{ role: 'user' | 'assistant'; content: string }> = [];

    for (const message of messages) {
      if (message.role === 'system') {
        // Claude使用单独的system参数
        system = message.content;
      } else {
        convertedMessages.push({
          role: message.role,
          content: message.content,
        });
      }
    }

    return { system, convertedMessages };
  }

  /**
   * 流式聊天完成
   */
  async *streamChatCompletion(
    messages: LLMMessage[],
    options?: Partial<GenerationOptions>
  ): AsyncGenerator<string, void, unknown> {
    const { system, convertedMessages } = this.convertMessages(messages);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.config.timeout);

    try {
      const requestBody: Record<string, unknown> = {
        model: this.config.model,
        messages: convertedMessages,
        max_tokens: options?.maxTokens || this.config.maxTokens,
        temperature: options?.temperature ?? this.config.temperature,
        stream: true,
      };

      if (system) {
        requestBody.system = system;
      }

      const response = await fetch(`${this.baseURL}/v1/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': this.config.apiKey,
          'anthropic-version': this.apiVersion,
        },
        body: JSON.stringify(requestBody),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`Claude API error: ${response.status}`);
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
          if (line.startsWith('event: ')) continue;

          if (line.startsWith('data: ')) {
            const dataStr = line.slice(6);
            if (dataStr === '[DONE]') return;

            try {
              const data = JSON.parse(dataStr);
              if (data.type === 'content_block_delta') {
                const text = data.delta?.text;
                if (text) {
                  yield text;
                }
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
