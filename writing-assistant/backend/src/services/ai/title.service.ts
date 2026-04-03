/**
 * 标题优化服务
 * 生成5-10个标题候选
 */

import { v4 as uuidv4 } from 'uuid';
import {
  TitleOptimizationRequest,
  TitleOptimizationResponse,
  TitleOption,
  ContentStyle,
} from './types';
import { BaseLLMProvider, LLMMessage } from './providers';
import { scenarioPrompts, stylePrompts, titleConfig } from './config';
import logger from '../../utils/logger';

/**
 * 标题优化服务
 */
export class TitleService {
  private provider: BaseLLMProvider;

  constructor(provider: BaseLLMProvider) {
    this.provider = provider;
  }

  /**
   * 生成标题优化选项
   */
  async optimizeTitle(request: TitleOptimizationRequest): Promise<TitleOptimizationResponse> {
    const startTime = Date.now();

    try {
      // 验证请求
      const validatedRequest = this.validateRequest(request);

      // 构建提示词
      const messages = this.buildPrompt(validatedRequest);

      // 调用LLM生成标题
      const response = await this.provider.chatCompletion(messages, {
        temperature: 0.8, // 较高温度以获得多样化的标题
        maxTokens: 1500,
      });

      // 解析生成的标题
      const titles = this.parseTitleOptions(
        response.content,
        validatedRequest.count!
      );

      // 按评分排序
      const sortedTitles = titles.sort((a, b) => b.score - a.score);

      const processingTime = Date.now() - startTime;

      logger.info('Title optimization completed', {
        provider: this.provider.getProvider(),
        titlesCount: sortedTitles.length,
        processingTime,
        scenario: validatedRequest.scenario,
      });

      return {
        titles: sortedTitles,
        provider: this.provider.getProvider(),
        processingTime,
      };
    } catch (error) {
      logger.error('Failed to optimize title', { error, request });
      throw error;
    }
  }

  /**
   * 验证请求参数
   */
  private validateRequest(request: TitleOptimizationRequest): TitleOptimizationRequest {
    // 验证内容长度
    const contentLength = request.content.length;
    if (contentLength < titleConfig.minContentLength) {
      throw new Error(`Content too short. Minimum length is ${titleConfig.minContentLength} characters`);
    }
    if (contentLength > titleConfig.maxContentLength) {
      // 截断过长的内容
      request = {
        ...request,
        content: request.content.substring(0, titleConfig.maxContentLength),
      };
    }

    const count = Math.min(
      Math.max(request.count || titleConfig.defaultCount, titleConfig.minCount),
      titleConfig.maxCount
    );

    return {
      ...request,
      count,
      style: request.style || 'creative',
      language: request.language || 'zh',
    };
  }

  /**
   * 构建提示词
   */
  private buildPrompt(request: TitleOptimizationRequest): LLMMessage[] {
    const scenario = scenarioPrompts[request.scenario] || scenarioPrompts.general;
    const style = request.style ? stylePrompts[request.style] : stylePrompts.creative;
    const language = request.language === 'zh' ? '中文' : 'English';
    const keywordsHint = request.keywords && request.keywords.length > 0
      ? `希望包含的关键词：${request.keywords.join('、')}`
      : '';
    const currentTitleHint = request.currentTitle
      ? `当前标题：${request.currentTitle}`
      : '';

    const systemPrompt = `你是一位专业的标题优化专家，擅长创作吸引人的文章标题。

当前写作场景：${scenario}
标题风格：${style}
输出语言：${language}

请根据文章内容生成${request.count}个不同的标题选项。每个标题应该：
1. 准确概括文章核心内容
2. 具有吸引力和点击欲望
3. 符合当前写作场景的特点
4. 体现指定的风格特点
5. 长度适中（建议10-30字）

标题技巧建议：
- 使用数字：如"5个方法"、"3个技巧"
- 制造悬念：如"你绝对想不到..."、"原来..."
- 提出问题：如"为什么..."、"如何..."
- 情感共鸣：如"令人..."、"震撼..."
- 实用价值：如"攻略"、"指南"、"必看"

请以JSON格式输出，格式如下：
{
  "titles": [
    {
      "title": "标题内容",
      "score": 85,
      "style": "creative",
      "tags": ["数字", "实用"],
      "explanation": "这个标题好在..."
    }
  ]
}

评分标准（0-100）：
- 准确性：是否准确反映文章内容（30分）
- 吸引力：是否能吸引读者点击（30分）
- 创意性：是否有新意和独特性（20分）
- 可读性：是否简洁易读（20分）`;

    const userPrompt = `请为以下文章生成${request.count}个优化的标题：

${currentTitleHint}
${keywordsHint}

---文章内容---
${request.content.substring(0, 2000)}
---文章内容结束---

请生成${request.count}个不同的标题选项，以JSON格式返回。每个标题需要包含评分、风格和标签。`;

    return [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ];
  }

  /**
   * 解析标题选项
   */
  private parseTitleOptions(content: string, maxCount: number): TitleOption[] {
    try {
      // 提取JSON内容
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('No JSON content found in response');
      }

      const parsed = JSON.parse(jsonMatch[0]);

      if (!parsed.titles || !Array.isArray(parsed.titles)) {
        throw new Error('Invalid response format: missing titles array');
      }

      // 限制数量
      const titles = parsed.titles.slice(0, maxCount);

      return titles.map((title: Record<string, unknown>) => ({
        id: uuidv4(),
        title: String(title.title || '').trim(),
        score: Math.min(Math.max(Number(title.score) || 70, 0), 100),
        style: (title.style as ContentStyle) || 'creative',
        tags: Array.isArray(title.tags) ? title.tags.map(String) : [],
        explanation: title.explanation ? String(title.explanation) : undefined,
      }));
    } catch (error) {
      logger.error('Failed to parse title options', { error, content });

      // 如果解析失败，尝试从文本中提取
      return this.extractTitlesFromText(content, maxCount);
    }
  }

  /**
   * 从文本中提取标题（降级方案）
   */
  private extractTitlesFromText(content: string, maxCount: number): TitleOption[] {
    // 尝试按数字或换行分割
    const lines = content
      .split(/\n+|\d+\./)
      .map(line => line.trim())
      .filter(line => {
        // 过滤掉过短或过长的行
        const len = line.length;
        return len >= 5 && len <= 50 && !line.startsWith('{') && !line.startsWith('}');
      });

    const titles: TitleOption[] = [];

    for (let i = 0; i < Math.min(lines.length, maxCount); i++) {
      const title = lines[i].replace(/^[""']|[""']$/g, '').trim();
      if (title) {
        titles.push({
          id: uuidv4(),
          title,
          score: 70 - i * 5, // 递减评分
          style: 'creative',
          tags: ['自动提取'],
          explanation: '从AI响应中提取的标题',
        });
      }
    }

    return titles;
  }

  /**
   * 分析标题效果
   */
  analyzeTitle(title: string): {
    length: number;
    hasNumber: boolean;
    hasQuestion: boolean;
    hasEmotion: boolean;
    hasKeywords: string[];
    suggestions: string[];
  } {
    const analysis = {
      length: title.length,
      hasNumber: /\d+/.test(title),
      hasQuestion: /[?？]/.test(title),
      hasEmotion: /[！!]|令人|震撼|惊人|必看|绝密/.test(title),
      hasKeywords: [] as string[],
      suggestions: [] as string[],
    };

    // 检查关键词
    const keywords = ['攻略', '指南', '技巧', '方法', '秘诀', '必看', '推荐', '最新', '最全'];
    analysis.hasKeywords = keywords.filter(kw => title.includes(kw));

    // 生成建议
    if (title.length < 10) {
      analysis.suggestions.push('标题较短，建议增加描述性词语');
    }
    if (title.length > 30) {
      analysis.suggestions.push('标题较长，建议精简内容');
    }
    if (!analysis.hasNumber) {
      analysis.suggestions.push('考虑使用数字增加吸引力，如"5个技巧"');
    }
    if (!analysis.hasQuestion && !analysis.hasEmotion) {
      analysis.suggestions.push('考虑使用疑问句或情感词增加互动性');
    }
    if (analysis.hasKeywords.length === 0) {
      analysis.suggestions.push('考虑添加关键词如"攻略"、"指南"等');
    }

    return analysis;
  }

  /**
   * A/B测试标题
   */
  async generateABTestTitles(
    request: TitleOptimizationRequest,
    variants: number = 2
  ): Promise<TitleOption[][]> {
    const results: TitleOption[][] = [];

    for (let i = 0; i < variants; i++) {
      const variantRequest: TitleOptimizationRequest = {
        ...request,
        style: i === 0 ? 'creative' : 'professional',
      };

      const response = await this.optimizeTitle(variantRequest);
      results.push(response.titles);
    }

    return results;
  }

  /**
   * 根据关键词生成标题
   */
  async generateTitlesByKeywords(
    keywords: string[],
    scenario: TitleOptimizationRequest['scenario'],
    count: number = 5
  ): Promise<TitleOption[]> {
    const mockContent = keywords.join('，');

    const request: TitleOptimizationRequest = {
      content: mockContent,
      scenario,
      keywords,
      count,
    };

    const response = await this.optimizeTitle(request);
    return response.titles;
  }
}
