/**
 * 文档导入导出服务
 * 支持 Word、Markdown、TXT 等格式的导入导出
 */

import { PrismaClient, ImportFileType, ExportFileType, DocumentStatus } from '@prisma/client';
import * as fs from 'fs/promises';
import * as path from 'path';
import { NotFoundError, ValidationError } from '../../utils/errors';
import { createLogger } from '../../utils/logger';
import {
  ImportDocumentInput,
  ExportDocumentInput,
  ImportResult,
  ExportResult,
} from './types';

const logger = createLogger('ImportExportService');

// 动态导入 mammoth (Word 解析)
let mammoth: typeof import('mammoth') | null = null;
async function getMammoth() {
  if (!mammoth) {
    mammoth = await import('mammoth');
  }
  return mammoth;
}

// 动态导入 docx (Word 生成)
let docx: typeof import('docx') | null = null;
async function getDocx() {
  if (!docx) {
    docx = await import('docx');
  }
  return docx;
}

export class ImportExportService {
  private uploadDir: string;
  private exportDir: string;

  constructor(private prisma: PrismaClient) {
    this.uploadDir = process.env.UPLOAD_DIR || '/tmp/uploads';
    this.exportDir = process.env.EXPORT_DIR || '/tmp/exports';
    this.ensureDirectories();
  }

  private async ensureDirectories(): Promise<void> {
    try {
      await fs.mkdir(this.uploadDir, { recursive: true });
      await fs.mkdir(this.exportDir, { recursive: true });
    } catch (error) {
      logger.error('Failed to create directories', { error });
    }
  }

  // ==================== 导入功能 ====================

  /**
   * 导入文档
   */
  async importDocument(
    userId: string,
    input: ImportDocumentInput
  ): Promise<ImportResult> {
    const { projectId, folderId, filePath, originalName, fileType, fileSize } = input;

    // 验证项目
    const project = await this.prisma.project.findFirst({
      where: {
        id: projectId,
        userId,
        deletedAt: null,
      },
    });

    if (!project) {
      throw new NotFoundError('项目');
    }

    // 验证文件夹
    if (folderId) {
      const folder = await this.prisma.folder.findFirst({
        where: {
          id: folderId,
          projectId,
          deletedAt: null,
        },
      });

      if (!folder) {
        throw new NotFoundError('文件夹');
      }
    }

    // 创建导入记录
    const importRecord = await this.prisma.documentImport.create({
      data: {
        userId,
        projectId,
        folderId: folderId || null,
        originalName,
        fileType: fileType as ImportFileType,
        fileSize,
        filePath,
        status: 'PENDING',
      },
    });

    try {
      // 解析文件内容
      const parseResult = await this.parseFile(filePath, fileType);

      if (!parseResult.success) {
        await this.prisma.documentImport.update({
          where: { id: importRecord.id },
          data: {
            status: 'FAILED',
            errorMessage: parseResult.error,
            completedAt: new Date(),
          },
        });
        return { success: false, error: parseResult.error };
      }

      // 计算字数
      const { content, title } = parseResult;
      const wordCount = this.calculateWordCount(content);
      const charCount = content.length;

      // 获取当前最大排序号
      const lastDoc = await this.prisma.document.findFirst({
        where: {
          projectId,
          folderId: folderId || null,
          deletedAt: null,
        },
        orderBy: { sortOrder: 'desc' },
        select: { sortOrder: true },
      });

      const sortOrder = (lastDoc?.sortOrder || 0) + 1;

      // 创建文档
      const document = await this.prisma.document.create({
        data: {
          projectId,
          userId,
          folderId: folderId || null,
          title: title || this.getFileNameWithoutExtension(originalName),
          content,
          wordCount,
          charCount,
          status: DocumentStatus.DRAFT,
          sortOrder,
        },
      });

      // 创建初始版本
      await this.prisma.documentVersion.create({
        data: {
          documentId: document.id,
          userId,
          title: document.title,
          content,
          wordCount,
          charCount,
          version: 1,
          changeSummary: `从 ${fileType} 文件导入`,
        },
      });

      // 更新导入记录
      await this.prisma.documentImport.update({
        where: { id: importRecord.id },
        data: {
          documentId: document.id,
          status: 'COMPLETED',
          completedAt: new Date(),
        },
      });

      // 清理临时文件
      await this.cleanupFile(filePath);

      logger.info(`Document imported: ${document.id} from ${originalName}`);

      return {
        success: true,
        documentId: document.id,
        title: document.title,
        wordCount,
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : '导入失败';

      await this.prisma.documentImport.update({
        where: { id: importRecord.id },
        data: {
          status: 'FAILED',
          errorMessage,
          completedAt: new Date(),
        },
      });

      // 清理临时文件
      await this.cleanupFile(filePath);

      logger.error(`Import failed: ${originalName}`, { error });

      return { success: false, error: errorMessage };
    }
  }

  /**
   * 解析文件内容
   */
  private async parseFile(
    filePath: string,
    fileType: ImportFileType
  ): Promise<{ success: true; content: string; title?: string } | { success: false; error: string }> {
    try {
      switch (fileType) {
        case 'DOCX':
        case 'DOC':
          return await this.parseWordFile(filePath);
        case 'MD':
          return await this.parseMarkdownFile(filePath);
        case 'TXT':
        case 'RTF':
          return await this.parseTextFile(filePath);
        default:
          return { success: false, error: `不支持的文件类型: ${fileType}` };
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : '文件解析失败';
      return { success: false, error: message };
    }
  }

  /**
   * 解析 Word 文件
   */
  private async parseWordFile(
    filePath: string
  ): Promise<{ success: true; content: string; title?: string } | { success: false; error: string }> {
    try {
      const mammothModule = await getMammoth();
      const result = await mammothModule.convertToMarkdown({ path: filePath });

      return {
        success: true,
        content: result.value,
        title: undefined,
      };
    } catch (error) {
      return {
        success: false,
        error: `Word 文件解析失败: ${error instanceof Error ? error.message : '未知错误'}`,
      };
    }
  }

  /**
   * 解析 Markdown 文件
   */
  private async parseMarkdownFile(
    filePath: string
  ): Promise<{ success: true; content: string; title?: string }> {
    const content = await fs.readFile(filePath, 'utf-8');

    // 尝试从内容中提取标题（第一个 # 开头的行）
    const lines = content.split('\n');
    let title: string | undefined;

    for (const line of lines) {
      const match = line.match(/^#\s+(.+)$/);
      if (match) {
        title = match[1].trim();
        break;
      }
    }

    return { success: true, content, title };
  }

  /**
   * 解析文本文件
   */
  private async parseTextFile(
    filePath: string
  ): Promise<{ success: true; content: string; title?: string }> {
    const content = await fs.readFile(filePath, 'utf-8');
    return { success: true, content };
  }

  // ==================== 导出功能 ====================

  /**
   * 导出文档
   */
  async exportDocument(
    userId: string,
    input: ExportDocumentInput
  ): Promise<ExportResult> {
    const { documentId, fileType } = input;

    // 验证文档
    const document = await this.prisma.document.findFirst({
      where: {
        id: documentId,
        userId,
        deletedAt: null,
      },
    });

    if (!document) {
      throw new NotFoundError('文档');
    }

    // 创建导出记录
    const exportRecord = await this.prisma.documentExport.create({
      data: {
        userId,
        documentId,
        fileType: fileType as ExportFileType,
        status: 'PENDING',
      },
    });

    try {
      // 生成导出文件
      const result = await this.generateExportFile(document, fileType);

      if (!result.success) {
        await this.prisma.documentExport.update({
          where: { id: exportRecord.id },
          data: {
            status: 'FAILED',
            errorMessage: result.error,
            completedAt: new Date(),
          },
        });
        return { success: false, error: result.error };
      }

      const { filePath, fileSize } = result;
      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24小时后过期

      // 生成下载链接
      const downloadUrl = `/api/documents/exports/${exportRecord.id}/download`;

      // 更新导出记录
      await this.prisma.documentExport.update({
        where: { id: exportRecord.id },
        data: {
          filePath,
          fileSize,
          downloadUrl,
          expiresAt,
          status: 'COMPLETED',
          completedAt: new Date(),
        },
      });

      logger.info(`Document exported: ${documentId} to ${fileType}`);

      return {
        success: true,
        filePath,
        fileSize,
        downloadUrl,
        expiresAt,
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : '导出失败';

      await this.prisma.documentExport.update({
        where: { id: exportRecord.id },
        data: {
          status: 'FAILED',
          errorMessage,
          completedAt: new Date(),
        },
      });

      logger.error(`Export failed: ${documentId}`, { error });

      return { success: false, error: errorMessage };
    }
  }

  /**
   * 生成导出文件
   */
  private async generateExportFile(
    document: { id: string; title: string; content: string },
    fileType: ExportFileType
  ): Promise<{ success: true; filePath: string; fileSize: number } | { success: false; error: string }> {
    const fileName = `${document.title}_${Date.now()}.${this.getFileExtension(fileType)}`;
    const filePath = path.join(this.exportDir, fileName);

    try {
      switch (fileType) {
        case 'DOCX':
          return await this.generateWordFile(document, filePath);
        case 'MD':
          return await this.generateMarkdownFile(document, filePath);
        case 'TXT':
          return await this.generateTextFile(document, filePath);
        case 'HTML':
          return await this.generateHtmlFile(document, filePath);
        default:
          return { success: false, error: `不支持的导出格式: ${fileType}` };
      }
    } catch (error) {
      return {
        success: false,
        error: `文件生成失败: ${error instanceof Error ? error.message : '未知错误'}`,
      };
    }
  }

  /**
   * 生成 Word 文件
   */
  private async generateWordFile(
    document: { title: string; content: string },
    filePath: string
  ): Promise<{ success: true; filePath: string; fileSize: number } | { success: false; error: string }> {
    try {
      const docxModule = await getDocx();
      const { Document, Packer, Paragraph, TextRun, HeadingLevel } = docxModule;

      // 将 Markdown 转换为段落数组（简化处理）
      const paragraphs = this.markdownToParagraphs(document.content, { Paragraph, TextRun, HeadingLevel });

      const doc = new Document({
        sections: [
          {
            properties: {},
            children: [
              new Paragraph({
                text: document.title,
                heading: HeadingLevel.TITLE,
              }),
              ...paragraphs,
            ],
          },
        ],
      });

      const buffer = await Packer.toBuffer(doc);
      await fs.writeFile(filePath, buffer);

      const stats = await fs.stat(filePath);

      return {
        success: true,
        filePath,
        fileSize: stats.size,
      };
    } catch (error) {
      return {
        success: false,
        error: `Word 文件生成失败: ${error instanceof Error ? error.message : '未知错误'}`,
      };
    }
  }

  /**
   * 将 Markdown 转换为 Word 段落
   */
  private markdownToParagraphs(
    markdown: string,
    docxClasses: {
      Paragraph: typeof import('docx').Paragraph;
      TextRun: typeof import('docx').TextRun;
      HeadingLevel: typeof import('docx').HeadingLevel;
    }
  ): import('docx').Paragraph[] {
    const { Paragraph, TextRun, HeadingLevel } = docxClasses;
    const paragraphs: import('docx').Paragraph[] = [];
    const lines = markdown.split('\n');

    for (const line of lines) {
      const trimmedLine = line.trim();

      if (trimmedLine === '') {
        paragraphs.push(new Paragraph({ text: '' }));
        continue;
      }

      // 标题
      const headingMatch = trimmedLine.match(/^(#{1,6})\s+(.+)$/);
      if (headingMatch) {
        const level = headingMatch[1].length;
        const text = headingMatch[2];
        const headingLevel =
          level === 1
            ? HeadingLevel.HEADING_1
            : level === 2
            ? HeadingLevel.HEADING_2
            : level === 3
            ? HeadingLevel.HEADING_3
            : level === 4
            ? HeadingLevel.HEADING_4
            : level === 5
            ? HeadingLevel.HEADING_5
            : HeadingLevel.HEADING_6;

        paragraphs.push(
          new Paragraph({
            text,
            heading: headingLevel,
          })
        );
        continue;
      }

      // 普通段落
      paragraphs.push(
        new Paragraph({
          children: [
            new TextRun({
              text: trimmedLine,
            }),
          ],
        })
      );
    }

    return paragraphs;
  }

  /**
   * 生成 Markdown 文件
   */
  private async generateMarkdownFile(
    document: { title: string; content: string },
    filePath: string
  ): Promise<{ success: true; filePath: string; fileSize: number }> {
    const content = `# ${document.title}\n\n${document.content}`;
    await fs.writeFile(filePath, content, 'utf-8');

    const stats = await fs.stat(filePath);

    return {
      success: true,
      filePath,
      fileSize: stats.size,
    };
  }

  /**
   * 生成文本文件
   */
  private async generateTextFile(
    document: { title: string; content: string },
    filePath: string
  ): Promise<{ success: true; filePath: string; fileSize: number }> {
    // 简单的 Markdown 到纯文本转换
    const plainText = document.content
      .replace(/#{1,6}\s+/g, '') // 移除标题标记
      .replace(/\*\*|__/g, '') // 移除粗体标记
      .replace(/\*|_/g, '') // 移除斜体标记
      .replace(/`{1,3}/g, '') // 移除代码标记
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1') // 转换链接
      .replace(/!\[([^\]]*)\]\([^)]+\)/g, '') // 移除图片
      .replace(/>\s?/g, '') // 移除引用标记
      .replace(/-\s+/g, '• ') // 转换列表
      .replace(/\d+\.\s+/g, '• '); // 转换有序列表

    const content = `${document.title}\n\n${plainText}`;
    await fs.writeFile(filePath, content, 'utf-8');

    const stats = await fs.stat(filePath);

    return {
      success: true,
      filePath,
      fileSize: stats.size,
    };
  }

  /**
   * 生成 HTML 文件
   */
  private async generateHtmlFile(
    document: { title: string; content: string },
    filePath: string
  ): Promise<{ success: true; filePath: string; fileSize: number }> {
    // 简单的 Markdown 到 HTML 转换
    let htmlContent = document.content
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

    // 标题
    htmlContent = htmlContent.replace(/^######\s+(.+)$/gm, '<h6>$1</h6>');
    htmlContent = htmlContent.replace(/^#####\s+(.+)$/gm, '<h5>$1</h5>');
    htmlContent = htmlContent.replace(/^####\s+(.+)$/gm, '<h4>$1</h4>');
    htmlContent = htmlContent.replace(/^###\s+(.+)$/gm, '<h3>$1</h3>');
    htmlContent = htmlContent.replace(/^##\s+(.+)$/gm, '<h2>$1</h2>');
    htmlContent = htmlContent.replace(/^#\s+(.+)$/gm, '<h1>$1</h1>');

    // 粗体和斜体
    htmlContent = htmlContent.replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>');
    htmlContent = htmlContent.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    htmlContent = htmlContent.replace(/\*(.+?)\*/g, '<em>$1</em>');

    // 代码
    htmlContent = htmlContent.replace(/`{3}[\s\S]*?`{3}/g, '<pre><code>$&</code></pre>');
    htmlContent = htmlContent.replace(/`(.+?)`/g, '<code>$1</code>');

    // 链接和图片
    htmlContent = htmlContent.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
    htmlContent = htmlContent.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img alt="$1" src="$2" />');

    // 段落
    const paragraphs = htmlContent
      .split('\n\n')
      .map((p) => (p.trim() ? `<p>${p}</p>` : ''))
      .join('\n');

    const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${document.title}</title>
    <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 800px; margin: 0 auto; padding: 20px; line-height: 1.6; }
        h1 { border-bottom: 2px solid #333; padding-bottom: 10px; }
        h2 { border-bottom: 1px solid #ccc; padding-bottom: 5px; }
        code { background: #f4f4f4; padding: 2px 5px; border-radius: 3px; }
        pre { background: #f4f4f4; padding: 15px; border-radius: 5px; overflow-x: auto; }
        a { color: #0066cc; }
        img { max-width: 100%; height: auto; }
    </style>
</head>
<body>
    <h1>${document.title}</h1>
    ${paragraphs}
</body>
</html>`;

    await fs.writeFile(filePath, html, 'utf-8');

    const stats = await fs.stat(filePath);

    return {
      success: true,
      filePath,
      fileSize: stats.size,
    };
  }

  /**
   * 获取导出文件
   */
  async getExportFile(userId: string, exportId: string): Promise<{ filePath: string; fileName: string }> {
    const exportRecord = await this.prisma.documentExport.findFirst({
      where: {
        id: exportId,
        userId,
      },
      include: {
        document: {
          select: { title: true },
        },
      },
    });

    if (!exportRecord) {
      throw new NotFoundError('导出记录');
    }

    if (exportRecord.status !== 'COMPLETED') {
      throw new ValidationError('导出文件尚未准备好');
    }

    if (exportRecord.expiresAt && exportRecord.expiresAt < new Date()) {
      throw new ValidationError('导出文件已过期');
    }

    if (!exportRecord.filePath) {
      throw new NotFoundError('导出文件');
    }

    const fileName = `${exportRecord.document.title}.${this.getFileExtension(exportRecord.fileType)}`;

    return {
      filePath: exportRecord.filePath,
      fileName,
    };
  }

  // ==================== 辅助方法 ====================

  /**
   * 计算字数
   */
  private calculateWordCount(content: string): number {
    const chineseChars = (content.match(/[\u4e00-\u9fa5]/g) || []).length;
    const englishWords = (content.match(/[a-zA-Z]+/g) || []).length;
    return chineseChars + englishWords;
  }

  /**
   * 获取文件扩展名
   */
  private getFileExtension(fileType: ExportFileType | ImportFileType): string {
    const extensions: Record<string, string> = {
      DOCX: 'docx',
      DOC: 'doc',
      MD: 'md',
      TXT: 'txt',
      RTF: 'rtf',
      PDF: 'pdf',
      HTML: 'html',
    };
    return extensions[fileType] || 'txt';
  }

  /**
   * 获取不带扩展名的文件名
   */
  private getFileNameWithoutExtension(fileName: string): string {
    return fileName.replace(/\.[^/.]+$/, '');
  }

  /**
   * 清理临时文件
   */
  private async cleanupFile(filePath: string): Promise<void> {
    try {
      await fs.unlink(filePath);
    } catch (error) {
      logger.warn(`Failed to cleanup file: ${filePath}`, { error });
    }
  }

  /**
   * 清理过期导出文件
   */
  async cleanupExpiredExports(): Promise<number> {
    const expiredExports = await this.prisma.documentExport.findMany({
      where: {
        expiresAt: {
          lt: new Date(),
        },
        status: 'COMPLETED',
      },
    });

    let cleanedCount = 0;

    for (const exportRecord of expiredExports) {
      try {
        if (exportRecord.filePath) {
          await fs.unlink(exportRecord.filePath);
        }

        await this.prisma.documentExport.update({
          where: { id: exportRecord.id },
          data: { status: 'EXPIRED' },
        });

        cleanedCount++;
      } catch (error) {
        logger.error(`Failed to cleanup export: ${exportRecord.id}`, { error });
      }
    }

    return cleanedCount;
  }
}

export default ImportExportService;
