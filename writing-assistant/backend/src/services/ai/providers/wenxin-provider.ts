/**
 * 文心一言 LLM提供商实现
 * 支持百度文心一言API
 */

import { BaseLLMProvider, LLMMessage, LLMResponse } from './base-provider';
import { GenerationOptions, AIServiceError } from '../types';

/**
 * 文心一言Token响应
 */
interface WenxinTokenResponse {
  refresh_token: string;
  expires_in: number;
  session_key: string;
  access_token: string;
  scope: string;
  session_secret: string;
}

/**
 * 文心一言API响应
 */
interface WenxinResponse {
  id: string;
  object: string;
  created: number;
  result: string;
  is_truncated: boolean;
  need_clear_history: boolean;
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

/**
 * 文心一言提供商
 */
export class WenxinProvider extends BaseLLMProvider {
  private baseURL: string;
  private apiSecret: string;
  private accessToken: string | null = null;
  private tokenExpiry: number = 0;

  constructor(config: {
    apiKey: string;
    apiSecret: string;
    baseURL?: string;
    model?: string;
    maxTokens?: number;
    temperature?: number;
    timeout?: number;
    retryAttempts?: number;
    enabled?: boolean;
  }) {
    super({
      provider: 'wenxin',
      apiKey: config.apiKey,
      apiSecret: config.apiSecret,
      baseURL: config.baseURL || 'https://aip.baidubce.com',
      model: config.model || 'ernie-bot-4',
      maxTokens: config.maxTokens || 2000,
      temperature: config.temperature ?? 0.7,
      timeout: config.timeout || 30000,
      retryAttempts: config.retryAttempts || 3,
      enabled: config.enabled ?? true,
    });

    this.baseURL = this.config.baseURL || 'https://aip.baidubce.com';
    this.apiSecret = config.apiSecret;
  }

  /**
   * 获取访问令牌
   */
  private async getAccessToken(): Promise<string> {
    // 检查现有令牌是否有效
    if (this.accessToken && Date.now() < this.tokenExpiry) {
      return this.accessToken;
    }

    const url = `${this.baseURL}/oauth/2.0/token?grant_type=client_credentials&client_id=${this.config.apiKey}&client_secret=${this.apiSecret}`;

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to get Wenxin access token: ${response.status}`);
    }

    const data = await response.json() as WenxinTokenResponse;
    this.accessToken = data.access_token;
    // 提前5分钟过期
    this.tokenExpiry = Date.now() + (data.expires_in - 300) * 1000;

    return this.accessToken;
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
        const accessToken = await this.getAccessToken();

        // 转换消息格式
        const { system, history, userMessage } = this.convertMessages(messages);

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), this.config.timeout);

        const requestBody: Record<string, unknown> = {
          messages: history,
          temperature: options?.temperature ?? this.config.temperature,
          top_p: options?.topP ?? 0.8,
        };

        // 添加用户消息
        if (userMessage) {
          requestBody.messages = [...history, { role: 'user', content: userMessage }];
        }

        // 添加系统提示
        if (system) {
          requestBody.system = system;
        }

        const response = await fetch(
          `${this.baseURL}/rpc/2.0/ai_custom/v1/wenxinworkshop/chat/${this.config.model}?access_token=${accessToken}`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(requestBody),
            signal: controller.signal,
          }
        );

        clearTimeout(timeoutId);

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({})) as { error_msg?: string };
          throw new Error(
            `Wenxin API error: ${response.status} - ${errorData.error_msg || response.statusText}`
          );
        }

        const data = await response.json() as WenxinResponse;

        if (!data.result) {
          throw new Error('No result returned from Wenxin');
        }

        return {
          content: data.result,
          usage: {
            promptTokens: data.usage?.prompt_tokens || 0,
            completionTokens: data.usage?.completion_tokens || 0,
            totalTokens: data.usage?.total_tokens || 0,
          },
          model: this.config.model,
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
   * 转换消息格式为文心一言格式
   */
  private convertMessages(messages: LLMMessage[]): {
    system?: string;
    history: Array<{ role: 'user' | 'assistant'; content: string }>;
    userMessage?: string;
  } {
    let system: string | undefined;
    const history: Array<{ role: 'user' | 'assistant'; content: string }> = [];
    let userMessage: string | undefined;

    // 分离系统提示和历史消息
    const nonSystemMessages = messages.filter(m => {
      if (m.role === 'system') {
        system = m.content;
        return false;
      }
      return true;
    });

    // 构建历史对话（排除最后一条用户消息）
    for (let i = 0; i < nonSystemMessages.length - 1; i += 2) {
      const userMsg = nonSystemMessages[i];
      const assistantMsg = nonSystemMessages[i + 1];

      if (userMsg?.role === 'user') {
        history.push({ role: 'user', content: userMsg.content });
      }
      if (assistantMsg?.role === 'assistant') {
        history.push({ role: 'assistant', content: assistantMsg.content });
      }
    }

    // 最后一条用户消息
    const lastMessage = nonSystemMessages[nonSystemMessages.length - 1];
    if (lastMessage?.role === 'user') {
      userMessage = lastMessage.content;
    }

    return { system, history, userMessage };
  }

  /**
   * 流式聊天完成
   */
  async *streamChatCompletion(
    messages: LLMMessage[],
    options?: Partial<GenerationOptions>
  ): AsyncGenerator<string, void, unknown> {
    const accessToken = await this.getAccessToken();
    const { system, history, userMessage } = this.convertMessages(messages);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.config.timeout);

    try {
      const requestBody: Record<string, unknown> = {
        messages: history,
        temperature: options?.temperature ?? this.config.temperature,
        top_p: options?.topP ?? 0.8,
        stream: true,
      };

      if (userMessage) {
        requestBody.messages = [...history, { role: 'user', content: userMessage }];
      }

      if (system) {
        requestBody.system = system;
      }

      const response = await fetch(
        `${this.baseURL}/rpc/2.0/ai_custom/v1/wenxinworkshop/chat/${this.config.model}?access_token=${accessToken}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(requestBody),
          signal: controller.signal,
        }
      );

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`Wenxin API error: ${response.status}`);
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
          if (line.startsWith('data: ')) {
            const dataStr = line.slice(6);
            if (dataStr === '[DONE]') return;

            try {
              const data = JSON.parse(dataStr);
              const result = data.result;
              if (result) {
                yield result;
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
