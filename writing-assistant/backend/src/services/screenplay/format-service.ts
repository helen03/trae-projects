/**
 * 剧本格式校正服务
 * Screenplay Format Correction Service
 * 
 * 提供剧本格式自动识别、校正和验证功能
 * 支持中英文标准剧本格式
 */

import {
  ElementType,
  ScreenplayElement,
  ScreenplayFormat,
  FormatValidationResult,
  FormatError,
  FormatWarning,
  FormatCorrection,
  SceneLocation,
  SceneTime,
  SCENE_HEADING_PATTERN,
  TRANSITION_PATTERN,
  CHARACTER_PATTERN,
  PARENTHETICAL_PATTERN,
  DEFAULT_SCREENPLAY_FORMAT,
} from './types';

export class ScreenplayFormatService {
  private format: ScreenplayFormat;

  constructor(format: ScreenplayFormat = DEFAULT_SCREENPLAY_FORMAT) {
    this.format = format;
  }

  /**
   * 解析剧本文本，识别各个元素类型
   * Parse screenplay text and identify element types
   */
  parseScreenplay(content: string): ScreenplayElement[] {
    const lines = content.split('\n');
    const elements: ScreenplayElement[] = [];
    let position = 0;
    let lastElementType: ElementType | null = null;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      
      // 跳过空行，但保留位置信息
      if (!line) {
        position++;
        continue;
      }

      const element = this.identifyElement(line, lastElementType, i);
      element.position = position++;
      
      elements.push(element);
      lastElementType = element.type;
    }

    return this.postProcessElements(elements);
  }

  /**
   * 识别单行文本的元素类型
   * Identify element type for a single line
   */
  private identifyElement(
    line: string,
    lastElementType: ElementType | null,
    lineNumber: number
  ): ScreenplayElement {
    const now = new Date();
    const baseElement: Partial<ScreenplayElement> = {
      id: this.generateId(),
      content: line,
      createdAt: now,
      updatedAt: now,
    };

    // 1. 检查场景标题 (Scene Heading)
    if (this.isSceneHeading(line)) {
      return {
        ...baseElement,
        type: ElementType.SCENE_HEADING,
        content: this.normalizeSceneHeading(line),
      } as ScreenplayElement;
    }

    // 2. 检查转场 (Transition)
    if (this.isTransition(line)) {
      return {
        ...baseElement,
        type: ElementType.TRANSITION,
        content: this.normalizeTransition(line),
      } as ScreenplayElement;
    }

    // 3. 检查角色名 (Character)
    if (this.isCharacter(line, lastElementType)) {
      return {
        ...baseElement,
        type: ElementType.CHARACTER,
        content: this.normalizeCharacter(line),
      } as ScreenplayElement;
    }

    // 4. 检查括号说明 (Parenthetical)
    if (this.isParenthetical(line)) {
      return {
        ...baseElement,
        type: ElementType.PARENTHETICAL,
        content: line,
      } as ScreenplayElement;
    }

    // 5. 检查对白 (Dialogue) - 通常跟在角色名或括号说明后面
    if (this.isDialogue(line, lastElementType)) {
      return {
        ...baseElement,
        type: ElementType.DIALOGUE,
        content: line,
      } as ScreenplayElement;
    }

    // 6. 检查镜头说明 (Shot)
    if (this.isShot(line)) {
      return {
        ...baseElement,
        type: ElementType.SHOT,
        content: line,
      } as ScreenplayElement;
    }

    // 7. 默认为动作描述 (Action)
    return {
      ...baseElement,
      type: ElementType.ACTION,
      content: line,
    } as ScreenplayElement;
  }

  /**
   * 检查是否为场景标题
   */
  private isSceneHeading(line: string): boolean {
    // 标准场景标题格式: INT. LOCATION - TIME
    if (SCENE_HEADING_PATTERN.test(line)) {
      return true;
    }

    // 中文场景标题格式: 内景/外景. 地点 - 时间
    const chinesePattern = /^(内景|外景|内外景|外内景)[\.\s]+(.+?)(?:\s*[-－]\s*(日|夜|黎明|黄昏|稍后|连续|片刻后|次日))?$/;
    if (chinesePattern.test(line)) {
      return true;
    }

    return false;
  }

  /**
   * 检查是否为转场
   */
  private isTransition(line: string): boolean {
    if (TRANSITION_PATTERN.test(line)) {
      return true;
    }

    // 中文转场
    const chineseTransitions = [
      '切换至', '淡入', '淡出', '叠化', '闪切', '匹配剪辑',
      '跳切', '划变', '切至', '渐隐', '渐显'
    ];
    
    const upperLine = line.toUpperCase();
    return chineseTransitions.some(t => upperLine.includes(t));
  }

  /**
   * 检查是否为角色名
   */
  private isCharacter(line: string, lastElementType: ElementType | null): boolean {
    // 角色名通常全大写，可能包含括号说明如 "JOHN (O.S.)"
    if (CHARACTER_PATTERN.test(line)) {
      // 检查上下文 - 角色名通常出现在动作描述后或对白后
      if (
        lastElementType === ElementType.ACTION ||
        lastElementType === ElementType.SCENE_HEADING ||
        lastElementType === ElementType.DIALOGUE ||
        lastElementType === ElementType.TRANSITION ||
        lastElementType === null
      ) {
        return true;
      }
    }

    // 中文角色名检测 - 通常是2-6个字符，不含标点
    const chinesePattern = /^[\u4e00-\u9fa5]{2,6}(?:\s*[（(][^）)]+[）)])?$/;
    if (chinesePattern.test(line)) {
      if (
        lastElementType === ElementType.ACTION ||
        lastElementType === ElementType.SCENE_HEADING ||
        lastElementType === ElementType.DIALOGUE
      ) {
        return true;
      }
    }

    return false;
  }

  /**
   * 检查是否为括号说明
   */
  private isParenthetical(line: string): boolean {
    return PARENTHETICAL_PATTERN.test(line);
  }

  /**
   * 检查是否为对白
   */
  private isDialogue(line: string, lastElementType: ElementType | null): boolean {
    // 对白通常跟在角色名或括号说明后面
    if (
      lastElementType === ElementType.CHARACTER ||
      lastElementType === ElementType.PARENTHETICAL ||
      lastElementType === ElementType.DIALOGUE
    ) {
      // 对白不应该匹配其他特定模式
      if (
        !this.isSceneHeading(line) &&
        !this.isTransition(line) &&
        !this.isCharacter(line, lastElementType) &&
        !this.isShot(line)
      ) {
        return true;
      }
    }
    return false;
  }

  /**
   * 检查是否为镜头说明
   */
  private isShot(line: string): boolean {
    const shotPatterns = [
      /^特写[:：]?/i,
      /^广角[:：]?/i,
      /^中景[:：]?/i,
      /^近景[:：]?/i,
      /^远景[:：]?/i,
      /^俯拍[:：]?/i,
      /^仰拍[:：]?/i,
      /^推镜头[:：]?/i,
      /^拉镜头[:：]?/i,
      /^摇镜头[:：]?/i,
      /^跟镜头[:：]?/i,
      /^CLOSE UP[:：]?/i,
      /^WIDE SHOT[:：]?/i,
      /^MEDIUM SHOT[:：]?/i,
      /^LONG SHOT[:：]?/i,
      /^PAN[:：]?/i,
      /^TILT[:：]?/i,
      /^ZOOM[:：]?/i,
      /^TRACK[:：]?/i,
    ];

    return shotPatterns.some(pattern => pattern.test(line));
  }

  /**
   * 后处理元素，合并连续的对白等
   */
  private postProcessElements(elements: ScreenplayElement[]): ScreenplayElement[] {
    const processed: ScreenplayElement[] = [];
    
    for (let i = 0; i < elements.length; i++) {
      const current = elements[i];
      const next = elements[i + 1];

      // 合并连续的动作描述
      if (
        current.type === ElementType.ACTION &&
        next?.type === ElementType.ACTION
      ) {
        current.content += '\n' + next.content;
        continue;
      }

      // 合并连续的对白（同一段对白分行）
      if (
        current.type === ElementType.DIALOGUE &&
        next?.type === ElementType.DIALOGUE &&
        !this.isCharacter(next.content, ElementType.DIALOGUE)
      ) {
        current.content += '\n' + next.content;
        continue;
      }

      processed.push(current);
    }

    // 重新计算位置
    processed.forEach((el, index) => {
      el.position = index;
    });

    return processed;
  }

  /**
   * 标准化场景标题格式
   */
  private normalizeSceneHeading(line: string): string {
    // 将中文场景标题转换为标准格式
    const chineseToEnglish: Record<string, string> = {
      '内景': 'INT.',
      '外景': 'EXT.',
      '内外景': 'INT./EXT.',
      '外内景': 'EXT./INT.',
      '日': 'DAY',
      '夜': 'NIGHT',
      '黎明': 'DAWN',
      '黄昏': 'DUSK',
      '稍后': 'LATER',
      '连续': 'CONTINUOUS',
      '片刻后': 'MOMENTS LATER',
      '次日': 'THE NEXT DAY',
    };

    let normalized = line;
    
    Object.entries(chineseToEnglish).forEach(([cn, en]) => {
      normalized = normalized.replace(new RegExp(cn, 'g'), en);
    });

    // 确保格式统一
    normalized = normalized.replace(/\s+/g, ' ').trim();
    
    // 确保有分隔符
    if (!normalized.includes(' - ')) {
      const match = normalized.match(/^(INT\.|EXT\.|INT\.\/EXT\.|EXT\.\/INT\.)\s+(.+)$/);
      if (match && !match[2].includes('DAY') && !match[2].includes('NIGHT')) {
        normalized += ' - DAY';
      }
    }

    return normalized;
  }

  /**
   * 标准化转场格式
   */
  private normalizeTransition(line: string): string {
    const upperLine = line.toUpperCase().trim();
    
    // 确保以冒号结尾
    if (!upperLine.endsWith(':')) {
      return upperLine + ':';
    }
    
    return upperLine;
  }

  /**
   * 标准化角色名格式
   */
  private normalizeCharacter(line: string): string {
    // 移除多余空格，标准化括号
    return line
      .replace(/\s+/g, ' ')
      .replace(/[（(]/g, '(')
      .replace(/[）)]/g, ')')
      .trim();
  }

  /**
   * 验证剧本格式
   */
  validateFormat(elements: ScreenplayElement[]): FormatValidationResult {
    const errors: FormatError[] = [];
    const warnings: FormatWarning[] = [];
    const corrections: FormatCorrection[] = [];

    let lastElementType: ElementType | null = null;
    let currentSceneNumber = 0;

    for (let i = 0; i < elements.length; i++) {
      const element = elements[i];
      const nextElement = elements[i + 1];

      // 验证场景标题
      if (element.type === ElementType.SCENE_HEADING) {
        currentSceneNumber++;
        
        const sceneValidation = this.validateSceneHeading(element);
        errors.push(...sceneValidation.errors);
        warnings.push(...sceneValidation.warnings);
        corrections.push(...sceneValidation.corrections);
      }

      // 验证角色名
      if (element.type === ElementType.CHARACTER) {
        const charValidation = this.validateCharacter(element, nextElement);
        errors.push(...charValidation.errors);
        warnings.push(...charValidation.warnings);
        corrections.push(...charValidation.corrections);
      }

      // 验证对白
      if (element.type === ElementType.DIALOGUE) {
        const dialogueValidation = this.validateDialogue(element);
        warnings.push(...dialogueValidation.warnings);
        corrections.push(...dialogueValidation.corrections);
      }

      // 验证动作描述
      if (element.type === ElementType.ACTION) {
        const actionValidation = this.validateAction(element);
        warnings.push(...actionValidation.warnings);
      }

      // 检查元素顺序
      const sequenceValidation = this.validateSequence(
        lastElementType,
        element.type,
        i
      );
      warnings.push(...sequenceValidation);

      lastElementType = element.type;
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      corrections,
    };
  }

  /**
   * 验证场景标题
   */
  private validateSceneHeading(element: ScreenplayElement): {
    errors: FormatError[];
    warnings: FormatWarning[];
    corrections: FormatCorrection[];
  } {
    const errors: FormatError[] = [];
    const warnings: FormatWarning[] = [];
    const corrections: FormatCorrection[] = [];

    const content = element.content;

    // 检查场景标题格式
    if (!SCENE_HEADING_PATTERN.test(content)) {
      errors.push({
        elementId: element.id,
        type: 'SCENE_HEADING',
        message: '场景标题格式不正确',
        lineNumber: element.position,
        suggestion: '使用格式: INT./EXT. 地点 - 时间',
      });
    }

    // 检查是否缺少时间标记
    if (!content.includes('DAY') && 
        !content.includes('NIGHT') && 
        !content.includes('DAWN') &&
        !content.includes('DUSK')) {
      warnings.push({
        elementId: element.id,
        type: 'MISSING_TIME',
        message: '场景标题缺少时间标记（DAY/NIGHT等）',
        lineNumber: element.position,
      });
    }

    return { errors, warnings, corrections };
  }

  /**
   * 验证角色名
   */
  private validateCharacter(
    element: ScreenplayElement,
    nextElement?: ScreenplayElement
  ): {
    errors: FormatError[];
    warnings: FormatWarning[];
    corrections: FormatCorrection[];
  } {
    const errors: FormatError[] = [];
    const warnings: FormatWarning[] = [];
    const corrections: FormatCorrection[] = [];

    const content = element.content;

    // 检查角色名后是否有对白或括号说明
    if (
      nextElement &&
      nextElement.type !== ElementType.DIALOGUE &&
      nextElement.type !== ElementType.PARENTHETICAL
    ) {
      warnings.push({
        elementId: element.id,
        type: 'ORPHAN_CHARACTER',
        message: '角色名后缺少对白',
        lineNumber: element.position,
      });
    }

    // 检查角色名长度
    const nameWithoutParenthetical = content.replace(/\s*\([^)]+\)/, '');
    if (nameWithoutParenthetical.length > 30) {
      warnings.push({
        elementId: element.id,
        type: 'LONG_CHARACTER_NAME',
        message: '角色名过长，建议简化',
        lineNumber: element.position,
      });
    }

    return { errors, warnings, corrections };
  }

  /**
   * 验证对白
   */
  private validateDialogue(element: ScreenplayElement): {
    warnings: FormatWarning[];
    corrections: FormatCorrection[];
  } {
    const warnings: FormatWarning[] = [];
    const corrections: FormatCorrection[] = [];

    const content = element.content;
    const charCount = content.length;

    // 检查对白长度
    if (charCount > 300) {
      warnings.push({
        elementId: element.id,
        type: 'LONG_DIALOGUE',
        message: `对白过长（${charCount}字符），建议拆分为多段`,
        lineNumber: element.position,
      });

      corrections.push({
        element,
        suggestedType: ElementType.DIALOGUE,
        confidence: 0.8,
        reason: '对白过长，建议拆分',
        autoCorrectable: false,
      });
    }

    // 检查是否包含过多叙述
    const sentenceCount = content.split(/[.!?。！？]+/).filter(s => s.trim()).length;
    if (sentenceCount > 5) {
      warnings.push({
        elementId: element.id,
        type: 'DESCRIPTIVE_DIALOGUE',
        message: '对白包含过多句子，可能过于叙述性',
        lineNumber: element.position,
      });
    }

    return { warnings, corrections };
  }

  /**
   * 验证动作描述
   */
  private validateAction(element: ScreenplayElement): {
    warnings: FormatWarning[];
  } {
    const warnings: FormatWarning[] = [];
    const content = element.content;

    // 检查动作描述长度
    const lines = content.split('\n');
    if (lines.length > 10) {
      warnings.push({
        elementId: element.id,
        type: 'LONG_ACTION',
        message: '动作描述过长，建议分段或使用镜头说明',
        lineNumber: element.position,
      });
    }

    // 检查是否包含对白（可能是格式错误）
    if (content.includes('"') || content.includes('"') || content.includes('"')) {
      warnings.push({
        elementId: element.id,
        type: 'QUOTES_IN_ACTION',
        message: '动作描述中包含引号，检查是否应为对白',
        lineNumber: element.position,
      });
    }

    return { warnings };
  }

  /**
   * 验证元素顺序
   */
  private validateSequence(
    lastType: ElementType | null,
    currentType: ElementType,
    lineNumber: number
  ): FormatWarning[] {
    const warnings: FormatWarning[] = [];

    // 检查不合理的顺序
    if (
      currentType === ElementType.DIALOGUE &&
      lastType !== ElementType.CHARACTER &&
      lastType !== ElementType.PARENTHETICAL &&
      lastType !== ElementType.DIALOGUE
    ) {
      warnings.push({
        elementId: '',
        type: 'SEQUENCE_ERROR',
        message: '对白应该紧跟在角色名或括号说明后',
        lineNumber,
      });
    }

    if (
      currentType === ElementType.PARENTHETICAL &&
      lastType !== ElementType.CHARACTER
    ) {
      warnings.push({
        elementId: '',
        type: 'SEQUENCE_ERROR',
        message: '括号说明应该紧跟在角色名后',
        lineNumber,
      });
    }

    return warnings;
  }

  /**
   * 自动校正剧本格式
   */
  autoCorrect(elements: ScreenplayElement[]): ScreenplayElement[] {
    const corrected: ScreenplayElement[] = [];

    for (const element of elements) {
      const correctedElement = { ...element };

      switch (element.type) {
        case ElementType.SCENE_HEADING:
          correctedElement.content = this.normalizeSceneHeading(element.content);
          break;

        case ElementType.TRANSITION:
          correctedElement.content = this.normalizeTransition(element.content);
          break;

        case ElementType.CHARACTER:
          correctedElement.content = this.normalizeCharacter(element.content);
          break;

        case ElementType.DIALOGUE:
          correctedElement.content = this.normalizeDialogue(element.content);
          break;

        case ElementType.ACTION:
          correctedElement.content = this.normalizeAction(element.content);
          break;
      }

      corrected.push(correctedElement);
    }

    return corrected;
  }

  /**
   * 标准化对白
   */
  private normalizeDialogue(content: string): string {
    return content
      .replace(/\s+/g, ' ')
      .replace(/["""]/g, '') // 移除引号
      .trim();
  }

  /**
   * 标准化动作描述
   */
  private normalizeAction(content: string): string {
    return content
      .replace(/\s+/g, ' ')
      .trim();
  }

  /**
   * 生成唯一ID
   */
  private generateId(): string {
    return `elem_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * 将元素转换为标准剧本格式文本
   */
  toStandardFormat(elements: ScreenplayElement[]): string {
    const lines: string[] = [];

    for (const element of elements) {
      const formatted = this.formatElement(element);
      lines.push(formatted);
    }

    return lines.join('\n');
  }

  /**
   * 格式化单个元素
   */
  private formatElement(element: ScreenplayElement): string {
    const { type, content } = element;

    switch (type) {
      case ElementType.SCENE_HEADING:
        // 场景标题全大写
        return content.toUpperCase();

      case ElementType.ACTION:
        // 动作描述保持原样
        return content;

      case ElementType.CHARACTER:
        // 角色名居中（这里用缩进模拟）
        return ' '.repeat(20) + content.toUpperCase();

      case ElementType.PARENTHETICAL:
        // 括号说明缩进
        return ' '.repeat(15) + content;

      case ElementType.DIALOGUE:
        // 对白缩进
        return ' '.repeat(10) + content;

      case ElementType.TRANSITION:
        // 转场右对齐
        return ' '.repeat(50) + content.toUpperCase();

      case ElementType.SHOT:
        // 镜头说明全大写
        return content.toUpperCase();

      default:
        return content;
    }
  }

  /**
   * 解析场景标题
   */
  parseSceneHeading(content: string): {
    location: SceneLocation;
    setting: string;
    time: SceneTime;
  } | null {
    const match = content.match(SCENE_HEADING_PATTERN);
    
    if (!match) {
      // 尝试匹配中文
      const chineseMatch = content.match(/^(内景|外景|内外景|外内景)[\.\s]+(.+?)(?:\s*[-－]\s*(日|夜|黎明|黄昏|稍后|连续|片刻后|次日))?$/);
      if (chineseMatch) {
        const locationMap: Record<string, SceneLocation> = {
          '内景': SceneLocation.INT,
          '外景': SceneLocation.EXT,
          '内外景': SceneLocation.INT_EXT,
          '外内景': SceneLocation.EXT_INT,
        };
        
        const timeMap: Record<string, SceneTime> = {
          '日': SceneTime.DAY,
          '夜': SceneTime.NIGHT,
          '黎明': SceneTime.DAWN,
          '黄昏': SceneTime.DUSK,
          '稍后': SceneTime.LATER,
          '连续': SceneTime.CONTINUOUS,
          '片刻后': SceneTime.MOMENTS_LATER,
          '次日': SceneTime.THE_NEXT_DAY,
        };

        return {
          location: locationMap[chineseMatch[1]],
          setting: chineseMatch[2].trim(),
          time: timeMap[chineseMatch[3]] || SceneTime.DAY,
        };
      }
      return null;
    }

    const locationMap: Record<string, SceneLocation> = {
      'INT': SceneLocation.INT,
      'EXT': SceneLocation.EXT,
      'INT./EXT.': SceneLocation.INT_EXT,
      'EXT./INT.': SceneLocation.EXT_INT,
    };

    return {
      location: locationMap[match[1].toUpperCase()],
      setting: match[2].trim(),
      time: (match[3] as SceneTime) || SceneTime.DAY,
    };
  }

  /**
   * 设置格式
   */
  setFormat(format: ScreenplayFormat): void {
    this.format = format;
  }

  /**
   * 获取当前格式
   */
  getFormat(): ScreenplayFormat {
    return this.format;
  }
}

// 导出单例
export const screenplayFormatService = new ScreenplayFormatService();
