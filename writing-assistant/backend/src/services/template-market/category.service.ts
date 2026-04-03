/**
 * 模板分类服务
 */
import { PrismaClient, Prisma } from '@prisma/client';
import { v4 as uuidv4 } from 'uuid';
import { slugify } from '../../utils';
import {
  TemplateCategory,
  CreateCategoryDTO,
  UpdateCategoryDTO,
} from './types';

const prisma = new PrismaClient();

// 生成唯一slug
async function generateUniqueSlug(name: string, existingId?: string): Promise<string> {
  let slug = slugify(name);
  let counter = 1;
  let uniqueSlug = slug;

  while (true) {
    const existing = await prisma.templateCategory.findUnique({
      where: { slug: uniqueSlug },
    });

    if (!existing || (existingId && existing.id === existingId)) {
      return uniqueSlug;
    }

    uniqueSlug = `${slug}-${counter}`;
    counter++;
  }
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

/**
 * 分类服务类
 */
export class CategoryService {
  /**
   * 获取所有分类（树形结构）
   */
  async getAllCategories(includeInactive = false): Promise<TemplateCategory[]> {
    const where: Prisma.TemplateCategoryWhereInput = includeInactive
      ? {}
      : { isActive: true };

    const categories = await prisma.templateCategory.findMany({
      where: { ...where, parentId: null },
      orderBy: { sortOrder: 'asc' },
      include: {
        children: {
          orderBy: { sortOrder: 'asc' },
          include: {
            _count: {
              select: { templates: true },
            },
          },
        },
        _count: {
          select: { templates: true },
        },
      },
    });

    return categories.map(mapPrismaCategory);
  }

  /**
   * 获取分类列表（扁平结构）
   */
  async getCategoryList(
    includeInactive = false,
    page = 1,
    limit = 50
  ): Promise<{ categories: TemplateCategory[]; total: number }> {
    const where: Prisma.TemplateCategoryWhereInput = includeInactive
      ? {}
      : { isActive: true };

    const [categories, total] = await Promise.all([
      prisma.templateCategory.findMany({
        where,
        orderBy: [{ parentId: 'asc' }, { sortOrder: 'asc' }],
        skip: (page - 1) * limit,
        take: limit,
        include: {
          _count: {
            select: { templates: true },
          },
        },
      }),
      prisma.templateCategory.count({ where }),
    ]);

    return {
      categories: categories.map(mapPrismaCategory),
      total,
    };
  }

  /**
   * 根据ID获取分类
   */
  async getCategoryById(id: string): Promise<TemplateCategory | null> {
    const category = await prisma.templateCategory.findUnique({
      where: { id },
      include: {
        parent: true,
        children: {
          orderBy: { sortOrder: 'asc' },
          include: {
            _count: {
              select: { templates: true },
            },
          },
        },
        _count: {
          select: { templates: true },
        },
      },
    });

    if (!category) {
      return null;
    }

    return mapPrismaCategory(category);
  }

  /**
   * 根据slug获取分类
   */
  async getCategoryBySlug(slug: string): Promise<TemplateCategory | null> {
    const category = await prisma.templateCategory.findUnique({
      where: { slug },
      include: {
        parent: true,
        children: {
          orderBy: { sortOrder: 'asc' },
          include: {
            _count: {
              select: { templates: true },
            },
          },
        },
        _count: {
          select: { templates: true },
        },
      },
    });

    if (!category) {
      return null;
    }

    return mapPrismaCategory(category);
  }

  /**
   * 创建分类
   */
  async createCategory(data: CreateCategoryDTO): Promise<TemplateCategory> {
    const slug = await generateUniqueSlug(data.name);

    const category = await prisma.templateCategory.create({
      data: {
        id: uuidv4(),
        name: data.name,
        slug,
        description: data.description,
        icon: data.icon,
        color: data.color,
        parentId: data.parentId,
        sortOrder: data.sortOrder ?? 0,
      },
      include: {
        _count: {
          select: { templates: true },
        },
      },
    });

    return mapPrismaCategory(category);
  }

  /**
   * 更新分类
   */
  async updateCategory(id: string, data: UpdateCategoryDTO): Promise<TemplateCategory> {
    const existingCategory = await prisma.templateCategory.findUnique({
      where: { id },
    });

    if (!existingCategory) {
      throw new Error('Category not found');
    }

    // 如果更新了名称，需要更新slug
    let slug = existingCategory.slug;
    if (data.name && data.name !== existingCategory.name) {
      slug = await generateUniqueSlug(data.name, id);
    }

    // 检查循环引用
    if (data.parentId && data.parentId === id) {
      throw new Error('Category cannot be its own parent');
    }

    if (data.parentId) {
      const isDescendant = await this.isDescendant(id, data.parentId);
      if (isDescendant) {
        throw new Error('Cannot set a descendant as parent');
      }
    }

    const category = await prisma.templateCategory.update({
      where: { id },
      data: {
        name: data.name,
        slug: data.slug || slug,
        description: data.description,
        icon: data.icon,
        color: data.color,
        parentId: data.parentId,
        sortOrder: data.sortOrder,
        isActive: data.isActive,
      },
      include: {
        _count: {
          select: { templates: true },
        },
      },
    });

    return mapPrismaCategory(category);
  }

  /**
   * 删除分类
   */
  async deleteCategory(id: string): Promise<void> {
    const category = await prisma.templateCategory.findUnique({
      where: { id },
      include: {
        _count: {
          select: { templates: true, children: true },
        },
      },
    });

    if (!category) {
      throw new Error('Category not found');
    }

    if (category._count.templates > 0) {
      throw new Error('Cannot delete category with templates');
    }

    if (category._count.children > 0) {
      throw new Error('Cannot delete category with subcategories');
    }

    await prisma.templateCategory.delete({
      where: { id },
    });
  }

  /**
   * 检查target是否是source的后代
   */
  private async isDescendant(sourceId: string, targetId: string): Promise<boolean> {
    const category = await prisma.templateCategory.findUnique({
      where: { id: targetId },
    });

    if (!category || !category.parentId) {
      return false;
    }

    if (category.parentId === sourceId) {
      return true;
    }

    return this.isDescendant(sourceId, category.parentId);
  }

  /**
   * 获取分类路径
   */
  async getCategoryPath(id: string): Promise<TemplateCategory[]> {
    const path: TemplateCategory[] = [];
    let currentId: string | null = id;

    while (currentId) {
      const category = await prisma.templateCategory.findUnique({
        where: { id: currentId },
      });

      if (!category) {
        break;
      }

      path.unshift({
        id: category.id,
        name: category.name,
        slug: category.slug,
        description: category.description,
        icon: category.icon,
        color: category.color,
        parentId: category.parentId,
        sortOrder: category.sortOrder,
        isActive: category.isActive,
        createdAt: category.createdAt,
        updatedAt: category.updatedAt,
      });

      currentId = category.parentId;
    }

    return path;
  }

  /**
   * 批量更新分类排序
   */
  async updateSortOrder(orders: { id: string; sortOrder: number }[]): Promise<void> {
    await prisma.$transaction(
      orders.map(({ id, sortOrder }) =>
        prisma.templateCategory.update({
          where: { id },
          data: { sortOrder },
        })
      )
    );
  }
}

export const categoryService = new CategoryService();
