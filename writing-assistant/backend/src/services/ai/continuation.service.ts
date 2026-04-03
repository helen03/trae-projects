/**
 * 文本续写服务
 * 基于上下文生成3-5个续写选项
 */

import { v4 as uuidv4 } from 'uuid';
import {
  TextContinuationRequest,
  TextContinuationResponse,
  ContinuationOption,
  WritingScenario,
  ContentStyle,
  LLMProvider,
} from './types';
import { BaseLLMProvider, LLMMessage } from './providers';
import { scenarioPrompts, stylePrompts, continuationConfig } from './config';
import logger from '../../utils/logger';

/**
 * 文本续写服务
 */
export class ContinuationService {
  private provider: BaseLLMProvider;

  constructor(provider: BaseLLMProvider) {
    this.provider = provider;
  }

  /**
   * 生成文本续写选项
   */
  async generateContinuation(
    request: TextContinuationRequest
  ): Promise<TextContinuationResponse> {
    const startTime = Date.now();

    try {
      // 验证和规范化请求参数
      const validatedRequest = this.validateRequest(request);
      
      // 构建提示词
      const messages = this.buildPrompt(validatedRequest);
      
      // 调用LLM生成续写
      const response = await this.provider.chatCompletion(messages, {
        temperature: validatedRequest.temperature,
        maxTokens: validatedRequest.maxLength! * validatedRequest.maxOptions! * 2,
      });

      // 解析生成的内容
      const options = this.parseContinuationOptions(
        response.content,
        validatedRequest.maxOptions!
      );

      const processingTime = Date.now() - startTime;

      logger.info('Continuation generated', {
        provider: this.provider.getProvider(),
        optionsCount: options.length,
        processingTime,
        scenario: validatedRequest.scenario,
      });

      return {
        options,
        provider: this.provider.getProvider(),
        processingTime,
        cached: false,
      };
    } catch (error) {
      logger.error('Failed to generate continuation', { error, request });
      throw error;
    }
  }

  /**
   * 验证和规范化请求参数
   */
  private validateRequest(request: TextContinuationRequest): TextContinuationRequest {
    const maxOptions = Math.min(
      Math.max(
        request.maxOptions || continuationConfig.defaultOptions,
        continuationConfig.minOptions
      ),
      continuationConfig.maxOptions
    );

    const maxLength = Math.min(
      Math.max(
        request.maxLength || continuationConfig.defaultLength,
        continuationConfig.minLength
      ),
      continuationConfig.maxLength
    );

    const temperature = Math.min(
      Math.max(
        request.temperature || continuationConfig.defaultTemperature,
        continuationConfig.temperatureRange.min
      ),
      continuationConfig.temperatureRange.max
    );

    return {
      ...request,
      maxOptions,
      maxLength,
      temperature,
      style: request.style || 'creative',
      language: request.language || 'zh',
    };
  }

  /**
   * 构建提示词
   */
  private buildPrompt(request: TextContinuationRequest): LLMMessage[] {
    const scenario = scenarioPrompts[request.scenario] || scenarioPrompts.general;
    const style = request.style ? stylePrompts[request.style] : stylePrompts.creative;
    const language = request.language === 'zh' ? '中文' : 'English';

    const systemPrompt = `你是一位专业的写作助手，擅长根据上下文生成连贯、自然的续写内容。

当前写作场景：${scenario}
写作风格：${style}
输出语言：${language}

请根据提供的前文内容，生成${request.maxOptions}个不同的续写选项。每个选项应该：
1. 与前文保持连贯性和一致性
2. 符合当前写作场景的特点
3. 体现指定的写作风格
4. 长度控制在${request.maxLength}字左右
5. 具有创意和吸引力

请以JSON格式输出，格式如下：
{
  "options": [
    {
      "text": "续写内容1",
      "style": "风格描述",
      "wordCount": 字数
    },
    ...
  ]
}`;

    const userPrompt = `请为以下内容生成续写选项：

---前文---
${request.context}
---前文结束---

请生成${request.maxOptions}个不同的续写选项，以JSON格式返回。`;

    return [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ];
  }

  /**
   * 解析续写选项
   */
  private parseContinuationOptions(
    content: string,
    maxOptions: number
  ): ContinuationOption[] {
    try {
      // 尝试提取JSON内容
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('No JSON content found in response');
      }

      const parsed = JSON.parse(jsonMatch[0]);
      
      if (!parsed.options || !Array.isArray(parsed.options)) {
        throw new Error('Invalid response format: missing options array');
      }

      // 限制选项数量
      const options = parsed.options.slice(0, maxOptions);

      return options.map((opt: Record<string, unknown>, index: number) => ({
        id: uuidv4(),
        text: String(opt.text || '').trim(),
        confidence: this.calculateConfidence(opt),
        style: (opt.style as ContentStyle) || 'creative',
        wordCount: opt.wordCount || this.countWords(String(opt.text || '')),
      }));
    } catch (error) {
      logger.error('Failed to parse continuation options', { error, content });
      
      // 如果解析失败，尝试从文本中提取
      return this.extractOptionsFromText(content, maxOptions);
    }
  }

  /**
   * 从文本中提取选项（降级方案）
   */
  private extractOptionsFromText(content: string, maxOptions: number): ContinuationOption[] {
    // 尝试按数字或换行分割
    const lines = content
      .split(/\n+|\d+\./)
      .map(line => line.trim())
      .filter(line => line.length > 10);

    const options: ContinuationOption[] = [];
    
    for (let i = 0; i < Math.min(lines.length, maxOptions); i++) {
      options.push({
        id: uuidv4(),
        text: lines[i],
        confidence: 0.6,
        style: 'creative',
        wordCount: this.countWords(lines[i]),
      });
    }

    // 如果没有提取到足够选项，返回整个内容作为一个选项
    if (options.length === 0) {
      options.push({
        id: uuidv4(),
        text: content.trim(),
        confidence: 0.5,
        style: 'creative',
        wordCount: this.countWords(content),
      });
    }

    return options;
  }

  /**
   * 计算置信度
   */
  private calculateConfidence(option: Record<string, unknown>): number {
    // 基于内容质量计算置信度
    const text = String(option.text || '');
    let confidence = 0.7;

    // 长度适中增加置信度
    const wordCount = this.countWords(text);
    if (wordCount >= 50 && wordCount <= 500) {
      confidence += 0.1;
    }

    // 包含标点符号表示完整性
    if (/[。！？.!?]$/.test(text)) {
      confidence += 0.1;
    }

    // 内容多样性
    if (text.length > 20) {
      const uniqueChars = new Set(text).size;
      const diversity = uniqueChars / text.length;
      confidence += diversity * 0.1;
    }

    return Math.min(confidence, 1.0);
  }

  /**
   * 计算字数
   */
  private countWords(text: string): number {
    // 中文字符
    const chineseChars = (text.match(/[\u4e00-\u9fa5]/g) || []).length;
    // 英文单词
    const englishWords = (text.match(/[a-zA-Z]+/g) || []).length;
    
    return chineseChars + englishWords;
  }

  /**
   * 批量生成续写（用于不同风格）
   */
  async generateMultiStyleContinuation(
    request: TextContinuationRequest,
    styles: ContentStyle[]
  ): Promise<Record<ContentStyle, ContinuationOption[]>> {
    const results: Record<string, ContinuationOption[]> = {};

    for (const style of styles) {
      const styleRequest = { ...request, style };
      const response = await this.generateContinuation(styleRequest);
      results[style] = response.options;
    }

    return results;
  }
}
