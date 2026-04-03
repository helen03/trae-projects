/**
 * 一键排版美化服务
 * 自动优化文章间距、字体、颜色等样式
 */

import { JSDOM } from 'jsdom';
import {
  AutoFormatOptions,
  AutoFormatResult,
  TemplateStyleConfig,
  FormatPreset,
} from './types';

// 默认排版配置
const defaultFormatOptions: AutoFormatOptions = {
  optimizeParagraphs: true,
  optimizeHeadings: true,
  optimizeImages: true,
  optimizeSpacing: true,
  optimizeFonts: true,
  optimizeColors: true,
  removeEmptyLines: true,
  normalizePunctuation: true,
};

// 排版预设
export const formatPresets: FormatPreset[] = [
  {
    id: 'standard',
    name: '标准排版',
    description: '适合大多数文章的标准排版',
    options: {
      optimizeParagraphs: true,
      optimizeHeadings: true,
      optimizeImages: true,
      optimizeSpacing: true,
      optimizeFonts: true,
      optimizeColors: true,
      removeEmptyLines: true,
      normalizePunctuation: true,
    },
  },
  {
    id: 'minimal',
    name: '极简排版',
    description: '简洁干净的排版风格',
    options: {
      optimizeParagraphs: true,
      optimizeHeadings: true,
      optimizeImages: false,
      optimizeSpacing: true,
      optimizeFonts: true,
      optimizeColors: false,
      removeEmptyLines: true,
      normalizePunctuation: true,
    },
  },
  {
    id: 'elegant',
    name: '优雅排版',
    description: '精致优雅的排版风格',
    options: {
      optimizeParagraphs: true,
      optimizeHeadings: true,
      optimizeImages: true,
      optimizeSpacing: true,
      optimizeFonts: true,
      optimizeColors: true,
      removeEmptyLines: true,
      normalizePunctuation: true,
    },
  },
  {
    id: 'compact',
    name: '紧凑排版',
    description: '信息密度高的紧凑风格',
    options: {
      optimizeParagraphs: true,
      optimizeHeadings: true,
      optimizeImages: true,
      optimizeSpacing: false,
      optimizeFonts: true,
      optimizeColors: false,
      removeEmptyLines: true,
      normalizePunctuation: true,
    },
  },
  {
    id: 'reading',
    name: '阅读优化',
    description: '专为长时间阅读优化',
    options: {
      optimizeParagraphs: true,
      optimizeHeadings: true,
      optimizeImages: true,
      optimizeSpacing: true,
      optimizeFonts: true,
      optimizeColors: true,
      removeEmptyLines: true,
      normalizePunctuation: true,
    },
  },
];

// 中文字体列表
const chineseFonts = [
  '"PingFang SC"',
  '"Microsoft YaHei"',
  '"Hiragino Sans GB"',
  '"WenQuanYi Micro Hei"',
  'sans-serif',
];

// 英文字体列表
const englishFonts = [
  '-apple-system',
  'BlinkMacSystemFont',
  '"Segoe UI"',
  'Roboto',
  '"Helvetica Neue"',
  'Arial',
  'sans-serif',
];

// 标准颜色配置
const standardColors = {
  primary: '#1a1a1a',
  secondary: '#333333',
  tertiary: '#666666',
  quaternary: '#999999',
  accent: '#3b82f6',
  background: '#ffffff',
  border: '#e5e7eb',
};

// 优雅颜色配置
const elegantColors = {
  primary: '#2c2c2c',
  secondary: '#4a4a4a',
  tertiary: '#6b6b6b',
  quaternary: '#8a8a8a',
  accent: '#8b5cf6',
  background: '#fafafa',
  border: '#e8e8e8',
};

export class AutoFormatService {
  /**
   * 一键排版
   */
  autoFormat(
    htmlContent: string,
    presetId: string = 'standard',
    customOptions?: Partial<AutoFormatOptions>
  ): AutoFormatResult {
    const preset = formatPresets.find(p => p.id === presetId) || formatPresets[0];
    const options = { ...preset.options, ...customOptions };

    const changes: { type: string; description: string }[] = [];
    const dom = new JSDOM(`<!DOCTYPE html><html><body>${htmlContent}</body></html>`);
    const document = dom.window.document;
    const body = document.body;

    // 1. 移除空行
    if (options.removeEmptyLines) {
      this.removeEmptyElements(body);
      changes.push({ type: 'cleanup', description: '移除了多余的空行和空元素' });
    }

    // 2. 统一标点
    if (options.normalizePunctuation) {
      this.normalizePunctuation(body);
      changes.push({ type: 'punctuation', description: '统一了中英文标点符号' });
    }

    // 3. 优化段落
    if (options.optimizeParagraphs) {
      this.optimizeParagraphs(body);
      changes.push({ type: 'paragraph', description: '优化了段落间距和缩进' });
    }

    // 4. 优化标题
    if (options.optimizeHeadings) {
      this.optimizeHeadings(body);
      changes.push({ type: 'heading', description: '优化了标题层级和样式' });
    }

    // 5. 优化图片
    if (options.optimizeImages) {
      this.optimizeImages(body);
      changes.push({ type: 'image', description: '优化了图片显示效果' });
    }

    // 6. 生成样式配置
    const styleConfig = this.generateStyleConfig(presetId, options);

    // 7. 清理HTML
    const formattedContent = this.cleanHtml(body.innerHTML);

    return {
      content: formattedContent,
      styleConfig,
      changes,
    };
  }

  /**
   * 移除空元素
   */
  private removeEmptyElements(element: Element): void {
    const emptyElements = element.querySelectorAll('p:empty, div:empty, span:empty, br + br');
    emptyElements.forEach(el => {
      if (!el.textContent?.trim() && !el.querySelector('img')) {
        el.remove();
      }
    });

    // 合并连续的 br 标签
    const allElements = element.querySelectorAll('*');
    allElements.forEach(el => {
      let prevBr: Element | null = null;
      const children = Array.from(el.children);
      children.forEach(child => {
        if (child.tagName === 'BR') {
          if (prevBr) {
            child.remove();
          } else {
            prevBr = child;
          }
        } else {
          prevBr = null;
        }
      });
    });
  }

  /**
   * 统一标点符号
   */
  private normalizePunctuation(element: Element): void {
    const walker = element.ownerDocument!.createTreeWalker(
      element,
      dom.window.NodeFilter.SHOW_TEXT,
      null,
      false
    );

    const textNodes: Text[] = [];
    let node: Node | null;
    while ((node = walker.nextNode())) {
      textNodes.push(node as Text);
    }

    textNodes.forEach(textNode => {
      let text = textNode.textContent || '';

      // 英文标点转中文标点（在中文字符之间）
      text = text
        // 句号
        .replace(/([\u4e00-\u9fa5])\.([\u4e00-\u9fa5])/g, '$1。$2')
        // 逗号
        .replace(/([\u4e00-\u9fa5]),([\u4e00-\u9fa5])/g, '$1，$2')
        // 感叹号
        .replace(/([\u4e00-\u9fa5])!([\u4e00-\u9fa5])/g, '$1！$2')
        // 问号
        .replace(/([\u4e00-\u9fa5])\?([\u4e00-\u9fa5])/g, '$1？$2')
        // 冒号
        .replace(/([\u4e00-\u9fa5]):([\u4e00-\u9fa5])/g, '$1：$2')
        // 分号
        .replace(/([\u4e00-\u9fa5]);([\u4e00-\u9fa5])/g, '$1；$2')
        // 引号
        .replace(/"([^"]*)"/g, '「$1」')
        .replace(/"([^"]*)"/g, '『$1』')
        // 省略号
        .replace(/\.\.\./g, '……')
        // 破折号
        .replace(/--/g, '——');

      textNode.textContent = text;
    });
  }

  /**
   * 优化段落
   */
  private optimizeParagraphs(element: Element): void {
    const paragraphs = element.querySelectorAll('p');
    paragraphs.forEach(p => {
      // 移除段首空格（使用 text-indent 替代）
      const text = p.textContent || '';
      p.textContent = text.replace(/^\s+/, '');

      // 确保段落之间有适当的间距
      p.style.marginBottom = '1em';
      p.style.lineHeight = '1.75';
    });
  }

  /**
   * 优化标题
   */
  private optimizeHeadings(element: Element): void {
    const headings = element.querySelectorAll('h1, h2, h3, h4, h5, h6');
    const headingStyles = [
      { fontSize: '2em', marginTop: '1.5em', marginBottom: '0.5em' },
      { fontSize: '1.75em', marginTop: '1.4em', marginBottom: '0.5em' },
      { fontSize: '1.5em', marginTop: '1.3em', marginBottom: '0.5em' },
      { fontSize: '1.25em', marginTop: '1.2em', marginBottom: '0.5em' },
      { fontSize: '1.1em', marginTop: '1.1em', marginBottom: '0.5em' },
      { fontSize: '1em', marginTop: '1em', marginBottom: '0.5em' },
    ];

    headings.forEach((heading, index) => {
      const level = parseInt(heading.tagName[1]) - 1;
      const style = headingStyles[level] || headingStyles[5];

      heading.style.fontSize = style.fontSize;
      heading.style.fontWeight = 'bold';
      heading.style.marginTop = style.marginTop;
      heading.style.marginBottom = style.marginBottom;
      heading.style.lineHeight = '1.4';

      // 确保标题层级不跳跃
      if (index > 0) {
        const prevLevel = parseInt(headings[index - 1].tagName[1]);
        const currLevel = parseInt(heading.tagName[1]);
        if (currLevel > prevLevel + 1) {
          // 标题层级跳跃，可以考虑调整
        }
      }
    });
  }

  /**
   * 优化图片
   */
  private optimizeImages(element: Element): void {
    const images = element.querySelectorAll('img');
    images.forEach(img => {
      // 移除固定宽高，使用自适应
      img.removeAttribute('width');
      img.removeAttribute('height');

      // 添加默认样式
      img.style.maxWidth = '100%';
      img.style.height = 'auto';
      img.style.display = 'block';
      img.style.margin = '1.5em auto';
      img.style.borderRadius = '4px';

      // 确保有 alt 属性
      if (!img.hasAttribute('alt')) {
        img.setAttribute('alt', '图片');
      }
    });
  }

  /**
   * 生成样式配置
   */
  private generateStyleConfig(
    presetId: string,
    options: AutoFormatOptions
  ): TemplateStyleConfig {
    const colors = presetId === 'elegant' ? elegantColors : standardColors;
    const fontSize = options.optimizeFonts ? 16 : 14;
    const lineHeight = options.optimizeSpacing ? 1.75 : 1.6;

    return {
      base: {
        fontFamily: [...englishFonts, ...chineseFonts].join(', '),
        fontSize,
        lineHeight,
        color: colors.secondary,
        backgroundColor: colors.background,
        padding: '20px',
        maxWidth: '100%',
      },
      title: {
        fontSize: presetId === 'compact' ? 22 : 26,
        fontWeight: 'bold',
        color: colors.primary,
        textAlign: 'center',
        marginBottom: '0.5em',
        lineHeight: 1.4,
      },
      subtitle: {
        fontSize: 16,
        color: colors.tertiary,
        textAlign: 'center',
        marginBottom: '1.5em',
      },
      paragraph: {
        fontSize,
        lineHeight,
        color: colors.secondary,
        textAlign: 'justify',
        marginBottom: '1em',
        textIndent: options.optimizeParagraphs ? '2em' : '0',
      },
      blockquote: {
        borderLeft: `4px solid ${colors.accent}`,
        paddingLeft: '1em',
        color: colors.tertiary,
        fontStyle: 'italic',
        backgroundColor: presetId === 'elegant' ? '#f8f8f8' : '#f8f9fa',
        padding: '1em',
        borderRadius: '4px',
      },
      image: {
        borderRadius: '4px',
        margin: '1.5em 0',
        boxShadow: presetId === 'minimal' ? 'none' : '0 2px 8px rgba(0,0,0,0.1)',
      },
      link: {
        color: colors.accent,
        textDecoration: 'none',
        hoverColor: this.adjustColor(colors.accent, -20),
      },
      divider: {
        border: `1px solid ${colors.border}`,
        margin: '2em 0',
      },
      list: {
        paddingLeft: '2em',
        itemMargin: '0.5em 0',
        bulletColor: colors.accent,
      },
      emphasis: {
        boldColor: colors.primary,
        highlightColor: colors.primary,
        highlightBackground: '#fef3c7',
      },
      code: {
        fontFamily: 'Consolas, Monaco, "Courier New", monospace',
        fontSize: fontSize - 2,
        backgroundColor: '#f5f5f5',
        color: colors.secondary,
        padding: '0.2em 0.4em',
        borderRadius: '3px',
      },
      table: {
        borderColor: colors.border,
        headerBackground: '#f9fafb',
        cellPadding: '0.75em',
      },
    };
  }

  /**
   * 清理HTML
   */
  private cleanHtml(html: string): string {
    return html
      // 移除空的 style 属性
      .replace(/ style=""/g, '')
      // 移除 data 属性
      .replace(/ data-[a-z-]+="[^"]*"/g, '')
      // 移除多余的空格
      .replace(/\s+/g, ' ')
      // 移除注释
      .replace(/<!--[\s\S]*?-->/g, '')
      // 清理标签间的空格
      .replace(/>\s+</g, '><')
      .trim();
  }

  /**
   * 调整颜色亮度
   */
  private adjustColor(color: string, amount: number): string {
    const hex = color.replace('#', '');
    const r = Math.max(0, Math.min(255, parseInt(hex.substr(0, 2), 16) + amount));
    const g = Math.max(0, Math.min(255, parseInt(hex.substr(2, 2), 16) + amount));
    const b = Math.max(0, Math.min(255, parseInt(hex.substr(4, 2), 16) + amount));
    return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
  }

  /**
   * 获取排版预设列表
   */
  getPresets(): FormatPreset[] {
    return formatPresets;
  }

  /**
   * 智能分析内容并推荐排版
   */
  analyzeContent(htmlContent: string): { recommendedPreset: string; reasons: string[] } {
    const dom = new JSDOM(`<!DOCTYPE html><html><body>${htmlContent}</body></html>`);
    const document = dom.window.document;
    const body = document.body;

    const reasons: string[] = [];
    let recommendedPreset = 'standard';

    // 分析图片数量
    const imageCount = body.querySelectorAll('img').length;
    if (imageCount > 5) {
      reasons.push('文章包含较多图片，推荐使用标准排版以展示图片效果');
    }

    // 分析标题层级
    const headingCount = body.querySelectorAll('h1, h2, h3, h4, h5, h6').length;
    if (headingCount > 3) {
      reasons.push('文章结构清晰，标题层级丰富');
    }

    // 分析段落长度
    const paragraphs = body.querySelectorAll('p');
    const avgLength = Array.from(paragraphs).reduce((sum, p) => sum + (p.textContent?.length || 0), 0) / (paragraphs.length || 1);
    if (avgLength > 200) {
      recommendedPreset = 'reading';
      reasons.push('段落较长，推荐使用阅读优化排版');
    } else if (avgLength < 50) {
      recommendedPreset = 'compact';
      reasons.push('段落较短，推荐使用紧凑排版');
    }

    // 分析代码块
    const codeBlocks = body.querySelectorAll('pre, code');
    if (codeBlocks.length > 0) {
      reasons.push('文章包含代码块，已优化代码显示');
    }

    // 分析引用
    const quotes = body.querySelectorAll('blockquote');
    if (quotes.length > 0) {
      reasons.push('文章包含引用内容，已优化引用样式');
    }

    return { recommendedPreset, reasons };
  }

  /**
   * 生成CSS样式
   */
  generateCSS(styleConfig: TemplateStyleConfig): string {
    return `
.article-content {
  font-family: ${styleConfig.base.fontFamily};
  font-size: ${styleConfig.base.fontSize}px;
  line-height: ${styleConfig.base.lineHeight};
  color: ${styleConfig.base.color};
  background-color: ${styleConfig.base.backgroundColor};
  padding: ${styleConfig.base.padding};
  max-width: ${styleConfig.base.maxWidth};
}

.article-content h1 {
  font-size: ${styleConfig.title.fontSize}px;
  font-weight: ${styleConfig.title.fontWeight};
  color: ${styleConfig.title.color};
  text-align: ${styleConfig.title.textAlign};
  margin-bottom: ${styleConfig.title.marginBottom};
  line-height: ${styleConfig.title.lineHeight};
}

.article-content h2 {
  font-size: ${styleConfig.title.fontSize * 0.85}px;
  font-weight: ${styleConfig.title.fontWeight};
  color: ${styleConfig.title.color};
  margin-top: 1.5em;
  margin-bottom: 0.5em;
}

.article-content h3 {
  font-size: ${styleConfig.title.fontSize * 0.75}px;
  font-weight: ${styleConfig.title.fontWeight};
  color: ${styleConfig.title.color};
  margin-top: 1.3em;
  margin-bottom: 0.5em;
}

.article-content p {
  font-size: ${styleConfig.paragraph.fontSize}px;
  line-height: ${styleConfig.paragraph.lineHeight};
  color: ${styleConfig.paragraph.color};
  text-align: ${styleConfig.paragraph.textAlign};
  margin-bottom: ${styleConfig.paragraph.marginBottom};
  text-indent: ${styleConfig.paragraph.textIndent};
}

.article-content blockquote {
  border-left: ${styleConfig.blockquote.borderLeft};
  padding-left: ${styleConfig.blockquote.paddingLeft};
  color: ${styleConfig.blockquote.color};
  font-style: ${styleConfig.blockquote.fontStyle};
  background-color: ${styleConfig.blockquote.backgroundColor};
  padding: ${styleConfig.blockquote.padding};
  border-radius: ${styleConfig.blockquote.borderRadius};
  margin: 1.5em 0;
}

.article-content img {
  max-width: 100%;
  height: auto;
  border-radius: ${styleConfig.image.borderRadius};
  margin: ${styleConfig.image.margin};
  box-shadow: ${styleConfig.image.boxShadow};
  display: block;
}

.article-content a {
  color: ${styleConfig.link.color};
  text-decoration: ${styleConfig.link.textDecoration};
}

.article-content a:hover {
  color: ${styleConfig.link.hoverColor};
}

.article-content hr {
  border: ${styleConfig.divider.border};
  margin: ${styleConfig.divider.margin};
}

.article-content ul,
.article-content ol {
  padding-left: ${styleConfig.list.paddingLeft};
}

.article-content li {
  margin: ${styleConfig.list.itemMargin};
}

.article-content li::marker {
  color: ${styleConfig.list.bulletColor};
}

.article-content strong,
.article-content b {
  color: ${styleConfig.emphasis.boldColor};
  font-weight: bold;
}

.article-content mark {
  color: ${styleConfig.emphasis.highlightColor};
  background-color: ${styleConfig.emphasis.highlightBackground};
  padding: 0.1em 0.2em;
}

.article-content code {
  font-family: ${styleConfig.code.fontFamily};
  font-size: ${styleConfig.code.fontSize}px;
  background-color: ${styleConfig.code.backgroundColor};
  color: ${styleConfig.code.color};
  padding: ${styleConfig.code.padding};
  border-radius: ${styleConfig.code.borderRadius};
}

.article-content pre {
  background-color: ${styleConfig.code.backgroundColor};
  padding: 1em;
  border-radius: ${styleConfig.code.borderRadius};
  overflow-x: auto;
}

.article-content pre code {
  background-color: transparent;
  padding: 0;
}

.article-content table {
  width: 100%;
  border-collapse: collapse;
  margin: 1.5em 0;
}

.article-content th,
.article-content td {
  border: 1px solid ${styleConfig.table.borderColor};
  padding: ${styleConfig.table.cellPadding};
  text-align: left;
}

.article-content th {
  background-color: ${styleConfig.table.headerBackground};
  font-weight: bold;
}
`;
  }
}

// 创建 JSDOM 实例用于服务端
let dom: JSDOM;
if (typeof window === 'undefined') {
  dom = new JSDOM('<!DOCTYPE html><html><body></body></html>');
}

export const autoFormatService = new AutoFormatService();
