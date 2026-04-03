/**
 * 模板标签服务
 */
import { PrismaClient, Prisma } from '@prisma/client';
import { v4 as uuidv4 } from 'uuid';
import { slugify } from '../../utils';
import {
  TemplateTag,
  CreateTagDTO,
} from './types';

const prisma = new PrismaClient();

// 生成唯一slug
async function generateUniqueSlug(name: string, existingId?: string): Promise<string> {
  let slug = slugify(name);
  let counter = 1;
  let uniqueSlug = slug;

  while (true) {
    const existing = await prisma.templateTag.findUnique({
      where: { slug: uniqueSlug },
    });

    if (!existing || (existingId && existing.id === existingId)) {
      return uniqueSlug;
    }

    uniqueSlug = `${slug}-${counter}`;
    counter++;
  }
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
 * 标签服务类
 */
export class TagService {
  /**
   * 获取所有标签
   */
  async getAllTags(
    sortBy: 'name' | 'useCount' | 'createdAt' = 'useCount',
    sortOrder: 'asc' | 'desc' = 'desc',
    limit?: number
  ): Promise<TemplateTag[]> {
    const orderBy: Prisma.TemplateTagOrderByWithRelationInput = {};
    orderBy[sortBy] = sortOrder;

    const tags = await prisma.templateTag.findMany({
      orderBy,
      take: limit,
    });

    return tags.map(mapPrismaTag);
  }

  /**
   * 获取热门标签
   */
  async getPopularTags(limit = 20): Promise<TemplateTag[]> {
    const tags = await prisma.templateTag.findMany({
      orderBy: { useCount: 'desc' },
      take: limit,
    });

    return tags.map(mapPrismaTag);
  }

  /**
   * 搜索标签
   */
  async searchTags(query: string, limit = 20): Promise<TemplateTag[]> {
    const tags = await prisma.templateTag.findMany({
      where: {
        OR: [
          { name: { contains: query, mode: 'insensitive' } },
          { description: { contains: query, mode: 'insensitive' } },
        ],
      },
      orderBy: { useCount: 'desc' },
      take: limit,
    });

    return tags.map(mapPrismaTag);
  }

  /**
   * 根据ID获取标签
   */
  async getTagById(id: string): Promise<TemplateTag | null> {
    const tag = await prisma.templateTag.findUnique({
      where: { id },
    });

    if (!tag) {
      return null;
    }

    return mapPrismaTag(tag);
  }

  /**
   * 根据slug获取标签
   */
  async getTagBySlug(slug: string): Promise<TemplateTag | null> {
    const tag = await prisma.templateTag.findUnique({
      where: { slug },
    });

    if (!tag) {
      return null;
    }

    return mapPrismaTag(tag);
  }

  /**
   * 根据名称获取标签
   */
  async getTagByName(name: string): Promise<TemplateTag | null> {
    const tag = await prisma.templateTag.findUnique({
      where: { name },
    });

    if (!tag) {
      return null;
    }

    return mapPrismaTag(tag);
  }

  /**
   * 创建标签
   */
  async createTag(data: CreateTagDTO): Promise<TemplateTag> {
    const slug = await generateUniqueSlug(data.name);

    const tag = await prisma.templateTag.create({
      data: {
        id: uuidv4(),
        name: data.name,
        slug,
        description: data.description,
        color: data.color,
        icon: data.icon,
      },
    });

    return mapPrismaTag(tag);
  }

  /**
   * 获取或创建标签
   */
  async getOrCreateTag(name: string): Promise<TemplateTag> {
    const existingTag = await this.getTagByName(name);
    if (existingTag) {
      return existingTag;
    }

    return this.createTag({
      name,
      slug: slugify(name),
    });
  }

  /**
   * 批量获取或创建标签
   */
  async getOrCreateTags(names: string[]): Promise<TemplateTag[]> {
    const tags: TemplateTag[] = [];

    for (const name of names) {
      const tag = await this.getOrCreateTag(name);
      tags.push(tag);
    }

    return tags;
  }

  /**
   * 更新标签
   */
  async updateTag(
    id: string,
    data: Partial<CreateTagDTO>
  ): Promise<TemplateTag> {
    const existingTag = await prisma.templateTag.findUnique({
      where: { id },
    });

    if (!existingTag) {
      throw new Error('Tag not found');
    }

    // 如果更新了名称，需要更新slug
    let slug = existingTag.slug;
    if (data.name && data.name !== existingTag.name) {
      slug = await generateUniqueSlug(data.name, id);
    }

    const tag = await prisma.templateTag.update({
      where: { id },
      data: {
        name: data.name,
        slug: data.slug || slug,
        description: data.description,
        color: data.color,
        icon: data.icon,
      },
    });

    return mapPrismaTag(tag);
  }

  /**
   * 删除标签
   */
  async deleteTag(id: string): Promise<void> {
    const tag = await prisma.templateTag.findUnique({
      where: { id },
      include: {
        _count: {
          select: { templates: true },
        },
      },
    });

    if (!tag) {
      throw new Error('Tag not found');
    }

    if (tag._count.templates > 0) {
      throw new Error('Cannot delete tag with templates');
    }

    await prisma.templateTag.delete({
      where: { id },
    });
  }

  /**
   * 增加标签使用计数
   */
  async incrementUseCount(id: string): Promise<void> {
    await prisma.templateTag.update({
      where: { id },
      data: { useCount: { increment: 1 } },
    });
  }

  /**
   * 减少标签使用计数
   */
  async decrementUseCount(id: string): Promise<void> {
    await prisma.templateTag.update({
      where: { id },
      data: { useCount: { decrement: 1 } },
    });
  }

  /**
   * 获取标签云数据
   */
  async getTagCloud(limit = 50): Promise<{ tag: TemplateTag; weight: number }[]> {
    const tags = await prisma.templateTag.findMany({
      orderBy: { useCount: 'desc' },
      take: limit,
    });

    if (tags.length === 0) {
      return [];
    }

    const maxCount = Math.max(...tags.map(t => t.useCount));
    const minCount = Math.min(...tags.map(t => t.useCount));
    const range = maxCount - minCount || 1;

    return tags.map(tag => ({
      tag: mapPrismaTag(tag),
      weight: ((tag.useCount - minCount) / range) * 100,
    }));
  }

  /**
   * 合并标签
   */
  async mergeTags(sourceId: string, targetId: string): Promise<void> {
    if (sourceId === targetId) {
      throw new Error('Cannot merge tag with itself');
    }

    const [sourceTag, targetTag] = await Promise.all([
      prisma.templateTag.findUnique({
        where: { id: sourceId },
        include: { _count: { select: { templates: true } } },
      }),
      prisma.templateTag.findUnique({
        where: { id: targetId },
      }),
    ]);

    if (!sourceTag || !targetTag) {
      throw new Error('Tag not found');
    }

    // 更新所有使用源标签的模板关系
    const relations = await prisma.templateTagRelation.findMany({
      where: { tagId: sourceId },
    });

    for (const relation of relations) {
      // 检查是否已存在目标标签关系
      const existingRelation = await prisma.templateTagRelation.findUnique({
        where: {
          templateId_tagId: {
            templateId: relation.templateId,
            tagId: targetId,
          },
        },
      });

      if (existingRelation) {
        // 删除重复的源标签关系
        await prisma.templateTagRelation.delete({
          where: { id: relation.id },
        });
      } else {
        // 更新为新的标签
        await prisma.templateTagRelation.update({
          where: { id: relation.id },
          data: { tagId: targetId },
        });
      }
    }

    // 更新目标标签使用计数
    await prisma.templateTag.update({
      where: { id: targetId },
      data: { useCount: { increment: sourceTag._count.templates } },
    });

    // 删除源标签
    await prisma.templateTag.delete({
      where: { id: sourceId },
    });
  }
}

export const tagService = new TagService();
