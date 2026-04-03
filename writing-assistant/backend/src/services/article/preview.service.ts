/**
 * 移动端预览服务
 * 提供微信风格的文章预览功能
 */

import { TemplateStyleConfig, PreviewOptions, PreviewData } from './types';
import { autoFormatService } from './auto-format.service';

// 微信文章样式模板
const wechatStyles = {
  container: `
    background-color: #ffffff;
    max-width: 100%;
    margin: 0 auto;
    padding: 20px 16px;
    font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
  `,
  header: `
    margin-bottom: 20px;
    padding-bottom: 16px;
    border-bottom: 1px solid #e5e5e5;
  `,
  title: `
    font-size: 22px;
    font-weight: 700;
    line-height: 1.4;
    color: #333333;
    margin-bottom: 12px;
    word-wrap: break-word;
  `,
  meta: `
    display: flex;
    align-items: center;
    font-size: 14px;
    color: #999999;
  `,
  author: `
    color: #576b95;
    margin-right: 12px;
  `,
  date: `
    margin-right: 12px;
  `,
  readCount: `
    display: flex;
    align-items: center;
  `,
  content: `
    font-size: 16px;
    line-height: 1.75;
    color: #333333;
    word-wrap: break-word;
  `,
  paragraph: `
    margin-bottom: 16px;
    text-align: justify;
  `,
  image: `
    max-width: 100%;
    height: auto;
    display: block;
    margin: 16px auto;
  `,
  blockquote: `
    margin: 16px 0;
    padding: 12px 16px;
    background-color: #f7f7f7;
    border-left: 4px solid #07c160;
    font-size: 15px;
    color: #666666;
  `,
  link: `
    color: #576b95;
    text-decoration: none;
  `,
  divider: `
    margin: 24px 0;
    border: none;
    border-top: 1px solid #e5e5e5;
  `,
  footer: `
    margin-top: 32px;
    padding-top: 16px;
    border-top: 1px solid #e5e5e5;
    text-align: center;
    font-size: 13px;
    color: #999999;
  `,
  qrCode: `
    width: 120px;
    height: 120px;
    margin: 16px auto;
    background-color: #f5f5f5;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 12px;
    color: #999;
  `,
};

// 深色模式样式
const darkModeStyles = {
  container: `
    background-color: #1a1a1a;
  `,
  title: `
    color: #e5e5e5;
  `,
  content: `
    color: #cccccc;
  `,
  paragraph: `
    color: #cccccc;
  `,
  blockquote: `
    background-color: #2a2a2a;
    color: #999999;
  `,
};

// 设备尺寸配置
const deviceSizes = {
  mobile: { width: 375, height: 667 },
  tablet: { width: 768, height: 1024 },
  desktop: { width: 1024, height: 768 },
};

export class PreviewService {
  /**
   * 生成微信风格预览
   */
  generateWechatPreview(
    title: string,
    content: string,
    author: string = '',
    styleConfig?: TemplateStyleConfig,
    options: PreviewOptions = { device: 'mobile', wechatStyle: true, darkMode: false }
  ): PreviewData {
    const deviceSize = deviceSizes[options.device];

    // 生成CSS
    const css = this.generateWechatCSS(styleConfig, options.darkMode);

    // 生成HTML
    const html = this.generateWechatHTML(title, content, author, options);

    // 计算阅读时间
    const wordCount = this.countWords(content);
    const readTime = Math.ceil(wordCount / 300);

    return {
      html: `
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>${title}</title>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    
    body {
      ${options.darkMode ? 'background-color: #000000;' : 'background-color: #f5f5f5;'}
      font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
      -webkit-font-smoothing: antialiased;
    }
    
    ${css}
  </style>
</head>
<body>
  ${html}
</body>
</html>
      `,
      css,
      meta: {
        title,
        author,
        wordCount,
        readTime,
      },
    };
  }

  /**
   * 生成标准预览
   */
  generateStandardPreview(
    title: string,
    content: string,
    author: string = '',
    styleConfig: TemplateStyleConfig
  ): PreviewData {
    const css = autoFormatService.generateCSS(styleConfig);
    const wordCount = this.countWords(content);
    const readTime = Math.ceil(wordCount / 300);

    return {
      html: `
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    
    body {
      background-color: ${styleConfig.base.backgroundColor};
      padding: 20px;
    }
    
    .article-wrapper {
      max-width: ${styleConfig.base.maxWidth};
      margin: 0 auto;
      background-color: ${styleConfig.base.backgroundColor};
      padding: ${styleConfig.base.padding};
    }
    
    ${css}
  </style>
</head>
<body>
  <div class="article-wrapper">
    <article class="article-content">
      <h1>${title}</h1>
      ${author ? `<p style="text-align: center; color: #999; margin-bottom: 2em;">作者：${author}</p>` : ''}
      ${content}
    </article>
  </div>
</body>
</html>
      `,
      css,
      meta: {
        title,
        author,
        wordCount,
        readTime,
      },
    };
  }

  /**
   * 生成微信风格CSS
   */
  private generateWechatCSS(styleConfig?: TemplateStyleConfig, darkMode: boolean = false): string {
    const baseStyles = `
.wechat-article {
  ${wechatStyles.container}
  ${darkMode ? darkModeStyles.container : ''}
}

.wechat-header {
  ${wechatStyles.header}
}

.wechat-title {
  ${wechatStyles.title}
  ${darkMode ? darkModeStyles.title : ''}
}

.wechat-meta {
  ${wechatStyles.meta}
}

.wechat-author {
  ${wechatStyles.author}
}

.wechat-date {
  ${wechatStyles.date}
}

.wechat-read-count {
  ${wechatStyles.readCount}
}

.wechat-content {
  ${wechatStyles.content}
  ${darkMode ? darkModeStyles.content : ''}
}

.wechat-content p {
  ${wechatStyles.paragraph}
  ${darkMode ? darkModeStyles.paragraph : ''}
}

.wechat-content img {
  ${wechatStyles.image}
}

.wechat-content blockquote {
  ${wechatStyles.blockquote}
  ${darkMode ? darkModeStyles.blockquote : ''}
}

.wechat-content a {
  ${wechatStyles.link}
}

.wechat-content hr {
  ${wechatStyles.divider}
}

.wechat-content h1,
.wechat-content h2,
.wechat-content h3,
.wechat-content h4,
.wechat-content h5,
.wechat-content h6 {
  font-weight: 600;
  margin: 24px 0 16px;
  line-height: 1.4;
  ${darkMode ? 'color: #e5e5e5;' : 'color: #333333;'}
}

.wechat-content h1 {
  font-size: 20px;
}

.wechat-content h2 {
  font-size: 18px;
}

.wechat-content h3 {
  font-size: 16px;
}

.wechat-content ul,
.wechat-content ol {
  margin: 16px 0;
  padding-left: 24px;
}

.wechat-content li {
  margin: 8px 0;
}

.wechat-content strong,
.wechat-content b {
  font-weight: 600;
  ${darkMode ? 'color: #e5e5e5;' : 'color: #333333;'}
}

.wechat-content code {
  font-family: Consolas, Monaco, "Courier New", monospace;
  font-size: 14px;
  background-color: ${darkMode ? '#2a2a2a' : '#f5f5f5'};
  padding: 2px 6px;
  border-radius: 3px;
  ${darkMode ? 'color: #cccccc;' : 'color: #333333;'}
}

.wechat-content pre {
  background-color: ${darkMode ? '#2a2a2a' : '#f5f5f5'};
  padding: 16px;
  border-radius: 4px;
  overflow-x: auto;
  margin: 16px 0;
}

.wechat-content pre code {
  background-color: transparent;
  padding: 0;
}

.wechat-content table {
  width: 100%;
  border-collapse: collapse;
  margin: 16px 0;
  font-size: 14px;
}

.wechat-content th,
.wechat-content td {
  border: 1px solid ${darkMode ? '#444' : '#e5e5e5'};
  padding: 10px;
  text-align: left;
}

.wechat-content th {
  background-color: ${darkMode ? '#2a2a2a' : '#f9f9f9'};
  font-weight: 600;
}

.wechat-footer {
  ${wechatStyles.footer}
}

.wechat-qr {
  ${wechatStyles.qrCode}
}

/* 微信特有样式 */
.wechat-rich-media {
  margin: 16px 0;
}

.wechat-video-wrapper {
  position: relative;
  padding-bottom: 56.25%;
  height: 0;
  overflow: hidden;
  margin: 16px 0;
}

.wechat-video-wrapper iframe,
.wechat-video-wrapper video {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
}

.wechat-audio {
  display: flex;
  align-items: center;
  padding: 12px;
  background-color: ${darkMode ? '#2a2a2a' : '#f7f7f7'};
  border-radius: 4px;
  margin: 16px 0;
}

.wechat-audio-icon {
  width: 40px;
  height: 40px;
  background-color: #07c160;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 12px;
}

.wechat-audio-info {
  flex: 1;
}

.wechat-audio-title {
  font-size: 14px;
  ${darkMode ? 'color: #e5e5e5;' : 'color: #333333;'}
}

.wechat-audio-duration {
  font-size: 12px;
  color: #999999;
  margin-top: 4px;
}
`;

    // 如果提供了自定义样式配置，合并到微信样式中
    if (styleConfig) {
      return baseStyles + `
/* 自定义样式覆盖 */
.wechat-content {
  font-family: ${styleConfig.base.fontFamily};
  font-size: ${styleConfig.base.fontSize}px;
  line-height: ${styleConfig.base.lineHeight};
}

.wechat-title {
  color: ${styleConfig.title.color};
}

.wechat-content p {
  text-indent: ${styleConfig.paragraph.textIndent};
}

.wechat-content blockquote {
  border-left-color: ${styleConfig.blockquote.borderLeft.match(/#[a-fA-F0-9]{6}/)?.[0] || '#07c160'};
}
`;
    }

    return baseStyles;
  }

  /**
   * 生成微信风格HTML
   */
  private generateWechatHTML(
    title: string,
    content: string,
    author: string,
    options: PreviewOptions
  ): string {
    const currentDate = new Date().toLocaleDateString('zh-CN');

    return `
<article class="wechat-article">
  <header class="wechat-header">
    <h1 class="wechat-title">${title}</h1>
    <div class="wechat-meta">
      ${author ? `<span class="wechat-author">${author}</span>` : ''}
      <span class="wechat-date">${currentDate}</span>
    </div>
  </header>
  
  <div class="wechat-content">
    ${content}
  </div>
  
  <footer class="wechat-footer">
    <div class="wechat-qr">二维码占位</div>
    <p>长按二维码关注公众号</p>
  </footer>
</article>
    `;
  }

  /**
   * 生成预览iframe代码
   */
  generatePreviewIframe(
    previewData: PreviewData,
    device: 'mobile' | 'tablet' | 'desktop' = 'mobile'
  ): string {
    const size = deviceSizes[device];
    const encodedHtml = encodeURIComponent(previewData.html);
    const dataUri = `data:text/html;charset=utf-8,${encodedHtml}`;

    return `
<div class="preview-device" style="
  width: ${size.width}px;
  height: ${size.height}px;
  border: 12px solid #333;
  border-radius: 24px;
  overflow: hidden;
  background: #000;
  margin: 0 auto;
  position: relative;
">
  <div class="device-notch" style="
    position: absolute;
    top: 0;
    left: 50%;
    transform: translateX(-50%);
    width: 150px;
    height: 24px;
    background: #333;
    border-radius: 0 0 12px 12px;
    z-index: 10;
  "></div>
  <iframe
    src="${dataUri}"
    style="
      width: 100%;
      height: 100%;
      border: none;
      background: #fff;
    "
    sandbox="allow-same-origin allow-scripts"
  ></iframe>
</div>
    `;
  }

  /**
   * 生成移动端预览HTML（用于直接展示）
   */
  generateMobilePreviewHTML(
    title: string,
    content: string,
    author: string = '',
    options: PreviewOptions = { device: 'mobile', wechatStyle: true, darkMode: false }
  ): string {
    const preview = this.generateWechatPreview(title, content, author, undefined, options);
    return preview.html;
  }

  /**
   * 统计字数
   */
  private countWords(content: string): number {
    // 移除HTML标签
    const text = content.replace(/<[^>]*>/g, '');
    // 统计中文字符
    const chineseChars = (text.match(/[\u4e00-\u9fa5]/g) || []).length;
    // 统计英文单词
    const englishWords = (text.match(/[a-zA-Z]+/g) || []).length;
    return chineseChars + englishWords;
  }

  /**
   * 获取设备尺寸
   */
  getDeviceSizes(): typeof deviceSizes {
    return deviceSizes;
  }

  /**
   * 生成分享预览（用于分享到朋友圈等的缩略图预览）
   */
  generateSharePreview(
    title: string,
    summary: string = '',
    coverImage: string = ''
  ): { title: string; summary: string; coverImage: string; shareText: string } {
    const shareText = `${title}${summary ? ' - ' + summary : ''}`;

    return {
      title,
      summary: summary || title.substring(0, 50) + '...',
      coverImage: coverImage || '/default-cover.jpg',
      shareText: shareText.length > 100 ? shareText.substring(0, 97) + '...' : shareText,
    };
  }
}

export const previewService = new PreviewService();
