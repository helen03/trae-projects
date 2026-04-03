/**
 * 语法检查服务
 * 实时检查语法错误并高亮
 */

import { v4 as uuidv4 } from 'uuid';
import {
  GrammarCheckRequest,
  GrammarCheckResponse,
  GrammarIssue,
  GrammarIssueType,
  IssueSeverity,
  IssuePosition,
} from './types';
import { BaseLLMProvider, LLMMessage } from './providers';
import { grammarConfig } from './config';
import logger from '../../utils/logger';

/**
 * 语法检查服务
 */
export class GrammarService {
  private provider: BaseLLMProvider;

  constructor(provider: BaseLLMProvider) {
    this.provider = provider;
  }

  /**
   * 执行语法检查
   */
  async checkGrammar(request: GrammarCheckRequest): Promise<GrammarCheckResponse> {
    const startTime = Date.now();

    try {
      // 验证请求
      const validatedRequest = this.validateRequest(request);

      // 如果文本过长，分批处理
      if (validatedRequest.text.length > grammarConfig.maxTextLength) {
        return this.checkGrammarInBatches(validatedRequest);
      }

      // 构建提示词
      const messages = this.buildPrompt(validatedRequest);

      // 调用LLM进行语法检查
      const response = await this.provider.chatCompletion(messages, {
        temperature: 0.3, // 低温度以获得更确定的结果
        maxTokens: 2000,
      });

      // 解析检查结果
      const issues = this.parseGrammarIssues(response.content, validatedRequest.text);
      const stats = this.calculateStats(issues);

      const processingTime = Date.now() - startTime;

      logger.info('Grammar check completed', {
        provider: this.provider.getProvider(),
        issuesCount: issues.length,
        processingTime,
        textLength: validatedRequest.text.length,
      });

      return {
        issues,
        stats,
        provider: this.provider.getProvider(),
        processingTime,
      };
    } catch (error) {
      logger.error('Failed to check grammar', { error, request });
      throw error;
    }
  }

  /**
   * 分批检查长文本
   */
  private async checkGrammarInBatches(
    request: GrammarCheckRequest
  ): Promise<GrammarCheckResponse> {
    const text = request.text;
    const batchSize = grammarConfig.batchSize;
    const allIssues: GrammarIssue[] = [];
    let totalProcessingTime = 0;

    // 按句子或段落分割文本
    const segments = this.segmentText(text, batchSize);

    for (const segment of segments) {
      const segmentRequest: GrammarCheckRequest = {
        ...request,
        text: segment.text,
      };

      const messages = this.buildPrompt(segmentRequest);
      const response = await this.provider.chatCompletion(messages, {
        temperature: 0.3,
        maxTokens: 1500,
      });

      const issues = this.parseGrammarIssues(
        response.content,
        segment.text,
        segment.offset
      );

      allIssues.push(...issues);
      totalProcessingTime += 0; // 将在后面计算
    }

    const stats = this.calculateStats(allIssues);

    return {
      issues: allIssues,
      stats,
      provider: this.provider.getProvider(),
      processingTime: Date.now(), // 简化处理
    };
  }

  /**
   * 验证请求参数
   */
  private validateRequest(request: GrammarCheckRequest): GrammarCheckRequest {
    return {
      ...request,
      language: request.language || 'zh',
      checkSpelling: request.checkSpelling ?? grammarConfig.defaultCheckSpelling,
      checkGrammar: request.checkGrammar ?? grammarConfig.defaultCheckGrammar,
      checkStyle: request.checkStyle ?? grammarConfig.defaultCheckStyle,
    };
  }

  /**
   * 构建提示词
   */
  private buildPrompt(request: GrammarCheckRequest): LLMMessage[] {
    const checkTypes: string[] = [];
    if (request.checkSpelling) checkTypes.push('拼写错误');
    if (request.checkGrammar) checkTypes.push('语法错误');
    if (request.checkStyle) checkTypes.push('风格问题');

    const language = request.language === 'zh' ? '中文' : 'English';

    const systemPrompt = `你是一位专业的语法检查专家，擅长发现并修正${language}文本中的错误。

请检查以下类型的错误：
${checkTypes.map(type => `- ${type}`).join('\n')}

对于每个发现的问题，请提供：
1. 问题类型（spelling/grammar/punctuation/style/word_choice）
2. 严重程度（error/warning/suggestion）
3. 问题描述
4. 原文内容
5. 修改建议
6. 位置信息（起始和结束字符位置）
7. 解释说明（为什么需要修改）

请以JSON格式输出，格式如下：
{
  "issues": [
    {
      "type": "grammar",
      "severity": "error",
      "message": "主谓不一致",
      "original": "他们是一个学生",
      "suggestion": "他们是一群学生",
      "position": { "start": 0, "end": 7 },
      "explanation": "主语'他们'是复数，谓语也应该用复数形式"
    }
  ]
}

如果没有发现问题，请返回空数组：{ "issues": [] }`;

    const userPrompt = `请检查以下文本的语法和拼写错误：

---文本---
${request.text}
---文本结束---

请以JSON格式返回所有发现的问题。`;

    return [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ];
  }

  /**
   * 解析语法问题
   */
  private parseGrammarIssues(
    content: string,
    originalText: string,
    offset: number = 0
  ): GrammarIssue[] {
    try {
      // 提取JSON内容
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        return [];
      }

      const parsed = JSON.parse(jsonMatch[0]);

      if (!parsed.issues || !Array.isArray(parsed.issues)) {
        return [];
      }

      return parsed.issues.map((issue: Record<string, unknown>) => {
        const position: IssuePosition = {
          start: (issue.position as IssuePosition)?.start || 0,
          end: (issue.position as IssuePosition)?.end || 0,
        };

        // 调整位置偏移
        if (offset > 0) {
          position.start += offset;
          position.end += offset;
        }

        return {
          id: uuidv4(),
          type: (issue.type as GrammarIssueType) || 'grammar',
          severity: (issue.severity as IssueSeverity) || 'warning',
          message: String(issue.message || '未知问题'),
          original: String(issue.original || ''),
          suggestion: String(issue.suggestion || ''),
          position,
          explanation: issue.explanation ? String(issue.explanation) : undefined,
        };
      });
    } catch (error) {
      logger.error('Failed to parse grammar issues', { error, content });
      return [];
    }
  }

  /**
   * 计算统计信息
   */
  private calculateStats(issues: GrammarIssue[]): GrammarCheckResponse['stats'] {
    return {
      errorCount: issues.filter(i => i.severity === 'error').length,
      warningCount: issues.filter(i => i.severity === 'warning').length,
      suggestionCount: issues.filter(i => i.severity === 'suggestion').length,
    };
  }

  /**
   * 分段文本
   */
  private segmentText(
    text: string,
    maxSegmentSize: number
  ): Array<{ text: string; offset: number }> {
    const segments: Array<{ text: string; offset: number }> = [];
    let currentPos = 0;

    // 按段落分割
    const paragraphs = text.split(/\n\n+/);

    let currentSegment = '';
    let currentOffset = 0;

    for (const paragraph of paragraphs) {
      // 如果当前段落加上已有内容超过限制，先保存当前段
      if (currentSegment.length + paragraph.length > maxSegmentSize && currentSegment.length > 0) {
        segments.push({ text: currentSegment.trim(), offset: currentOffset });
        currentOffset += currentSegment.length;
        currentSegment = '';
      }

      // 如果单个段落就超过限制，需要进一步分割
      if (paragraph.length > maxSegmentSize) {
        // 按句子分割
        const sentences = paragraph.match(/[^。！？.!?]+[。！？.!?]+/g) || [paragraph];
        
        for (const sentence of sentences) {
          if (currentSegment.length + sentence.length > maxSegmentSize && currentSegment.length > 0) {
            segments.push({ text: currentSegment.trim(), offset: currentOffset });
            currentOffset += currentSegment.length;
            currentSegment = '';
          }
          currentSegment += sentence;
        }
      } else {
        currentSegment += paragraph + '\n\n';
      }
    }

    // 添加最后一段
    if (currentSegment.trim().length > 0) {
      segments.push({ text: currentSegment.trim(), offset: currentOffset });
    }

    return segments;
  }

  /**
   * 快速语法检查（用于实时高亮）
   * 使用本地规则进行快速检查
   */
  quickCheck(text: string): GrammarIssue[] {
    const issues: GrammarIssue[] = [];
    let position = 0;

    // 常见中文语法错误规则
    const rules = [
      {
        pattern: /的得地/g,
        type: 'grammar' as GrammarIssueType,
        severity: 'warning' as IssueSeverity,
        message: '请检查"的/得/地"的使用',
        suggestion: '的：定语标记；得：补语标记；地：状语标记',
      },
      {
        pattern: /[，,][，,]+/g,
        type: 'punctuation' as GrammarIssueType,
        severity: 'error' as IssueSeverity,
        message: '多余的标点符号',
        suggestion: '删除多余的逗号',
      },
      {
        pattern: /[。！？.!?][。！？.!?]+/g,
        type: 'punctuation' as GrammarIssueType,
        severity: 'error' as IssueSeverity,
        message: '重复的标点符号',
        suggestion: '只保留一个标点符号',
      },
      {
        pattern: /\s{2,}/g,
        type: 'style' as GrammarIssueType,
        severity: 'suggestion' as IssueSeverity,
        message: '多余的空格',
        suggestion: '删除多余的空格',
      },
    ];

    for (const rule of rules) {
      let match;
      while ((match = rule.pattern.exec(text)) !== null) {
        issues.push({
          id: uuidv4(),
          type: rule.type,
          severity: rule.severity,
          message: rule.message,
          original: match[0],
          suggestion: rule.suggestion,
          position: {
            start: match.index,
            end: match.index + match[0].length,
          },
        });
      }
    }

    return issues;
  }

  /**
   * 批量修复问题
   */
  applyFixes(text: string, issues: GrammarIssue[]): string {
    // 按位置倒序排序，避免替换时位置偏移
    const sortedIssues = [...issues].sort((a, b) => b.position.start - a.position.start);

    let result = text;
    for (const issue of sortedIssues) {
      if (issue.suggestion) {
        result =
          result.substring(0, issue.position.start) +
          issue.suggestion +
          result.substring(issue.position.end);
      }
    }

    return result;
  }
}
