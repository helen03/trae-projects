/**
 * 文章草稿服务
 * 提供文章草稿的CRUD操作
 */

import { PrismaClient, Prisma, DraftStatus } from '@prisma/client';
import {
  ArticleDraft,
  CreateDraftInput,
  UpdateDraftInput,
  DraftFilter,
  PaginatedResponse,
  TemplateStyleConfig,
} from './types';
import { templateService } from './template.service';

const prisma = new PrismaClient();

export class DraftService {
  /**
   * 获取草稿列表
   */
  async getDrafts(
    userId: string,
    filter: DraftFilter = {},
    page: number = 1,
    limit: number = 20
  ): Promise<PaginatedResponse<ArticleDraft>> {
    const where: Prisma.ArticleDraftWhereInput = {
      userId,
    };

    if (filter.status) {
      where.status = filter.status;
    }

    if (filter.templateId) {
      where.templateId = filter.templateId;
    }

    if (filter.search) {
      where.OR = [
        { title: { contains: filter.search, mode: 'insensitive' } },
        { content: { contains: filter.search, mode: 'insensitive' } },
      ];
    }

    const [drafts, total] = await Promise.all([
      prisma.articleDraft.findMany({
        where,
        include: {
          template: true,
        },
        orderBy: { updatedAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.articleDraft.count({ where }),
    ]);

    return {
      data: drafts.map(this.mapDraftFromDB),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * 获取单个草稿
   */
  async getDraftById(id: string, userId: string): Promise<ArticleDraft | null> {
    const draft = await prisma.articleDraft.findFirst({
      where: { id, userId },
      include: {
        template: true,
      },
    });

    if (!draft) return null;

    return this.mapDraftFromDB(draft);
  }

  /**
   * 创建草稿
   */
  async createDraft(userId: string, input: CreateDraftInput): Promise<ArticleDraft> {
    // 计算字数和阅读时间
    const wordCount = this.countWords(input.content);
    const readTime = Math.ceil(wordCount / 300);

    // 如果使用了模板，增加模板使用次数
    if (input.templateId) {
      await templateService.incrementUseCount(input.templateId);
    }

    const draft = await prisma.articleDraft.create({
      data: {
        userId,
        templateId: input.templateId,
        title: input.title,
        subtitle: input.subtitle,
        author: input.author,
        coverImage: input.coverImage,
        content: input.content,
        rawContent: input.rawContent,
        styleConfig: input.styleConfig ? JSON.stringify(input.styleConfig) : null,
        status: 'DRAFT',
        wordCount,
        readTime,
      },
      include: {
        template: true,
      },
    });

    return this.mapDraftFromDB(draft);
  }

  /**
   * 更新草稿
   */
  async updateDraft(
    id: string,
    userId: string,
    input: UpdateDraftInput
  ): Promise<ArticleDraft | null> {
    const existing = await prisma.articleDraft.findFirst({
      where: { id, userId },
    });

    if (!existing) return null;

    const updateData: Prisma.ArticleDraftUpdateInput = {};

    if (input.title !== undefined) updateData.title = input.title;
    if (input.subtitle !== undefined) updateData.subtitle = input.subtitle;
    if (input.author !== undefined) updateData.author = input.author;
    if (input.coverImage !== undefined) updateData.coverImage = input.coverImage;
    if (input.content !== undefined) {
      updateData.content = input.content;
      updateData.wordCount = this.countWords(input.content);
      updateData.readTime = Math.ceil(updateData.wordCount / 300);
    }
    if (input.rawContent !== undefined) updateData.rawContent = input.rawContent;
    if (input.templateId !== undefined) updateData.templateId = input.templateId;
    if (input.styleConfig !== undefined) {
      updateData.styleConfig = JSON.stringify(input.styleConfig);
    }
    if (input.status !== undefined) updateData.status = input.status;

    const draft = await prisma.articleDraft.update({
      where: { id },
      data: updateData,
      include: {
        template: true,
      },
    });

    return this.mapDraftFromDB(draft);
  }

  /**
   * 删除草稿
   */
  async deleteDraft(id: string, userId: string): Promise<boolean> {
    const existing = await prisma.articleDraft.findFirst({
      where: { id, userId },
    });

    if (!existing) return false;

    await prisma.articleDraft.delete({
      where: { id },
    });

    return true;
  }

  /**
   * 发布文章
   */
  async publishDraft(id: string, userId: string): Promise<ArticleDraft | null> {
    const draft = await prisma.articleDraft.update({
      where: { id, userId },
      data: {
        status: 'PUBLISHED',
        publishedAt: new Date(),
      },
      include: {
        template: true,
      },
    });

    return this.mapDraftFromDB(draft);
  }

  /**
   * 复制草稿
   */
  async duplicateDraft(id: string, userId: string): Promise<ArticleDraft | null> {
    const existing = await prisma.articleDraft.findFirst({
      where: { id, userId },
    });

    if (!existing) return null;

    const draft = await prisma.articleDraft.create({
      data: {
        userId,
        templateId: existing.templateId,
        title: `${existing.title} (副本)`,
        subtitle: existing.subtitle,
        author: existing.author,
        coverImage: existing.coverImage,
        content: existing.content,
        rawContent: existing.rawContent,
        styleConfig: existing.styleConfig,
        status: 'DRAFT',
        wordCount: existing.wordCount,
        readTime: existing.readTime,
      },
      include: {
        template: true,
      },
    });

    return this.mapDraftFromDB(draft);
  }

  /**
   * 应用模板到草稿
   */
  async applyTemplate(
    draftId: string,
    templateId: string,
    userId: string
  ): Promise<ArticleDraft | null> {
    const template = await templateService.getTemplateById(templateId);
    if (!template) return null;

    const draft = await prisma.articleDraft.update({
      where: { id: draftId, userId },
      data: {
        templateId,
        styleConfig: JSON.stringify(template.styleConfig),
      },
      include: {
        template: true,
      },
    });

    await templateService.incrementUseCount(templateId);

    return this.mapDraftFromDB(draft);
  }

  /**
   * 获取最近编辑的草稿
   */
  async getRecentDrafts(userId: string, limit: number = 5): Promise<ArticleDraft[]> {
    const drafts = await prisma.articleDraft.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
      take: limit,
      include: {
        template: true,
      },
    });

    return drafts.map(this.mapDraftFromDB);
  }

  /**
   * 统计字数
   */
  private countWords(content: string): number {
    const text = content.replace(/<[^>]*>/g, '');
    const chineseChars = (text.match(/[\u4e00-\u9fa5]/g) || []).length;
    const englishWords = (text.match(/[a-zA-Z]+/g) || []).length;
    return chineseChars + englishWords;
  }

  /**
   * 数据库模型映射
   */
  private mapDraftFromDB(draft: {
    id: string;
    userId: string;
    templateId: string | null;
    title: string;
    subtitle: string | null;
    author: string | null;
    coverImage: string | null;
    content: string;
    rawContent: string | null;
    styleConfig: string | null;
    status: DraftStatus;
    wordCount: number;
    readTime: number;
    publishedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
    template?: {
      id: string;
      userId: string | null;
      name: string;
      description: string | null;
      category: string;
      thumbnail: string | null;
      isSystem: boolean;
      isPublic: boolean;
      status: string;
      styleConfig: string;
      sampleContent: string | null;
      useCount: number;
      createdAt: Date;
      updatedAt: Date;
    } | null;
  }): ArticleDraft {
    return {
      ...draft,
      styleConfig: draft.styleConfig
        ? (JSON.parse(draft.styleConfig) as TemplateStyleConfig)
        : null,
      template: draft.template
        ? {
            ...draft.template,
            category: draft.template.category as any,
            status: draft.template.status as any,
            styleConfig: JSON.parse(draft.template.styleConfig) as TemplateStyleConfig,
          }
        : undefined,
    };
  }
}

export const draftService = new DraftService();
