/**
 * 口播稿生成服务
 * 将画面描述转换为口语化口播稿
 */

import { prisma } from '../../models/prisma';
import {
  VoiceoverScript,
  VoiceoverSegment,
  GenerateVoiceoverInput,
  UpdateVoiceoverInput,
  VoiceoverGenerationOptions,
} from './types';

// 过渡词库
const TRANSITION_PHRASES = {
  formal: ['接下来', '随后', '紧接着', '与此同时', '在此基础上'],
  casual: ['然后呢', '接下来', '这时候', '你看', '话说'],
  energetic: ['好！接下来', '看好了！', '精彩继续', '马上揭晓', '激动人心的时刻到了'],
  calm: ['慢慢地', '接下来', '轻轻地', '此时', '静静地'],
};

// 语气词库
const MODAL_PARTICLES = {
  formal: ['', '。', '，'],
  casual: ['啊', '呢', '吧', '嘛'],
  energetic: ['！', '啦', '哦', '哈'],
  calm: ['呢', '吧', '...', ''],
};

export class VoiceoverService {
  /**
   * 生成口播稿
   */
  async generateVoiceover(
    scriptId: string,
    userId: string,
    options: VoiceoverGenerationOptions
  ): Promise<VoiceoverScript> {
    // 验证脚本所有权并获取分镜
    const script = await prisma.videoScript.findFirst({
      where: { id: scriptId, userId },
      include: {
        shots: {
          orderBy: { shotNumber: 'asc' },
        },
      },
    });

    if (!script) {
      throw new Error('Script not found or unauthorized');
    }

    if (script.shots.length === 0) {
      throw new Error('No shots available to generate voiceover');
    }

    const segments: VoiceoverSegment[] = [];
    let fullContent = '';

    script.shots.forEach((shot, index) => {
      // 转换画面描述为口播稿
      const voiceoverText = this.convertToVoiceover(
        shot.description,
        options.style,
        index === 0,
        index === script.shots.length - 1
      );

      // 计算字数和预估时长
      const wordCount = this.countWords(voiceoverText);
      const estimatedDuration = Math.ceil((wordCount / options.wordsPerMinute) * 60);

      // 添加过渡词（如果需要）
      let finalText = voiceoverText;
      if (options.addTransitionPhrases && index > 0) {
        const transition = this.getRandomTransition(options.style);
        finalText = transition + '，' + voiceoverText;
      }

      // 计算停顿时间
      const pauseBefore = index === 0 ? 0 : this.calculatePause(shot.shotType);
      const pauseAfter = this.calculatePause(shot.shotType, true);

      const segment: VoiceoverSegment = {
        id: `segment-${shot.id}`,
        shotId: shot.id,
        shotNumber: shot.shotNumber,
        content: finalText,
        wordCount,
        estimatedDuration,
        pauseBefore,
        pauseAfter,
        speed: this.determineSpeed(shot.duration, estimatedDuration),
      };

      segments.push(segment);

      // 构建完整内容
      if (index > 0) {
        fullContent += '\n\n';
      }
      if (options.includePauseHints && pauseBefore > 0) {
        fullContent += `[停顿 ${pauseBefore}秒]\n`;
      }
      fullContent += finalText;
      if (options.includePauseHints && pauseAfter > 0) {
        fullContent += `\n[停顿 ${pauseAfter}秒]`;
      }
    });

    // 生成提词器格式
    const teleprompterFormat = options.formatForTeleprompter
      ? this.formatForTeleprompter(segments, options)
      : undefined;

    const totalWordCount = segments.reduce((sum, s) => sum + s.wordCount, 0);
    const totalEstimatedDuration = Math.ceil((totalWordCount / options.wordsPerMinute) * 60);

    // 保存或更新口播稿
    const existingVoiceover = await prisma.voiceoverScript.findFirst({
      where: { scriptId },
    });

    let voiceover;
    if (existingVoiceover) {
      voiceover = await prisma.voiceoverScript.update({
        where: { id: existingVoiceover.id },
        data: {
          content: fullContent,
          wordCount: totalWordCount,
          estimatedDuration: totalEstimatedDuration,
          wordsPerMinute: options.wordsPerMinute,
          segments: JSON.stringify(segments),
          teleprompterFormat,
        },
      });
    } else {
      voiceover = await prisma.voiceoverScript.create({
        data: {
          scriptId,
          content: fullContent,
          wordCount: totalWordCount,
          estimatedDuration: totalEstimatedDuration,
          wordsPerMinute: options.wordsPerMinute,
          segments: JSON.stringify(segments),
          teleprompterFormat,
        },
      });
    }

    return {
      id: voiceover.id,
      scriptId: voiceover.scriptId,
      content: voiceover.content,
      wordCount: voiceover.wordCount,
      estimatedDuration: voiceover.estimatedDuration,
      wordsPerMinute: voiceover.wordsPerMinute,
      segments,
      teleprompterFormat: voiceover.teleprompterFormat || undefined,
      createdAt: voiceover.createdAt,
      updatedAt: voiceover.updatedAt,
    };
  }

  /**
   * 获取口播稿
   */
  async getVoiceover(scriptId: string, userId: string): Promise<VoiceoverScript | null> {
    const script = await prisma.videoScript.findFirst({
      where: { id: scriptId, userId },
      include: { voiceoverScripts: true },
    });

    if (!script || script.voiceoverScripts.length === 0) {
      return null;
    }

    const voiceover = script.voiceoverScripts[0];
    return {
      id: voiceover.id,
      scriptId: voiceover.scriptId,
      content: voiceover.content,
      wordCount: voiceover.wordCount,
      estimatedDuration: voiceover.estimatedDuration,
      wordsPerMinute: voiceover.wordsPerMinute,
      segments: JSON.parse(voiceover.segments),
      teleprompterFormat: voiceover.teleprompterFormat || undefined,
      createdAt: voiceover.createdAt,
      updatedAt: voiceover.updatedAt,
    };
  }

  /**
   * 更新口播稿
   */
  async updateVoiceover(
    scriptId: string,
    userId: string,
    input: UpdateVoiceoverInput
  ): Promise<VoiceoverScript> {
    const script = await prisma.videoScript.findFirst({
      where: { id: scriptId, userId },
      include: { voiceoverScripts: true },
    });

    if (!script) {
      throw new Error('Script not found or unauthorized');
    }

    const existingVoiceover = script.voiceoverScripts[0];
    if (!existingVoiceover) {
      throw new Error('Voiceover not found');
    }

    let wordCount = existingVoiceover.wordCount;
    let estimatedDuration = existingVoiceover.estimatedDuration;

    if (input.content) {
      wordCount = this.countWords(input.content);
      estimatedDuration = Math.ceil((wordCount / existingVoiceover.wordsPerMinute) * 60);
    }

    const voiceover = await prisma.voiceoverScript.update({
      where: { id: existingVoiceover.id },
      data: {
        content: input.content,
        wordsPerMinute: input.wordsPerMinute,
        wordCount,
        estimatedDuration,
        segments: input.segments ? JSON.stringify(input.segments) : undefined,
      },
    });

    return {
      id: voiceover.id,
      scriptId: voiceover.scriptId,
      content: voiceover.content,
      wordCount: voiceover.wordCount,
      estimatedDuration: voiceover.estimatedDuration,
      wordsPerMinute: voiceover.wordsPerMinute,
      segments: JSON.parse(voiceover.segments),
      teleprompterFormat: voiceover.teleprompterFormat || undefined,
      createdAt: voiceover.createdAt,
      updatedAt: voiceover.updatedAt,
    };
  }

  /**
   * 删除口播稿
   */
  async deleteVoiceover(scriptId: string, userId: string): Promise<void> {
    const script = await prisma.videoScript.findFirst({
      where: { id: scriptId, userId },
      include: { voiceoverScripts: true },
    });

    if (!script) {
      throw new Error('Script not found or unauthorized');
    }

    if (script.voiceoverScripts.length > 0) {
      await prisma.voiceoverScript.delete({
        where: { id: script.voiceoverScripts[0].id },
      });
    }
  }

  /**
   * 预览口播稿（不保存）
   */
  async previewVoiceover(
    scriptId: string,
    userId: string,
    options: VoiceoverGenerationOptions
  ): Promise<{ segments: VoiceoverSegment[]; totalWordCount: number; totalDuration: number }> {
    const script = await prisma.videoScript.findFirst({
      where: { id: scriptId, userId },
      include: {
        shots: {
          orderBy: { shotNumber: 'asc' },
        },
      },
    });

    if (!script) {
      throw new Error('Script not found or unauthorized');
    }

    const segments: VoiceoverSegment[] = [];

    script.shots.forEach((shot, index) => {
      const voiceoverText = this.convertToVoiceover(
        shot.description,
        options.style,
        index === 0,
        index === script.shots.length - 1
      );

      const wordCount = this.countWords(voiceoverText);
      const estimatedDuration = Math.ceil((wordCount / options.wordsPerMinute) * 60);

      let finalText = voiceoverText;
      if (options.addTransitionPhrases && index > 0) {
        const transition = this.getRandomTransition(options.style);
        finalText = transition + '，' + voiceoverText;
      }

      const segment: VoiceoverSegment = {
        id: `preview-${shot.id}`,
        shotId: shot.id,
        shotNumber: shot.shotNumber,
        content: finalText,
        wordCount,
        estimatedDuration,
        pauseBefore: index === 0 ? 0 : this.calculatePause(shot.shotType),
        pauseAfter: this.calculatePause(shot.shotType, true),
        speed: this.determineSpeed(shot.duration, estimatedDuration),
      };

      segments.push(segment);
    });

    const totalWordCount = segments.reduce((sum, s) => sum + s.wordCount, 0);
    const totalDuration = Math.ceil((totalWordCount / options.wordsPerMinute) * 60);

    return {
      segments,
      totalWordCount,
      totalDuration,
    };
  }

  /**
   * 转换画面描述为口播稿
   */
  private convertToVoiceover(
    description: string,
    style: VoiceoverGenerationOptions['style'],
    isFirst: boolean,
    isLast: boolean
  ): string {
    let text = description.trim();

    // 移除专业术语，转换为口语
    text = this.simplifyTechnicalTerms(text);

    // 根据风格调整语气
    text = this.applyStyle(text, style);

    // 添加开场和结尾
    if (isFirst) {
      text = this.addOpening(text, style);
    }
    if (isLast) {
      text = this.addClosing(text, style);
    }

    return text;
  }

  /**
   * 简化专业术语
   */
  private simplifyTechnicalTerms(text: string): string {
    const replacements: Record<string, string> = {
      '特写': '特写镜头',
      '全景': '全景画面',
      '中景': '中景画面',
      '镜头': '画面',
      '拍摄': '展示',
      '画面切换': '转到',
      '转场': '接下来',
      '淡入': '慢慢出现',
      '淡出': '渐渐消失',
      '叠化': '画面转换',
    };

    let result = text;
    Object.entries(replacements).forEach(([key, value]) => {
      result = result.replace(new RegExp(key, 'g'), value);
    });

    return result;
  }

  /**
   * 应用风格
   */
  private applyStyle(text: string, style: VoiceoverGenerationOptions['style']): string {
    switch (style) {
      case 'formal':
        return this.makeFormal(text);
      case 'casual':
        return this.makeCasual(text);
      case 'energetic':
        return this.makeEnergetic(text);
      case 'calm':
        return this.makeCalm(text);
      default:
        return text;
    }
  }

  /**
   * 正式风格
   */
  private makeFormal(text: string): string {
    // 使用更正式的表达
    return text
      .replace(/我们/g, '本视频')
      .replace(/你/g, '观众')
      .replace(/看一下/g, '展示')
      .replace(/瞧瞧/g, '观察');
  }

  /**
   * 随意风格
   */
  private makeCasual(text: string): string {
    // 添加口语化表达
    const particles = MODAL_PARTICLES.casual;
    return text
      .replace(/。/g, particles[Math.floor(Math.random() * particles.length)] + '。')
      .replace(/大家/g, '小伙伴们');
  }

  /**
   * 活力风格
   */
  private makeEnergetic(text: string): string {
    // 使用更积极的词汇
    return text
      .replace(/好/g, '棒')
      .replace(/不错/g, '超赞')
      .replace(/可以/g, '完美')
      .replace(/。/g, '！');
  }

  /**
   * 平静风格
   */
  private makeCalm(text: string): string {
    // 使用更柔和的词汇
    return text
      .replace(/突然/g, '缓缓')
      .replace(/快速/g, '慢慢')
      .replace(/！/g, '。')
      .replace(/非常/g, '很');
  }

  /**
   * 添加开场白
   */
  private addOpening(text: string, style: VoiceoverGenerationOptions['style']): string {
    const openings: Record<string, string[]> = {
      formal: ['大家好，欢迎观看本期内容。', '各位观众好，今天我们将介绍'],
      casual: ['嗨，大家好！', '哈喽，小伙伴们！'],
      energetic: ['Hello！大家好！', '嘿！欢迎回来！'],
      calm: ['大家好，', '欢迎，'],
    };

    const opening = openings[style][Math.floor(Math.random() * openings[style].length)];
    return opening + text;
  }

  /**
   * 添加结束语
   */
  private addClosing(text: string, style: VoiceoverGenerationOptions['style']): string {
    const closings: Record<string, string[]> = {
      formal: ['感谢观看，我们下期再见。', '以上就是本期内容，谢谢各位。'],
      casual: ['今天就到这里啦，拜拜！', '下次见，记得点赞关注哦！'],
      energetic: ['今天就到这里！我们下次见！', '感谢观看！下次更精彩！'],
      calm: ['感谢观看，再见。', '今天就到这里，祝大家愉快。'],
    };

    const closing = closings[style][Math.floor(Math.random() * closings[style].length)];
    return text + closing;
  }

  /**
   * 获取随机过渡词
   */
  private getRandomTransition(style: VoiceoverGenerationOptions['style']): string {
    const transitions = TRANSITION_PHRASES[style];
    return transitions[Math.floor(Math.random() * transitions.length)];
  }

  /**
   * 计算停顿时间
   */
  private calculatePause(shotType: string, isAfter: boolean = false): number {
    // 根据镜头类型决定停顿时间
    const basePause: Record<string, number> = {
      EXTREME_CLOSE_UP: 0.5,
      CLOSE_UP: 0.3,
      MEDIUM_CLOSE_UP: 0.3,
      MEDIUM: 0.5,
      MEDIUM_LONG: 0.5,
      LONG: 1,
      EXTREME_LONG: 1.5,
      OVER_SHOULDER: 0.5,
      POINT_OF_VIEW: 0.5,
      AERIAL: 1,
      INSERT: 0.3,
    };

    const pause = basePause[shotType] || 0.5;
    return isAfter ? pause : pause * 0.5;
  }

  /**
   * 确定语速
   */
  private determineSpeed(shotDuration: number, voiceoverDuration: number): 'slow' | 'normal' | 'fast' {
    const ratio = voiceoverDuration / shotDuration;
    if (ratio > 0.8) return 'fast';
    if (ratio < 0.4) return 'slow';
    return 'normal';
  }

  /**
   * 统计字数
   */
  private countWords(text: string): number {
    // 中文字符计数
    const chineseChars = (text.match(/[\u4e00-\u9fa5]/g) || []).length;
    // 英文单词计数
    const englishWords = (text.match(/[a-zA-Z]+/g) || []).length;
    return chineseChars + englishWords;
  }

  /**
   * 格式化为提词器格式
   */
  private formatForTeleprompter(
    segments: VoiceoverSegment[],
    options: VoiceoverGenerationOptions
  ): string {
    const lines: string[] = [];

    lines.push('<!DOCTYPE html>');
    lines.push('<html>');
    lines.push('<head>');
    lines.push('<meta charset="UTF-8">');
    lines.push('<title>提词器</title>');
    lines.push('<style>');
    lines.push('body { font-size: 24px; line-height: 2; padding: 40px; background: #000; color: #fff; }');
    lines.push('.segment { margin-bottom: 30px; }');
    lines.push('.shot-number { color: #888; font-size: 18px; }');
    lines.push('.pause { color: #f90; font-size: 16px; }');
    lines.push('</style>');
    lines.push('</head>');
    lines.push('<body>');

    segments.forEach(segment => {
      lines.push('<div class="segment">');
      lines.push(`<div class="shot-number">分镜 ${segment.shotNumber}</div>`);
      if (segment.pauseBefore > 0) {
        lines.push(`<div class="pause">[停顿 ${segment.pauseBefore}秒]</div>`);
      }
      lines.push(`<div>${segment.content}</div>`);
      if (segment.pauseAfter > 0) {
        lines.push(`<div class="pause">[停顿 ${segment.pauseAfter}秒]</div>`);
      }
      lines.push('</div>');
    });

    lines.push('</body>');
    lines.push('</html>');

    return lines.join('\n');
  }

  /**
   * 导出为不同格式
   */
  async exportVoiceover(
    scriptId: string,
    userId: string,
    format: 'txt' | 'docx' | 'pdf' | 'srt'
  ): Promise<{ content: string; filename: string; mimeType: string }> {
    const voiceover = await this.getVoiceover(scriptId, userId);
    if (!voiceover) {
      throw new Error('Voiceover not found');
    }

    const script = await prisma.videoScript.findFirst({
      where: { id: scriptId, userId },
    });

    const filename = `${script?.title || 'voiceover'}.${format}`;

    switch (format) {
      case 'txt':
        return {
          content: voiceover.content,
          filename,
          mimeType: 'text/plain',
        };

      case 'srt':
        return {
          content: this.generateSRT(voiceover.segments),
          filename,
          mimeType: 'text/srt',
        };

      case 'docx':
      case 'pdf':
        // 这些格式需要额外的库支持，这里返回HTML作为中间格式
        return {
          content: voiceover.teleprompterFormat || voiceover.content,
          filename: `${script?.title || 'voiceover'}.html`,
          mimeType: 'text/html',
        };

      default:
        throw new Error('Unsupported format');
    }
  }

  /**
   * 生成SRT字幕格式
   */
  private generateSRT(segments: VoiceoverSegment[]): string {
    const lines: string[] = [];
    let currentTime = 0;

    segments.forEach((segment, index) => {
      const startTime = currentTime + segment.pauseBefore;
      const endTime = startTime + segment.estimatedDuration;

      lines.push(String(index + 1));
      lines.push(`${this.formatSRTTime(startTime)} --> ${this.formatSRTTime(endTime)}`);
      lines.push(segment.content);
      lines.push('');

      currentTime = endTime + segment.pauseAfter;
    });

    return lines.join('\n');
  }

  /**
   * 格式化SRT时间
   */
  private formatSRTTime(seconds: number): string {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 1000);

    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')},${String(ms).padStart(3, '0')}`;
  }
}

export const voiceoverService = new VoiceoverService();
