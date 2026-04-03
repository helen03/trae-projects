/**
 * Fallback LLM提供商
 * 当所有主要提供商都失败时使用的降级方案
 * 提供简单的本地规则和模板响应
 */

import { BaseLLMProvider, LLMMessage, LLMResponse } from './base-provider';
import { GenerationOptions } from '../types';

/**
 * Fallback提供商
 * 提供基础的文本处理功能，不依赖外部API
 */
export class FallbackProvider extends BaseLLMProvider {
  constructor() {
    super({
      provider: 'fallback',
      apiKey: '',
      model: 'fallback',
      maxTokens: 1000,
      temperature: 0.5,
      timeout: 5000,
      retryAttempts: 1,
      enabled: true,
    });
  }

  /**
   * 发送聊天完成请求
   * 提供简单的模板响应
   */
  async chatCompletion(
    messages: LLMMessage[],
    _options?: Partial<GenerationOptions>
  ): Promise<LLMResponse> {
    const startTime = Date.now();
    
    // 获取最后一条用户消息
    const lastMessage = messages[messages.length - 1];
    if (!lastMessage || lastMessage.role !== 'user') {
      return this.createResponse('抱歉，我无法理解您的请求。');
    }

    const userContent = lastMessage.content.toLowerCase();
    
    // 根据关键词返回简单的模板响应
    let response = '';
    
    if (userContent.includes('续写') || userContent.includes('继续')) {
      response = this.generateContinuationFallback();
    } else if (userContent.includes('语法') || userContent.includes('检查')) {
      response = this.generateGrammarFallback();
    } else if (userContent.includes('标题') || userContent.includes('题目')) {
      response = this.generateTitleFallback();
    } else {
      response = this.generateGenericFallback();
    }

    return {
      content: response,
      usage: {
        promptTokens: this.estimateTokens(lastMessage.content),
        completionTokens: this.estimateTokens(response),
        totalTokens: this.estimateTokens(lastMessage.content) + this.estimateTokens(response),
      },
      model: 'fallback',
    };
  }

  /**
   * 创建标准响应
   */
  private createResponse(content: string): LLMResponse {
    return {
      content,
      usage: {
        promptTokens: 0,
        completionTokens: this.estimateTokens(content),
        totalTokens: this.estimateTokens(content),
      },
      model: 'fallback',
    };
  }

  /**
   * 估算token数量（简化版）
   */
  private estimateTokens(text: string): number {
    // 简化的估算：中文字符约1.5个token，英文单词约1个token
    const chineseChars = (text.match(/[\u4e00-\u9fa5]/g) || []).length;
    const englishWords = (text.match(/[a-zA-Z]+/g) || []).length;
    return Math.ceil(chineseChars * 1.5 + englishWords);
  }

  /**
   * 生成续写降级响应
   */
  private generateContinuationFallback(): string {
    return JSON.stringify({
      options: [
        {
          id: 'fallback-1',
          text: '【AI服务暂时不可用】这是备选方案生成的续写内容。建议稍后重试以获取更好的AI续写效果。',
          confidence: 0.3,
          style: 'general',
          wordCount: 50,
        },
        {
          id: 'fallback-2',
          text: '【服务降级模式】当前AI服务负载较高，系统已切换至降级模式。您可以继续写作，或等待服务恢复后重新生成。',
          confidence: 0.3,
          style: 'general',
          wordCount: 55,
        },
        {
          id: 'fallback-3',
          text: '【提示】AI辅助功能暂时受限。请检查您的网络连接，或联系管理员确认API配置是否正确。',
          confidence: 0.3,
          style: 'general',
          wordCount: 48,
        },
      ],
    });
  }

  /**
   * 生成语法检查降级响应
   */
  private generateGrammarFallback(): string {
    return JSON.stringify({
      issues: [
        {
          id: 'fallback-1',
          type: 'warning',
          severity: 'warning',
          message: 'AI语法检查服务暂时不可用',
          original: '',
          suggestion: '请稍后重试',
          position: { start: 0, end: 0 },
          explanation: '当前AI服务处于降级模式，无法提供完整的语法检查功能。',
        },
      ],
      stats: {
        errorCount: 0,
        warningCount: 1,
        suggestionCount: 0,
      },
    });
  }

  /**
   * 生成标题优化降级响应
   */
  private generateTitleFallback(): string {
    return JSON.stringify({
      titles: [
        {
          id: 'fallback-1',
          title: '【AI服务降级】标题优化功能暂时受限',
          score: 30,
          style: 'general',
          tags: ['降级模式'],
          explanation: '当前AI服务不可用，这是备选响应。',
        },
        {
          id: 'fallback-2',
          title: '请稍后重试获取更好的标题建议',
          score: 25,
          style: 'general',
          tags: ['服务恢复'],
          explanation: '建议检查API配置或网络连接。',
        },
        {
          id: 'fallback-3',
          title: 'AI辅助创作 - 服务维护中',
          score: 20,
          style: 'general',
          tags: ['维护'],
          explanation: '系统正在维护中，请稍后再试。',
        },
      ],
    });
  }

  /**
   * 生成通用降级响应
   */
  private generateGenericFallback(): string {
    return '【系统提示】AI服务当前不可用。可能的原因：\n1. API密钥配置错误\n2. 网络连接问题\n3. 服务提供商限制\n4. 系统维护中\n\n请检查配置或稍后重试。';
  }
}
