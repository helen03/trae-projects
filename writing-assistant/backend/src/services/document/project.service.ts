/**
 * 项目服务 - 管理用户的写作项目
 */

import { PrismaClient, Project, ProjectStatus, Prisma } from '@prisma/client';
import { NotFoundError, ConflictError, ValidationError } from '../../utils/errors';
import { createLogger } from '../../utils/logger';
import {
  CreateProjectInput,
  UpdateProjectInput,
  ProjectQueryParams,
  ProjectWithStats,
  PaginatedResult,
  projectSelect,
} from './types';

const logger = createLogger('ProjectService');

export class ProjectService {
  constructor(private prisma: PrismaClient) {}

  /**
   * 创建新项目
   */
  async createProject(userId: string, input: CreateProjectInput): Promise<Project> {
    const { name, description, coverImage } = input;

    // 检查项目名称是否已存在（同一用户下）
    const existingProject = await this.prisma.project.findFirst({
      where: {
        userId,
        name,
        deletedAt: null,
      },
    });

    if (existingProject) {
      throw new ConflictError('项目名称已存在');
    }

    const project = await this.prisma.project.create({
      data: {
        userId,
        name,
        description,
        coverImage,
        status: ProjectStatus.ACTIVE,
      },
      select: projectSelect,
    });

    logger.info(`Project created: ${project.id} by user: ${userId}`);
    return project;
  }

  /**
   * 获取项目详情
   */
  async getProject(userId: string, projectId: string): Promise<ProjectWithStats> {
    const project = await this.prisma.project.findFirst({
      where: {
        id: projectId,
        userId,
        deletedAt: null,
      },
      select: {
        ...projectSelect,
        _count: {
          select: {
            documents: {
              where: { deletedAt: null },
            },
            folders: {
              where: { deletedAt: null },
            },
          },
        },
        documents: {
          where: { deletedAt: null },
          select: { wordCount: true },
        },
      },
    });

    if (!project) {
      throw new NotFoundError('项目');
    }

    const totalWordCount = project.documents.reduce((sum, doc) => sum + doc.wordCount, 0);

    return {
      ...project,
      documentCount: project._count.documents,
      folderCount: project._count.folders,
      totalWordCount,
    };
  }

  /**
   * 获取项目列表
   */
  async getProjects(
    userId: string,
    params: ProjectQueryParams = {}
  ): Promise<PaginatedResult<ProjectWithStats>> {
    const {
      page = 1,
      limit = 20,
      status = 'ALL',
      search,
      sortBy = 'updatedAt',
      sortOrder = 'desc',
    } = params;

    const where: Prisma.ProjectWhereInput = {
      userId,
      deletedAt: null,
    };

    // 状态筛选
    if (status !== 'ALL') {
      where.status = status as ProjectStatus;
    }

    // 搜索筛选
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    // 排序配置
    const orderBy: Prisma.ProjectOrderByWithRelationInput = {};
    if (sortBy === 'name') {
      orderBy.name = sortOrder;
    } else if (sortBy === 'createdAt') {
      orderBy.createdAt = sortOrder;
    } else {
      orderBy.updatedAt = sortOrder;
    }

    // 查询总数
    const total = await this.prisma.project.count({ where });

    // 查询项目列表
    const projects = await this.prisma.project.findMany({
      where,
      orderBy,
      skip: (page - 1) * limit,
      take: limit,
      select: {
        ...projectSelect,
        _count: {
          select: {
            documents: {
              where: { deletedAt: null },
            },
            folders: {
              where: { deletedAt: null },
            },
          },
        },
        documents: {
          where: { deletedAt: null },
          select: { wordCount: true },
        },
      },
    });

    const items: ProjectWithStats[] = projects.map((project) => {
      const totalWordCount = project.documents.reduce((sum, doc) => sum + doc.wordCount, 0);
      return {
        ...project,
        documentCount: project._count.documents,
        folderCount: project._count.folders,
        totalWordCount,
      };
    });

    return {
      items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * 更新项目
   */
  async updateProject(
    userId: string,
    projectId: string,
    input: UpdateProjectInput
  ): Promise<Project> {
    const { name, description, coverImage, status } = input;

    // 检查项目是否存在
    const existingProject = await this.prisma.project.findFirst({
      where: {
        id: projectId,
        userId,
        deletedAt: null,
      },
    });

    if (!existingProject) {
      throw new NotFoundError('项目');
    }

    // 如果更新名称，检查是否与其他项目冲突
    if (name && name !== existingProject.name) {
      const duplicateProject = await this.prisma.project.findFirst({
        where: {
          userId,
          name,
          deletedAt: null,
          id: { not: projectId },
        },
      });

      if (duplicateProject) {
        throw new ConflictError('项目名称已存在');
      }
    }

    const project = await this.prisma.project.update({
      where: { id: projectId },
      data: {
        ...(name !== undefined && { name }),
        ...(description !== undefined && { description }),
        ...(coverImage !== undefined && { coverImage }),
        ...(status !== undefined && { status: status as ProjectStatus }),
      },
      select: projectSelect,
    });

    logger.info(`Project updated: ${projectId} by user: ${userId}`);
    return project;
  }

  /**
   * 软删除项目（移动到回收站）
   */
  async deleteProject(userId: string, projectId: string): Promise<void> {
    const project = await this.prisma.project.findFirst({
      where: {
        id: projectId,
        userId,
        deletedAt: null,
      },
      include: {
        documents: {
          where: { deletedAt: null },
        },
        folders: {
          where: { deletedAt: null },
        },
      },
    });

    if (!project) {
      throw new NotFoundError('项目');
    }

    // 开始事务处理
    await this.prisma.$transaction(async (tx) => {
      const now = new Date();
      const expiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000); // 30天后过期

      // 1. 将项目添加到回收站
      await tx.recycleBin.create({
        data: {
          userId,
          itemType: 'PROJECT',
          itemId: projectId,
          itemData: JSON.stringify(project),
          originalPath: project.name,
          deletedAt: now,
          expiresAt,
        },
      });

      // 2. 软删除项目下的所有文档
      if (project.documents.length > 0) {
        await tx.document.updateMany({
          where: {
            projectId,
            deletedAt: null,
          },
          data: {
            deletedAt: now,
          },
        });
      }

      // 3. 软删除项目下的所有文件夹
      if (project.folders.length > 0) {
        await tx.folder.updateMany({
          where: {
            projectId,
            deletedAt: null,
          },
          data: {
            deletedAt: now,
          },
        });
      }

      // 4. 软删除项目本身
      await tx.project.update({
        where: { id: projectId },
        data: {
          deletedAt: now,
          status: ProjectStatus.DELETED,
        },
      });
    });

    logger.info(`Project deleted (soft): ${projectId} by user: ${userId}`);
  }

  /**
   * 归档项目
   */
  async archiveProject(userId: string, projectId: string): Promise<Project> {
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

    const updatedProject = await this.prisma.project.update({
      where: { id: projectId },
      data: {
        status: ProjectStatus.ARCHIVED,
      },
      select: projectSelect,
    });

    logger.info(`Project archived: ${projectId} by user: ${userId}`);
    return updatedProject;
  }

  /**
   * 恢复归档项目
   */
  async unarchiveProject(userId: string, projectId: string): Promise<Project> {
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

    const updatedProject = await this.prisma.project.update({
      where: { id: projectId },
      data: {
        status: ProjectStatus.ACTIVE,
      },
      select: projectSelect,
    });

    logger.info(`Project unarchived: ${projectId} by user: ${userId}`);
    return updatedProject;
  }

  /**
   * 获取所有项目ID（用于权限检查）
   */
  async getProjectIds(userId: string): Promise<string[]> {
    const projects = await this.prisma.project.findMany({
      where: {
        userId,
        deletedAt: null,
      },
      select: { id: true },
    });

    return projects.map((p) => p.id);
  }

  /**
   * 检查项目是否存在且属于指定用户
   */
  async validateProjectOwnership(userId: string, projectId: string): Promise<boolean> {
    const project = await this.prisma.project.findFirst({
      where: {
        id: projectId,
        userId,
        deletedAt: null,
      },
    });

    return !!project;
  }
}

export default ProjectService;
