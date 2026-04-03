/**
 * 模板服务 - 核心业务逻辑
 */
import { PrismaClient, Prisma } from '@prisma/client';
import { v4 as uuidv4 } from 'uuid';
import { slugify } from '../../utils';
import {
  Template,
  TemplateCategory,
  TemplateTag,
  TemplateFavorite,
  TemplateDownload,
  TemplateRating,
  TemplateApplication,
  TemplateSearchParams,
  TemplateSearchResult,
  CreateTemplateDTO,
  UpdateTemplateDTO,
  CreateCategoryDTO,
  UpdateCategoryDTO,
  CreateTagDTO,
  RateTemplateDTO,
  ApplyTemplateDTO,
  TemplateStatistics,
  UserTemplateStatistics,
  TemplateMarketStatus,
  TemplateVariable,
  TemplateStructure,
} from './types';

const prisma = new PrismaClient();

// 生成唯一slug
async function generateUniqueSlug(name: string, existingId?: string): Promise<string> {
  let slug = slugify(name);
  let counter = 1;
  let uniqueSlug = slug;

  while (true) {
    const existing = await prisma.template.findUnique({
      where: { slug: uniqueSlug },
    });

    if (!existing || (existingId && existing.id === existingId)) {
      return uniqueSlug;
    }

    uniqueSlug = `${slug}-${counter}`;
    counter++;
  }
}

// 转换Prisma模板到应用模板
function mapPrismaTemplate(
  prismaTemplate: any,
  userId?: string
): Template {
  const rating = prismaTemplate.ratingCount > 0
    ? prismaTemplate.ratingSum / prismaTemplate.ratingCount
    : 0;

  return {
    id: prismaTemplate.id,
    userId: prismaTemplate.userId,
    categoryId: prismaTemplate.categoryId,
    name: prismaTemplate.name,
    slug: prismaTemplate.slug,
    description: prismaTemplate.description,
    summary: prismaTemplate.summary,
    thumbnail: prismaTemplate.thumbnail,
    previewImages: prismaTemplate.previewImages || [],
    fileUrl: prismaTemplate.fileUrl,
    fileSize: prismaTemplate.fileSize,
    fileType: prismaTemplate.fileType,
    content: prismaTemplate.content,
    structure: prismaTemplate.structure ? JSON.parse(prismaTemplate.structure) : undefined,
    variables: prismaTemplate.variables ? JSON.parse(prismaTemplate.variables) : undefined,
    version: prismaTemplate.version,
    language: prismaTemplate.language,
    license: prismaTemplate.license,
    authorName: prismaTemplate.authorName,
    authorUrl: prismaTemplate.authorUrl,
    downloadCount: prismaTemplate.downloadCount,
    viewCount: prismaTemplate.viewCount,
    favoriteCount: prismaTemplate.favoriteCount,
    ratingSum: prismaTemplate.ratingSum,
    ratingCount: prismaTemplate.ratingCount,
    rating: Math.round(rating * 10) / 10,
    status: prismaTemplate.status as TemplateMarketStatus,
    isPublic: prismaTemplate.isPublic,
    isFeatured: prismaTemplate.isFeatured,
    isOfficial: prismaTemplate.isOfficial,
    reviewedAt: prismaTemplate.reviewedAt,
    reviewedBy: prismaTemplate.reviewedBy,
    reviewComment: prismaTemplate.reviewComment,
    createdAt: prismaTemplate.createdAt,
    updatedAt: prismaTemplate.updatedAt,
    publishedAt: prismaTemplate.publishedAt,
    user: prismaTemplate.user ? {
      id: prismaTemplate.user.id,
      nickname: prismaTemplate.user.nickname,
      avatar: prismaTemplate.user.avatar,
    } : undefined,
    category: prismaTemplate.category ? mapPrismaCategory(prismaTemplate.category) : undefined,
    tags: prismaTemplate.tags?.map((t: any) => mapPrismaTag(t.tag)),
    isFavorited: userId
      ? prismaTemplate.favorites?.some((f: any) => f.userId === userId)
      : false,
    userRating: userId
      ? prismaTemplate.ratings?.find((r: any) => r.userId === userId)?.rating
      : undefined,
  };
}

// 转换Prisma分类到应用分类
function mapPrismaCategory(prismaCategory: any): TemplateCategory {
  return {
    id: prismaCategory.id,
    name: prismaCategory.name,
    slug: prismaCategory.slug,
    description: prismaCategory.description,
    icon: prismaCategory.icon,
    color: prismaCategory.color,
    parentId: prismaCategory.parentId,
    sortOrder: prismaCategory.sortOrder,
    isActive: prismaCategory.isActive,
    children: prismaCategory.children?.map(mapPrismaCategory),
    templateCount: prismaCategory._count?.templates || 0,
    createdAt: prismaCategory.createdAt,
    updatedAt: prismaCategory.updatedAt,
  };
}

// 转换Prisma标签到应用标签
function mapPrismaTag(prismaTag: any): TemplateTag {
  return {
    id: prismaTag.id,
    name: prismaTag.name,
    slug: prismaTag.slug,
    description: prismaTag.description,
    color: prismaTag.color,
    icon: prismaTag.icon,
    useCount: prismaTag.useCount,
    createdAt: prismaTag.createdAt,
    updatedAt: prismaTag.updatedAt,
  };
}

/**
 * 模板服务类
 */
export class TemplateService {
  /**
   * 搜索模板
   */
  async searchTemplates(params: TemplateSearchParams, currentUserId?: string): Promise<TemplateSearchResult> {
    const {
      query,
      categoryId,
      tagIds,
      status = TemplateMarketStatus.APPROVED,
      isPublic = true,
      isFeatured,
      isOfficial,
      userId,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      page = 1,
      limit = 20,
    } = params;

    const where: Prisma.TemplateWhereInput = {
      status,
      isPublic,
    };

    // 全文搜索
    if (query) {
      where.OR = [
        { name: { contains: query, mode: 'insensitive' } },
        { description: { contains: query, mode: 'insensitive' } },
        { summary: { contains: query, mode: 'insensitive' } },
      ];
    }

    // 分类筛选
    if (categoryId) {
      where.categoryId = categoryId;
    }

    // 标签筛选
    if (tagIds && tagIds.length > 0) {
      where.tags = {
        some: {
          tagId: { in: tagIds },
        },
      };
    }

    // 特色模板筛选
    if (isFeatured !== undefined) {
      where.isFeatured = isFeatured;
    }

    // 官方模板筛选
    if (isOfficial !== undefined) {
      where.isOfficial = isOfficial;
    }

    // 用户模板筛选
    if (userId) {
      where.userId = userId;
    }

    // 排序
    const orderBy: Prisma.TemplateOrderByWithRelationInput = {};
    if (sortBy === 'rating') {
      orderBy.ratingSum = sortOrder;
    } else {
      orderBy[sortBy] = sortOrder;
    }

    // 查询总数
    const total = await prisma.template.count({ where });

    // 查询模板列表
    const prismaTemplates = await prisma.template.findMany({
      where,
      orderBy,
      skip: (page - 1) * limit,
      take: limit,
      include: {
        user: {
          select: {
            id: true,
            nickname: true,
            avatar: true,
          },
        },
        category: true,
        tags: {
          include: {
            tag: true,
          },
        },
        favorites: currentUserId ? {
          where: { userId: currentUserId },
        } : false,
        ratings: currentUserId ? {
          where: { userId: currentUserId },
        } : false,
      },
    });

    const templates = prismaTemplates.map(t => mapPrismaTemplate(t, currentUserId));

    return {
      templates,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * 获取模板详情
   */
  async getTemplateById(id: string, currentUserId?: string): Promise<Template | null> {
    const prismaTemplate = await prisma.template.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            nickname: true,
            avatar: true,
          },
        },
        category: true,
        tags: {
          include: {
            tag: true,
          },
        },
        favorites: currentUserId ? {
          where: { userId: currentUserId },
        } : false,
        ratings: currentUserId ? {
          where: { userId: currentUserId },
        } : false,
      },
    });

    if (!prismaTemplate) {
      return null;
    }

    // 增加浏览次数
    await prisma.template.update({
      where: { id },
      data: { viewCount: { increment: 1 } },
    });

    return mapPrismaTemplate(prismaTemplate, currentUserId);
  }

  /**
   * 根据slug获取模板
   */
  async getTemplateBySlug(slug: string, currentUserId?: string): Promise<Template | null> {
    const prismaTemplate = await prisma.template.findUnique({
      where: { slug },
      include: {
        user: {
          select: {
            id: true,
            nickname: true,
            avatar: true,
          },
        },
        category: true,
        tags: {
          include: {
            tag: true,
          },
        },
        favorites: currentUserId ? {
          where: { userId: currentUserId },
        } : false,
        ratings: currentUserId ? {
          where: { userId: currentUserId },
        } : false,
      },
    });

    if (!prismaTemplate) {
      return null;
    }

    // 增加浏览次数
    await prisma.template.update({
      where: { id: prismaTemplate.id },
      data: { viewCount: { increment: 1 } },
    });

    return mapPrismaTemplate(prismaTemplate, currentUserId);
  }

  /**
   * 创建模板
   */
  async createTemplate(
    userId: string,
    data: CreateTemplateDTO,
    fileInfo: { url: string; size: number; type: string }
  ): Promise<Template> {
    const slug = await generateUniqueSlug(data.name);

    const prismaTemplate = await prisma.template.create({
      data: {
        id: uuidv4(),
        userId,
        categoryId: data.categoryId,
        name: data.name,
        slug,
        description: data.description,
        summary: data.summary,
        fileUrl: fileInfo.url,
        fileSize: fileInfo.size,
        fileType: fileInfo.type,
        content: data.content,
        structure: data.structure ? JSON.stringify(data.structure) : null,
        variables: data.variables ? JSON.stringify(data.variables) : null,
        version: data.version || '1.0.0',
        language: data.language || 'zh',
        license: data.license || 'MIT',
        authorName: data.authorName,
        authorUrl: data.authorUrl,
        isPublic: data.isPublic ?? false,
        status: TemplateMarketStatus.PENDING,
        tags: data.tagIds ? {
          create: data.tagIds.map(tagId => ({
            id: uuidv4(),
            tagId,
          })),
        } : undefined,
      },
      include: {
        user: {
          select: {
            id: true,
            nickname: true,
            avatar: true,
          },
        },
        category: true,
        tags: {
          include: {
            tag: true,
          },
        },
      },
    });

    return mapPrismaTemplate(prismaTemplate, userId);
  }

  /**
   * 更新模板
   */
  async updateTemplate(
    id: string,
    userId: string,
    data: UpdateTemplateDTO,
    isAdmin = false
  ): Promise<Template> {
    const existingTemplate = await prisma.template.findUnique({
      where: { id },
    });

    if (!existingTemplate) {
      throw new Error('Template not found');
    }

    // 检查权限
    if (existingTemplate.userId !== userId && !isAdmin) {
      throw new Error('Permission denied');
    }

    // 更新标签
    let tagUpdateData = {};
    if (data.tagIds !== undefined) {
      tagUpdateData = {
        tags: {
          deleteMany: {},
          create: data.tagIds.map(tagId => ({
            id: uuidv4(),
            tagId,
          })),
        },
      };
    }

    const prismaTemplate = await prisma.template.update({
      where: { id },
      data: {
        name: data.name,
        description: data.description,
        summary: data.summary,
        categoryId: data.categoryId,
        content: data.content,
        structure: data.structure ? JSON.stringify(data.structure) : undefined,
        variables: data.variables ? JSON.stringify(data.variables) : undefined,
        version: data.version,
        language: data.language,
        license: data.license,
        authorName: data.authorName,
        authorUrl: data.authorUrl,
        isPublic: data.isPublic,
        status: data.status,
        ...tagUpdateData,
      },
      include: {
        user: {
          select: {
            id: true,
            nickname: true,
            avatar: true,
          },
        },
        category: true,
        tags: {
          include: {
            tag: true,
          },
        },
      },
    });

    return mapPrismaTemplate(prismaTemplate, userId);
  }

  /**
   * 删除模板
   */
  async deleteTemplate(id: string, userId: string, isAdmin = false): Promise<void> {
    const existingTemplate = await prisma.template.findUnique({
      where: { id },
    });

    if (!existingTemplate) {
      throw new Error('Template not found');
    }

    if (existingTemplate.userId !== userId && !isAdmin) {
      throw new Error('Permission denied');
    }

    await prisma.template.delete({
      where: { id },
    });
  }

  /**
   * 审核模板
   */
  async reviewTemplate(
    id: string,
    reviewerId: string,
    status: TemplateMarketStatus,
    comment?: string
  ): Promise<Template> {
    const prismaTemplate = await prisma.template.update({
      where: { id },
      data: {
        status,
        reviewedBy: reviewerId,
        reviewedAt: new Date(),
        reviewComment: comment,
        publishedAt: status === TemplateMarketStatus.APPROVED ? new Date() : null,
      },
      include: {
        user: {
          select: {
            id: true,
            nickname: true,
            avatar: true,
          },
        },
        category: true,
        tags: {
          include: {
            tag: true,
          },
        },
      },
    });

    return mapPrismaTemplate(prismaTemplate);
  }

  /**
   * 下载模板
   */
  async downloadTemplate(
    templateId: string,
    userId?: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<{ url: string; fileName: string }> {
    const template = await prisma.template.findUnique({
      where: { id: templateId },
    });

    if (!template) {
      throw new Error('Template not found');
    }

    if (template.status !== TemplateMarketStatus.APPROVED && template.userId !== userId) {
      throw new Error('Template not available');
    }

    // 记录下载
    await prisma.templateDownload.create({
      data: {
        id: uuidv4(),
        templateId,
        userId,
        ipAddress,
        userAgent,
        source: 'market',
      },
    });

    // 增加下载计数
    await prisma.template.update({
      where: { id: templateId },
      data: { downloadCount: { increment: 1 } },
    });

    return {
      url: template.fileUrl,
      fileName: `${template.slug}.${template.fileType}`,
    };
  }

  /**
   * 收藏/取消收藏模板
   */
  async toggleFavorite(templateId: string, userId: string): Promise<{ isFavorited: boolean }> {
    const existingFavorite = await prisma.templateFavorite.findUnique({
      where: {
        userId_templateId: {
          userId,
          templateId,
        },
      },
    });

    if (existingFavorite) {
      // 取消收藏
      await prisma.templateFavorite.delete({
        where: { id: existingFavorite.id },
      });

      await prisma.template.update({
        where: { id: templateId },
        data: { favoriteCount: { decrement: 1 } },
      });

      return { isFavorited: false };
    } else {
      // 添加收藏
      await prisma.templateFavorite.create({
        data: {
          id: uuidv4(),
          userId,
          templateId,
        },
      });

      await prisma.template.update({
        where: { id: templateId },
        data: { favoriteCount: { increment: 1 } },
      });

      return { isFavorited: true };
    }
  }

  /**
   * 获取用户收藏的模板
   */
  async getUserFavorites(userId: string, page = 1, limit = 20): Promise<TemplateSearchResult> {
    const where: Prisma.TemplateFavoriteWhereInput = {
      userId,
    };

    const total = await prisma.templateFavorite.count({ where });

    const favorites = await prisma.templateFavorite.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
      include: {
        template: {
          include: {
            user: {
              select: {
                id: true,
                nickname: true,
                avatar: true,
              },
            },
            category: true,
            tags: {
              include: {
                tag: true,
              },
            },
          },
        },
      },
    });

    const templates = favorites.map(f => mapPrismaTemplate(f.template, userId));

    return {
      templates,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * 评分模板
   */
  async rateTemplate(
    templateId: string,
    userId: string,
    data: RateTemplateDTO
  ): Promise<TemplateRating> {
    const existingRating = await prisma.templateRating.findUnique({
      where: {
        userId_templateId: {
          userId,
          templateId,
        },
      },
    });

    let prismaRating;
    if (existingRating) {
      // 更新评分
      const ratingDiff = data.rating - existingRating.rating;
      prismaRating = await prisma.templateRating.update({
        where: { id: existingRating.id },
        data: {
          rating: data.rating,
          comment: data.comment,
        },
      });

      await prisma.template.update({
        where: { id: templateId },
        data: {
          ratingSum: { increment: ratingDiff },
        },
      });
    } else {
      // 创建评分
      prismaRating = await prisma.templateRating.create({
        data: {
          id: uuidv4(),
          userId,
          templateId,
          rating: data.rating,
          comment: data.comment,
        },
      });

      await prisma.template.update({
        where: { id: templateId },
        data: {
          ratingSum: { increment: data.rating },
          ratingCount: { increment: 1 },
        },
      });
    }

    return {
      id: prismaRating.id,
      userId: prismaRating.userId,
      templateId: prismaRating.templateId,
      rating: prismaRating.rating,
      comment: prismaRating.comment,
      createdAt: prismaRating.createdAt,
      updatedAt: prismaRating.updatedAt,
    };
  }

  /**
   * 获取模板评分列表
   */
  async getTemplateRatings(
    templateId: string,
    page = 1,
    limit = 20
  ): Promise<{ ratings: TemplateRating[]; total: number; average: number }> {
    const where: Prisma.TemplateRatingWhereInput = {
      templateId,
    };

    const total = await prisma.templateRating.count({ where });
    const template = await prisma.template.findUnique({
      where: { id: templateId },
      select: { ratingSum: true, ratingCount: true },
    });

    const ratings = await prisma.templateRating.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
      include: {
        user: {
          select: {
            id: true,
            nickname: true,
            avatar: true,
          },
        },
      },
    });

    const average = template && template.ratingCount > 0
      ? template.ratingSum / template.ratingCount
      : 0;

    return {
      ratings: ratings.map(r => ({
        id: r.id,
        userId: r.userId,
        templateId: r.templateId,
        rating: r.rating,
        comment: r.comment,
        createdAt: r.createdAt,
        updatedAt: r.updatedAt,
        user: r.user ? {
          id: r.user.id,
          nickname: r.user.nickname,
          avatar: r.user.avatar,
        } : undefined,
      })),
      total,
      average: Math.round(average * 10) / 10,
    };
  }

  /**
   * 应用模板
   */
  async applyTemplate(
    templateId: string,
    userId: string,
    data: ApplyTemplateDTO
  ): Promise<TemplateApplication> {
    const prismaApplication = await prisma.templateApplication.create({
      data: {
        id: uuidv4(),
        userId,
        templateId,
        targetType: data.targetType,
        targetId: data.targetId,
        targetTitle: data.targetTitle,
        variables: data.variables ? JSON.stringify(data.variables) : null,
      },
    });

    return {
      id: prismaApplication.id,
      userId: prismaApplication.userId,
      templateId: prismaApplication.templateId,
      targetType: prismaApplication.targetType,
      targetId: prismaApplication.targetId,
      targetTitle: prismaApplication.targetTitle,
      variables: data.variables,
      createdAt: prismaApplication.createdAt,
    };
  }

  /**
   * 获取用户应用的模板历史
   */
  async getUserApplications(
    userId: string,
    page = 1,
    limit = 20
  ): Promise<{ applications: TemplateApplication[]; total: number }> {
    const where: Prisma.TemplateApplicationWhereInput = {
      userId,
    };

    const total = await prisma.templateApplication.count({ where });

    const applications = await prisma.templateApplication.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return {
      applications: applications.map(a => ({
        id: a.id,
        userId: a.userId,
        templateId: a.templateId,
        targetType: a.targetType,
        targetId: a.targetId,
        targetTitle: a.targetTitle,
        variables: a.variables ? JSON.parse(a.variables) : undefined,
        createdAt: a.createdAt,
      })),
      total,
    };
  }

  /**
   * 获取推荐模板
   */
  async getFeaturedTemplates(limit = 10, currentUserId?: string): Promise<Template[]> {
    const prismaTemplates = await prisma.template.findMany({
      where: {
        status: TemplateMarketStatus.APPROVED,
        isPublic: true,
        isFeatured: true,
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
      include: {
        user: {
          select: {
            id: true,
            nickname: true,
            avatar: true,
          },
        },
        category: true,
        tags: {
          include: {
            tag: true,
          },
        },
        favorites: currentUserId ? {
          where: { userId: currentUserId },
        } : false,
      },
    });

    return prismaTemplates.map(t => mapPrismaTemplate(t, currentUserId));
  }

  /**
   * 获取热门模板
   */
  async getPopularTemplates(limit = 10, currentUserId?: string): Promise<Template[]> {
    const prismaTemplates = await prisma.template.findMany({
      where: {
        status: TemplateMarketStatus.APPROVED,
        isPublic: true,
      },
      orderBy: { downloadCount: 'desc' },
      take: limit,
      include: {
        user: {
          select: {
            id: true,
            nickname: true,
            avatar: true,
          },
        },
        category: true,
        tags: {
          include: {
            tag: true,
          },
        },
        favorites: currentUserId ? {
          where: { userId: currentUserId },
        } : false,
      },
    });

    return prismaTemplates.map(t => mapPrismaTemplate(t, currentUserId));
  }

  /**
   * 获取最新模板
   */
  async getNewTemplates(limit = 10, currentUserId?: string): Promise<Template[]> {
    const prismaTemplates = await prisma.template.findMany({
      where: {
        status: TemplateMarketStatus.APPROVED,
        isPublic: true,
      },
      orderBy: { publishedAt: 'desc' },
      take: limit,
      include: {
        user: {
          select: {
            id: true,
            nickname: true,
            avatar: true,
          },
        },
        category: true,
        tags: {
          include: {
            tag: true,
          },
        },
        favorites: currentUserId ? {
          where: { userId: currentUserId },
        } : false,
      },
    });

    return prismaTemplates.map(t => mapPrismaTemplate(t, currentUserId));
  }

  /**
   * 获取模板统计
   */
  async getStatistics(): Promise<TemplateStatistics> {
    const [
      totalTemplates,
      totalDownloads,
      totalFavorites,
      totalViews,
      newTemplatesThisMonth,
      popularTemplates,
      trendingTemplates,
    ] = await Promise.all([
      prisma.template.count({
        where: { status: TemplateMarketStatus.APPROVED, isPublic: true },
      }),
      prisma.template.aggregate({
        where: { status: TemplateMarketStatus.APPROVED, isPublic: true },
        _sum: { downloadCount: true },
      }),
      prisma.template.aggregate({
        where: { status: TemplateMarketStatus.APPROVED, isPublic: true },
        _sum: { favoriteCount: true },
      }),
      prisma.template.aggregate({
        where: { status: TemplateMarketStatus.APPROVED, isPublic: true },
        _sum: { viewCount: true },
      }),
      prisma.template.count({
        where: {
          status: TemplateMarketStatus.APPROVED,
          isPublic: true,
          createdAt: {
            gte: new Date(new Date().setMonth(new Date().getMonth() - 1)),
          },
        },
      }),
      prisma.template.findMany({
        where: { status: TemplateMarketStatus.APPROVED, isPublic: true },
        orderBy: { downloadCount: 'desc' },
        take: 6,
        include: {
          user: {
            select: {
              id: true,
              nickname: true,
              avatar: true,
            },
          },
          category: true,
          tags: {
            include: {
              tag: true,
            },
          },
        },
      }),
      prisma.template.findMany({
        where: {
          status: TemplateMarketStatus.APPROVED,
          isPublic: true,
          createdAt: {
            gte: new Date(new Date().setDate(new Date().getDate() - 7)),
          },
        },
        orderBy: { viewCount: 'desc' },
        take: 6,
        include: {
          user: {
            select: {
              id: true,
              nickname: true,
              avatar: true,
            },
          },
          category: true,
          tags: {
            include: {
              tag: true,
            },
          },
        },
      }),
    ]);

    return {
      totalTemplates,
      totalDownloads: totalDownloads._sum.downloadCount || 0,
      totalFavorites: totalFavorites._sum.favoriteCount || 0,
      totalViews: totalViews._sum.viewCount || 0,
      newTemplatesThisMonth,
      popularTemplates: popularTemplates.map(t => mapPrismaTemplate(t)),
      trendingTemplates: trendingTemplates.map(t => mapPrismaTemplate(t)),
    };
  }

  /**
   * 获取用户模板统计
   */
  async getUserStatistics(userId: string): Promise<UserTemplateStatistics> {
    const [
      uploadedTemplates,
      totalDownloads,
      totalFavorites,
      ratingStats,
      recentUploads,
    ] = await Promise.all([
      prisma.template.count({
        where: { userId, status: { not: TemplateMarketStatus.DELETED } },
      }),
      prisma.template.aggregate({
        where: { userId, status: { not: TemplateMarketStatus.DELETED } },
        _sum: { downloadCount: true },
      }),
      prisma.template.aggregate({
        where: { userId, status: { not: TemplateMarketStatus.DELETED } },
        _sum: { favoriteCount: true },
      }),
      prisma.template.aggregate({
        where: { userId, status: { not: TemplateMarketStatus.DELETED } },
        _sum: { ratingSum: true, ratingCount: true },
      }),
      prisma.template.findMany({
        where: { userId, status: { not: TemplateMarketStatus.DELETED } },
        orderBy: { createdAt: 'desc' },
        take: 5,
        include: {
          category: true,
          tags: {
            include: {
              tag: true,
            },
          },
        },
      }),
    ]);

    const averageRating = ratingStats._sum.ratingCount && ratingStats._sum.ratingCount > 0
      ? (ratingStats._sum.ratingSum || 0) / ratingStats._sum.ratingCount
      : 0;

    return {
      uploadedTemplates,
      totalDownloads: totalDownloads._sum.downloadCount || 0,
      totalFavorites: totalFavorites._sum.favoriteCount || 0,
      averageRating: Math.round(averageRating * 10) / 10,
      recentUploads: recentUploads.map(t => mapPrismaTemplate(t, userId)),
    };
  }

  /**
   * 更新模板缩略图
   */
  async updateThumbnail(id: string, userId: string, thumbnailUrl: string): Promise<Template> {
    const existingTemplate = await prisma.template.findUnique({
      where: { id },
    });

    if (!existingTemplate) {
      throw new Error('Template not found');
    }

    if (existingTemplate.userId !== userId) {
      throw new Error('Permission denied');
    }

    const prismaTemplate = await prisma.template.update({
      where: { id },
      data: { thumbnail: thumbnailUrl },
      include: {
        user: {
          select: {
            id: true,
            nickname: true,
            avatar: true,
          },
        },
        category: true,
        tags: {
          include: {
            tag: true,
          },
        },
      },
    });

    return mapPrismaTemplate(prismaTemplate, userId);
  }

  /**
   * 更新模板预览图
   */
  async updatePreviewImages(
    id: string,
    userId: string,
    previewImages: string[]
  ): Promise<Template> {
    const existingTemplate = await prisma.template.findUnique({
      where: { id },
    });

    if (!existingTemplate) {
      throw new Error('Template not found');
    }

    if (existingTemplate.userId !== userId) {
      throw new Error('Permission denied');
    }

    const prismaTemplate = await prisma.template.update({
      where: { id },
      data: { previewImages },
      include: {
        user: {
          select: {
            id: true,
            nickname: true,
            avatar: true,
          },
        },
        category: true,
        tags: {
          include: {
            tag: true,
          },
        },
      },
    });

    return mapPrismaTemplate(prismaTemplate, userId);
  }
}

export const templateService = new TemplateService();
