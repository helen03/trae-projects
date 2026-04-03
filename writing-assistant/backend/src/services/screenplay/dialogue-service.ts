/**
 * 对白优化服务
 * Dialogue Optimization Service
 * 
 * 提供对白长度分析、口语化建议、可读性分析等功能
 */

import {
  DialogueAnalysis,
  DialogueIssue,
  DialogueSuggestion,
  CharacterDialogueStats,
  ScreenplayElement,
  ElementType,
  DIALOGUE_MAX_LENGTH,
  DIALOGUE_OPTIMAL_LENGTH,
} from './types';

export class DialogueService {
  // 常见书面语到口语的映射
  private writtenToSpoken: Map<string, string> = new Map([
    ['然而', '但是'],
    ['因此', '所以'],
    ['由于', '因为'],
    ['是否', '是不是'],
    ['进行', '做'],
    ['实施', '做'],
    ['通过', '经过'],
    ['对于', '对'],
    ['关于', '关于'],
    ['虽然', '虽然'],
    ['但是', '不过'],
    ['因为', '因为'],
    ['所以', '所以'],
    ['如果', '要是'],
    ['那么', '那就'],
    ['非常', '很'],
    ['十分', '挺'],
    ['极其', '太'],
    ['相当', '蛮'],
    ['比较', '还算'],
    ['however', 'but'],
    ['therefore', 'so'],
    ['because', 'cause'],
    ['whether', 'if'],
    ['regarding', 'about'],
    ['implement', 'do'],
    ['conduct', 'do'],
    ['extremely', 'really'],
    ['very', 'really'],
    ['quite', 'pretty'],
    ['rather', 'kinda'],
  ]);

  // 过于正式的词汇
  private formalWords: string[] = [
    '兹', '谨', '此致', '敬礼', '贵方', '敝人',
    ' aforementioned', ' herein', ' thereof', ' hereby',
    ' herewith', ' pursuant', ' notwithstanding',
  ];

  // 重复的填充词
  private fillerWords: string[] = [
    '那个', '这个', '嗯', '啊', '呢', '吧', '嘛',
    'um', 'uh', 'like', 'you know', 'sort of', 'kind of',
  ];

  /**
   * 分析单条对白
   */
  analyzeDialogue(
    dialogueId: string,
    content: string,
    characterName: string,
    characterId?: string
  ): DialogueAnalysis {
    const wordCount = this.countWords(content);
    const characterCount = content.length;
    const estimatedDuration = this.estimateDuration(content);
    const readabilityScore = this.calculateReadability(content);

    const issues: DialogueIssue[] = [];
    const suggestions: DialogueSuggestion[] = [];

    // 检查长度
    this.checkLength(content, wordCount, issues, suggestions);

    // 检查口语化程度
    this.checkColloquialism(content, issues, suggestions);

    // 检查重复
    this.checkRepetition(content, issues);

    // 检查流畅度
    this.checkFlow(content, issues, suggestions);

    // 检查标点使用
    this.checkPunctuation(content, issues);

    return {
      dialogueId,
      characterId: characterId || '',
      characterName,
      content,
      wordCount,
      characterCount,
      estimatedDuration,
      readabilityScore,
      issues,
      suggestions,
    };
  }

  /**
   * 统计字数
   */
  private countWords(text: string): number {
    // 中文按字符计数
    const chineseChars = (text.match(/[\u4e00-\u9fa5]/g) || []).length;
    // 英文按单词计数
    const englishWords = (text.match(/[a-zA-Z]+/g) || []).length;
    
    return chineseChars + englishWords;
  }

  /**
   * 估算朗读时长（秒）
   */
  private estimateDuration(text: string): number {
    const wordCount = this.countWords(text);
    // 平均语速：中文约150字/分钟，英文约130词/分钟
    const chineseChars = (text.match(/[\u4e00-\u9fa5]/g) || []).length;
    const englishWords = (text.match(/[a-zA-Z]+/g) || []).length;
    
    const chineseDuration = (chineseChars / 150) * 60;
    const englishDuration = (englishWords / 130) * 60;
    
    return Math.round(chineseDuration + englishDuration);
  }

  /**
   * 计算可读性评分 (0-100)
   */
  private calculateReadability(text: string): number {
    let score = 100;

    // 1. 句子长度惩罚
    const sentences = text.split(/[.!?。！？]+/).filter(s => s.trim());
    const avgSentenceLength = sentences.length > 0 
      ? this.countWords(text) / sentences.length 
      : 0;
    
    if (avgSentenceLength > 20) {
      score -= (avgSentenceLength - 20) * 2;
    }

    // 2. 复杂词汇惩罚
    const complexWords = this.countComplexWords(text);
    score -= complexWords * 5;

    // 3. 重复惩罚
    const repetitionScore = this.calculateRepetitionScore(text);
    score -= repetitionScore * 10;

    // 4. 标点使用奖励
    const punctuationScore = this.calculatePunctuationScore(text);
    score += punctuationScore * 5;

    return Math.max(0, Math.min(100, Math.round(score)));
  }

  /**
   * 统计复杂词汇数量
   */
  private countComplexWords(text: string): number {
    const words = text.split(/\s+/);
    let count = 0;

    for (const word of words) {
      // 中文：4字以上的词
      if (/[\u4e00-\u9fa5]{4,}/.test(word)) {
        count++;
      }
      // 英文：3个音节以上的词（简化判断：6个字母以上）
      if (/[a-zA-Z]{6,}/.test(word)) {
        count++;
      }
    }

    return count;
  }

  /**
   * 计算重复度评分
   */
  private calculateRepetitionScore(text: string): number {
    const words = text.split(/\s+/).filter(w => w.length > 1);
    if (words.length === 0) return 0;

    const wordFreq = new Map<string, number>();
    for (const word of words) {
      const lowerWord = word.toLowerCase();
      wordFreq.set(lowerWord, (wordFreq.get(lowerWord) || 0) + 1);
    }

    // 计算重复词的比例
    let repeatedWords = 0;
    for (const [_, count] of wordFreq) {
      if (count > 1) repeatedWords += count - 1;
    }

    return repeatedWords / words.length;
  }

  /**
   * 计算标点使用评分
   */
  private calculatePunctuationScore(text: string): number {
    const sentences = text.split(/[.!?。！？]+/).filter(s => s.trim());
    if (sentences.length === 0) return 0;

    let score = 0;

    // 适当的标点使用
    const commaCount = (text.match(/[,，]/g) || []).length;
    if (commaCount >= sentences.length * 0.5 && commaCount <= sentences.length * 2) {
      score += 1;
    }

    // 避免过多省略号
    const ellipsisCount = (text.match(/[…\.]{3,}/g) || []).length;
    if (ellipsisCount <= sentences.length * 0.3) {
      score += 1;
    }

    return score;
  }

  /**
   * 检查对白长度
   */
  private checkLength(
    content: string,
    wordCount: number,
    issues: DialogueIssue[],
    suggestions: DialogueSuggestion[]
  ): void {
    if (wordCount > DIALOGUE_MAX_LENGTH) {
      issues.push({
        type: 'TOO_LONG',
        severity: 'error',
        message: `对白过长（${wordCount}字），建议控制在${DIALOGUE_MAX_LENGTH}字以内`,
        position: { start: 0, end: content.length },
      });

      suggestions.push({
        type: 'SHORTEN',
        original: content,
        suggestion: '建议将对白拆分为两段或多段，每段表达一个核心意思',
        explanation: '过长的对白会让观众疲劳，也影响表演节奏',
        confidence: 0.9,
      });
    } else if (wordCount > DIALOGUE_OPTIMAL_LENGTH) {
      issues.push({
        type: 'TOO_LONG',
        severity: 'warning',
        message: `对白较长（${wordCount}字），建议精简`,
        position: { start: 0, end: content.length },
      });
    } else if (wordCount < 3) {
      issues.push({
        type: 'TOO_SHORT',
        severity: 'info',
        message: '对白过短，确认是否完整表达了意图',
        position: { start: 0, end: content.length },
      });
    }
  }

  /**
   * 检查口语化程度
   */
  private checkColloquialism(
    content: string,
    issues: DialogueIssue[],
    suggestions: DialogueSuggestion[]
  ): void {
    const formalWordsFound: string[] = [];
    const writtenWordsFound: Array<{ written: string; spoken: string }> = [];

    // 检查过于正式的词汇
    for (const formalWord of this.formalWords) {
      if (content.toLowerCase().includes(formalWord.toLowerCase())) {
        formalWordsFound.push(formalWord);
      }
    }

    // 检查书面语
    for (const [written, spoken] of this.writtenToSpoken) {
      if (content.includes(written)) {
        writtenWordsFound.push({ written, spoken });
      }
    }

    if (formalWordsFound.length > 0) {
      issues.push({
        type: 'TOO_FORMAL',
        severity: 'warning',
        message: `使用了过于正式的词汇：${formalWordsFound.join('、')}`,
        position: { start: 0, end: content.length },
      });
    }

    if (writtenWordsFound.length > 0) {
      issues.push({
        type: 'TOO_FORMAL',
        severity: 'info',
        message: `使用了书面语表达，建议改为更口语化的说法`,
        position: { start: 0, end: content.length },
      });

      // 生成改进建议
      let suggestedText = content;
      for (const { written, spoken } of writtenWordsFound) {
        suggestedText = suggestedText.replace(written, spoken);
      }

      suggestions.push({
        type: 'MORE_NATURAL',
        original: content,
        suggestion: suggestedText,
        explanation: '使用更口语化的表达，让对白听起来更自然',
        confidence: 0.8,
      });
    }
  }

  /**
   * 检查重复
   */
  private checkRepetition(content: string, issues: DialogueIssue[]): void {
    const words = content.split(/\s+/).filter(w => w.length > 1);
    const wordFreq = new Map<string, number>();
    
    for (const word of words) {
      const lowerWord = word.toLowerCase();
      wordFreq.set(lowerWord, (wordFreq.get(lowerWord) || 0) + 1);
    }

    const repeatedWords: string[] = [];
    for (const [word, count] of wordFreq) {
      if (count > 2) {
        repeatedWords.push(word);
      }
    }

    if (repeatedWords.length > 0) {
      issues.push({
        type: 'REPETITIVE',
        severity: 'warning',
        message: `词汇重复过多：${repeatedWords.join('、')}`,
        position: { start: 0, end: content.length },
      });
    }

    // 检查填充词
    const fillersFound = this.fillerWords.filter(filler =>
      content.toLowerCase().includes(filler.toLowerCase())
    );

    if (fillersFound.length > 2) {
      issues.push({
        type: 'REPETITIVE',
        severity: 'info',
        message: `使用了较多填充词：${fillersFound.join('、')}`,
        position: { start: 0, end: content.length },
      });
    }
  }

  /**
   * 检查流畅度
   */
  private checkFlow(
    content: string,
    issues: DialogueIssue[],
    suggestions: DialogueSuggestion[]
  ): void {
    const sentences = content.split(/[.!?。！？]+/).filter(s => s.trim());
    
    if (sentences.length > 5) {
      issues.push({
        type: 'POOR_FLOW',
        severity: 'warning',
        message: '对白包含过多句子，可能影响节奏',
        position: { start: 0, end: content.length },
      });

      suggestions.push({
        type: 'IMPROVE_FLOW',
        original: content,
        suggestion: '建议将对白拆分为多个短句，或在句子间加入停顿',
        explanation: '过长的连续对白会让观众难以跟上',
        confidence: 0.75,
      });
    }

    // 检查句子长度差异
    if (sentences.length >= 2) {
      const sentenceLengths = sentences.map(s => this.countWords(s));
      const avgLength = sentenceLengths.reduce((a, b) => a + b, 0) / sentenceLengths.length;
      const variance = sentenceLengths.reduce((sum, len) => 
        sum + Math.pow(len - avgLength, 2), 0) / sentenceLengths.length;
      
      if (variance > 50) {
        issues.push({
          type: 'POOR_FLOW',
          severity: 'info',
          message: '句子长度差异较大，建议调整节奏',
          position: { start: 0, end: content.length },
        });
      }
    }
  }

  /**
   * 检查标点使用
   */
  private checkPunctuation(content: string, issues: DialogueIssue[]): void {
    // 检查连续标点
    const consecutivePunctuation = content.match(/[.!?。！？,，]{3,}/g);
    if (consecutivePunctuation) {
      issues.push({
        type: 'UNCLEAR',
        severity: 'warning',
        message: '使用了过多连续标点，建议简化',
        position: { start: 0, end: content.length },
      });
    }

    // 检查缺少标点
    const sentences = content.split(/[.!?。！？]+/).filter(s => s.trim());
    const longSentences = sentences.filter(s => this.countWords(s) > 30);
    
    if (longSentences.length > 0) {
      issues.push({
        type: 'UNCLEAR',
        severity: 'info',
        message: '存在较长句子，建议适当使用逗号分隔',
        position: { start: 0, end: content.length },
      });
    }
  }

  /**
   * 批量分析对白
   */
  analyzeDialogues(
    dialogues: Array<{
      id: string;
      content: string;
      characterName: string;
      characterId?: string;
    }>
  ): DialogueAnalysis[] {
    return dialogues.map(d =>
      this.analyzeDialogue(d.id, d.content, d.characterName, d.characterId)
    );
  }

  /**
   * 获取角色对白统计
   */
  getCharacterDialogueStats(
    characterId: string,
    characterName: string,
    dialogues: ScreenplayElement[]
  ): CharacterDialogueStats {
    const characterDialogues = dialogues.filter(
      d => d.type === ElementType.DIALOGUE
    );

    if (characterDialogues.length === 0) {
      return {
        characterId,
        characterName,
        totalDialogues: 0,
        totalWords: 0,
        averageWordsPerDialogue: 0,
        longestDialogue: 0,
        shortestDialogue: 0,
        averageDuration: 0,
        vocabulary: [],
        commonPhrases: [],
      };
    }

    const wordCounts = characterDialogues.map(d => this.countWords(d.content));
    const totalWords = wordCounts.reduce((a, b) => a + b, 0);
    const durations = characterDialogues.map(d => this.estimateDuration(d.content));

    // 提取词汇
    const allWords = characterDialogues
      .flatMap(d => d.content.split(/\s+/))
      .filter(w => w.length > 1);
    
    const wordFreq = new Map<string, number>();
    for (const word of allWords) {
      const lowerWord = word.toLowerCase();
      wordFreq.set(lowerWord, (wordFreq.get(lowerWord) || 0) + 1);
    }

    // 获取常用词
    const sortedWords = Array.from(wordFreq.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 20)
      .map(([word]) => word);

    // 提取常用短语（2-3个词的组合）
    const phrases: string[] = [];
    for (const dialogue of characterDialogues) {
      const words = dialogue.content.split(/\s+/);
      for (let i = 0; i < words.length - 1; i++) {
        phrases.push(`${words[i]} ${words[i + 1]}`);
        if (i < words.length - 2) {
          phrases.push(`${words[i]} ${words[i + 1]} ${words[i + 2]}`);
        }
      }
    }

    const phraseFreq = new Map<string, number>();
    for (const phrase of phrases) {
      phraseFreq.set(phrase, (phraseFreq.get(phrase) || 0) + 1);
    }

    const commonPhrases = Array.from(phraseFreq.entries())
      .filter(([_, count]) => count > 1)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([phrase]) => phrase);

    return {
      characterId,
      characterName,
      totalDialogues: characterDialogues.length,
      totalWords,
      averageWordsPerDialogue: totalWords / characterDialogues.length,
      longestDialogue: Math.max(...wordCounts),
      shortestDialogue: Math.min(...wordCounts),
      averageDuration: durations.reduce((a, b) => a + b, 0) / durations.length,
      vocabulary: sortedWords,
      commonPhrases,
    };
  }

  /**
   * 生成对白改进建议
   */
  generateImprovements(analysis: DialogueAnalysis): DialogueSuggestion[] {
    const suggestions: DialogueSuggestion[] = [...analysis.suggestions];

    // 根据问题类型生成建议
    for (const issue of analysis.issues) {
      switch (issue.type) {
        case 'TOO_LONG':
          if (!suggestions.some(s => s.type === 'SHORTEN')) {
            suggestions.push({
              type: 'SHORTEN',
              original: analysis.content,
              suggestion: this.generateShortenedVersion(analysis.content),
              explanation: '精简对白，保留核心信息',
              confidence: 0.7,
            });
          }
          break;

        case 'TOO_FORMAL':
          if (!suggestions.some(s => s.type === 'MORE_NATURAL')) {
            suggestions.push({
              type: 'MORE_NATURAL',
              original: analysis.content,
              suggestion: this.generateColloquialVersion(analysis.content),
              explanation: '使用更口语化的表达',
              confidence: 0.75,
            });
          }
          break;

        case 'REPETITIVE':
          suggestions.push({
            type: 'SIMPLIFY',
            original: analysis.content,
            suggestion: this.generateSimplifiedVersion(analysis.content),
            explanation: '去除重复表达，使对白更简洁',
            confidence: 0.8,
          });
          break;

        case 'POOR_FLOW':
          suggestions.push({
            type: 'IMPROVE_FLOW',
            original: analysis.content,
            suggestion: this.generateImprovedFlowVersion(analysis.content),
            explanation: '调整句子节奏，改善对白流畅度',
            confidence: 0.7,
          });
          break;
      }
    }

    // 添加情感建议（如果适用）
    if (!analysis.issues.some(i => i.severity === 'error')) {
      suggestions.push({
        type: 'ADD_EMOTION',
        original: analysis.content,
        suggestion: analysis.content + ' （考虑添加情感提示）',
        explanation: '可以在括号中添加情感或动作提示，帮助演员理解',
        confidence: 0.6,
      });
    }

    return suggestions;
  }

  /**
   * 生成精简版本
   */
  private generateShortenedVersion(content: string): string {
    // 简单的精简策略：移除冗余词汇
    let shortened = content;
    
    // 移除重复的词
    const words = content.split(/\s+/);
    const seen = new Set<string>();
    const uniqueWords = words.filter(word => {
      const lowerWord = word.toLowerCase().replace(/[^\w\u4e00-\u9fa5]/g, '');
      if (seen.has(lowerWord) && lowerWord.length > 2) {
        return false;
      }
      seen.add(lowerWord);
      return true;
    });

    return uniqueWords.join(' ');
  }

  /**
   * 生成口语化版本
   */
  private generateColloquialVersion(content: string): string {
    let colloquial = content;
    
    for (const [written, spoken] of this.writtenToSpoken) {
      colloquial = colloquial.replace(new RegExp(written, 'g'), spoken);
    }

    return colloquial;
  }

  /**
   * 生成简化版本
   */
  private generateSimplifiedVersion(content: string): string {
    // 移除填充词
    let simplified = content;
    
    for (const filler of this.fillerWords) {
      const regex = new RegExp(filler, 'gi');
      simplified = simplified.replace(regex, '');
    }

    // 清理多余空格
    return simplified.replace(/\s+/g, ' ').trim();
  }

  /**
   * 生成流畅度改进版本
   */
  private generateImprovedFlowVersion(content: string): string {
    const sentences = content.split(/([.!?。！？]+)/).filter(s => s.trim());
    
    // 在适当位置添加停顿
    const improved: string[] = [];
    for (let i = 0; i < sentences.length; i++) {
      improved.push(sentences[i]);
      if (i < sentences.length - 1 && i % 2 === 1) {
        improved.push(' ... ');
      }
    }

    return improved.join('');
  }

  /**
   * 比较两个对白版本的相似度
   */
  calculateSimilarity(dialogue1: string, dialogue2: string): number {
    const words1 = dialogue1.toLowerCase().split(/\s+/);
    const words2 = dialogue2.toLowerCase().split(/\s+/);

    const set1 = new Set(words1);
    const set2 = new Set(words2);

    const intersection = new Set([...set1].filter(x => set2.has(x)));
    const union = new Set([...set1, ...set2]);

    return intersection.size / union.size;
  }

  /**
   * 检测角色语言风格一致性
   */
  checkStyleConsistency(
    characterDialogues: ScreenplayElement[]
  ): { isConsistent: boolean; issues: string[] } {
    const issues: string[] = [];
    
    if (characterDialogues.length < 3) {
      return { isConsistent: true, issues };
    }

    // 分析平均句长
    const sentenceLengths = characterDialogues.map(d => {
      const sentences = d.content.split(/[.!?。！？]+/).filter(s => s.trim());
      return sentences.length > 0 ? this.countWords(d.content) / sentences.length : 0;
    });

    const avgLength = sentenceLengths.reduce((a, b) => a + b, 0) / sentenceLengths.length;
    const variance = sentenceLengths.reduce((sum, len) => 
      sum + Math.pow(len - avgLength, 2), 0) / sentenceLengths.length;

    if (variance > 30) {
      issues.push('句子长度变化较大，建议保持角色语言风格的一致性');
    }

    // 检查词汇使用习惯
    const allWords = characterDialogues.flatMap(d => 
      d.content.split(/\s+/).map(w => w.toLowerCase())
    );
    
    const wordFreq = new Map<string, number>();
    for (const word of allWords) {
      wordFreq.set(word, (wordFreq.get(word) || 0) + 1);
    }

    // 检查是否有明显的词汇偏好变化
    const frequentWords = Array.from(wordFreq.entries())
      .filter(([_, count]) => count > 2)
      .map(([word]) => word);

    if (frequentWords.length > 10) {
      issues.push('角色使用了非常多样化的词汇，建议检查是否符合角色设定');
    }

    return {
      isConsistent: issues.length === 0,
      issues,
    };
  }
}

// 导出单例
export const dialogueService = new DialogueService();
