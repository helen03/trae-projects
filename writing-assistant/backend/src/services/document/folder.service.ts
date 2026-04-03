/**
 * 文件夹服务 - 管理项目内的文件夹结构
 */

import { PrismaClient, Folder, Prisma } from '@prisma/client';
import { NotFoundError, ConflictError, ValidationError } from '../../utils/errors';
import { createLogger } from '../../utils/logger';
import {
  CreateFolderInput,
  UpdateFolderInput,
  FolderWithChildren,
  folderSelect,
} from './types';

const logger = createLogger('FolderService');

export class FolderService {
  constructor(private prisma: PrismaClient) {}

  /**
   * 创建文件夹
   */
  async createFolder(userId: string, input: CreateFolderInput): Promise<Folder> {
    const { projectId, name, parentId, sortOrder = 0 } = input;

    // 检查项目是否存在且属于当前用户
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

    // 如果指定了父文件夹，检查父文件夹是否存在
    if (parentId) {
      const parentFolder = await this.prisma.folder.findFirst({
        where: {
          id: parentId,
          projectId,
          deletedAt: null,
        },
      });

      if (!parentFolder) {
        throw new NotFoundError('父文件夹');
      }

      // 检查是否形成循环引用
      if (await this.isCircularReference(parentId, null)) {
        throw new ValidationError('不能将文件夹设置为其自身的子文件夹');
      }
    }

    // 检查同目录下是否有同名文件夹
    const existingFolder = await this.prisma.folder.findFirst({
      where: {
        projectId,
        parentId: parentId || null,
        name,
        deletedAt: null,
      },
    });

    if (existingFolder) {
      throw new ConflictError('该目录下已存在同名文件夹');
    }

    const folder = await this.prisma.folder.create({
      data: {
        projectId,
        userId,
        parentId: parentId || null,
        name,
        sortOrder,
      },
      select: folderSelect,
    });

    logger.info(`Folder created: ${folder.id} in project: ${projectId}`);
    return folder;
  }

  /**
   * 获取文件夹详情
   */
  async getFolder(userId: string, folderId: string): Promise<FolderWithChildren> {
    const folder = await this.prisma.folder.findFirst({
      where: {
        id: folderId,
        userId,
        deletedAt: null,
      },
      include: {
        children: {
          where: { deletedAt: null },
          orderBy: { sortOrder: 'asc' },
        },
        _count: {
          select: {
            documents: {
              where: { deletedAt: null },
            },
          },
        },
      },
    });

    if (!folder) {
      throw new NotFoundError('文件夹');
    }

    // 递归获取子文件夹
    const childrenWithCount: FolderWithChildren[] = await this.getChildrenWithCount(
      folder.children as Folder[]
    );

    return {
      ...folder,
      children: childrenWithCount,
      documentCount: folder._count.documents,
    };
  }

  /**
   * 递归获取子文件夹及其统计
   */
  private async getChildrenWithCount(folders: Folder[]): Promise<FolderWithChildren[]> {
    const result: FolderWithChildren[] = [];

    for (const folder of folders) {
      const folderWithChildren = await this.prisma.folder.findUnique({
        where: { id: folder.id },
        include: {
          children: {
            where: { deletedAt: null },
            orderBy: { sortOrder: 'asc' },
          },
          _count: {
            select: {
              documents: {
                where: { deletedAt: null },
              },
            },
          },
        },
      });

      if (folderWithChildren) {
        const nestedChildren = await this.getChildrenWithCount(
          folderWithChildren.children as Folder[]
        );
        result.push({
          ...folderWithChildren,
          children: nestedChildren,
          documentCount: folderWithChildren._count.documents,
        });
      }
    }

    return result;
  }

  /**
   * 获取项目的文件夹树
   */
  async getFolderTree(userId: string, projectId: string): Promise<FolderWithChildren[]> {
    // 验证项目权限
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

    // 获取顶层文件夹
    const rootFolders = await this.prisma.folder.findMany({
      where: {
        projectId,
        userId,
        parentId: null,
        deletedAt: null,
      },
      orderBy: { sortOrder: 'asc' },
    });

    return this.getChildrenWithCount(rootFolders);
  }

  /**
   * 更新文件夹
   */
  async updateFolder(
    userId: string,
    folderId: string,
    input: UpdateFolderInput
  ): Promise<Folder> {
    const { name, parentId, sortOrder } = input;

    const folder = await this.prisma.folder.findFirst({
      where: {
        id: folderId,
        userId,
        deletedAt: null,
      },
    });

    if (!folder) {
      throw new NotFoundError('文件夹');
    }

    // 如果更改了父文件夹，检查循环引用
    if (parentId !== undefined && parentId !== folder.parentId) {
      if (parentId && (await this.isCircularReference(parentId, folderId))) {
        throw new ValidationError('不能将文件夹移动到其子文件夹中');
      }

      // 检查目标位置是否有同名文件夹
      if (name || parentId !== folder.parentId) {
        const targetParentId = parentId !== undefined ? parentId : folder.parentId;
        const targetName = name || folder.name;

        const existingFolder = await this.prisma.folder.findFirst({
          where: {
            projectId: folder.projectId,
            parentId: targetParentId,
            name: targetName,
            deletedAt: null,
            id: { not: folderId },
          },
        });

        if (existingFolder) {
          throw new ConflictError('目标目录下已存在同名文件夹');
        }
      }
    } else if (name && name !== folder.name) {
      // 只改了名字，检查同名
      const existingFolder = await this.prisma.folder.findFirst({
        where: {
          projectId: folder.projectId,
          parentId: folder.parentId,
          name,
          deletedAt: null,
          id: { not: folderId },
        },
      });

      if (existingFolder) {
        throw new ConflictError('该目录下已存在同名文件夹');
      }
    }

    const updatedFolder = await this.prisma.folder.update({
      where: { id: folderId },
      data: {
        ...(name !== undefined && { name }),
        ...(parentId !== undefined && { parentId: parentId || null }),
        ...(sortOrder !== undefined && { sortOrder }),
      },
      select: folderSelect,
    });

    logger.info(`Folder updated: ${folderId}`);
    return updatedFolder;
  }

  /**
   * 删除文件夹（软删除）
   */
  async deleteFolder(userId: string, folderId: string): Promise<void> {
    const folder = await this.prisma.folder.findFirst({
      where: {
        id: folderId,
        userId,
        deletedAt: null,
      },
      include: {
        children: {
          where: { deletedAt: null },
        },
        documents: {
          where: { deletedAt: null },
        },
      },
    });

    if (!folder) {
      throw new NotFoundError('文件夹');
    }

    // 开始事务处理
    await this.prisma.$transaction(async (tx) => {
      const now = new Date();
      const expiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

      // 递归删除子文件夹
      await this.deleteChildrenRecursively(tx, folderId, now);

      // 删除文件夹下的文档
      if (folder.documents.length > 0) {
        await tx.document.updateMany({
          where: {
            folderId,
            deletedAt: null,
          },
          data: {
            deletedAt: now,
          },
        });
      }

      // 将文件夹添加到回收站
      await tx.recycleBin.create({
        data: {
          userId,
          itemType: 'FOLDER',
          itemId: folderId,
          itemData: JSON.stringify(folder),
          originalPath: await this.getFolderPath(folderId),
          deletedAt: now,
          expiresAt,
        },
      });

      // 软删除文件夹
      await tx.folder.update({
        where: { id: folderId },
        data: {
          deletedAt: now,
        },
      });
    });

    logger.info(`Folder deleted (soft): ${folderId}`);
  }

  /**
   * 递归删除子文件夹
   */
  private async deleteChildrenRecursively(
    tx: Prisma.TransactionClient,
    parentId: string,
    deletedAt: Date
  ): Promise<void> {
    const children = await tx.folder.findMany({
      where: {
        parentId,
        deletedAt: null,
      },
      include: {
        children: {
          where: { deletedAt: null },
          select: { id: true },
        },
        documents: {
          where: { deletedAt: null },
          select: { id: true },
        },
      },
    });

    for (const child of children) {
      // 递归删除子文件夹
      if (child.children.length > 0) {
        await this.deleteChildrenRecursively(tx, child.id, deletedAt);
      }

      // 删除子文件夹下的文档
      if (child.documents.length > 0) {
        await tx.document.updateMany({
          where: {
            folderId: child.id,
            deletedAt: null,
          },
          data: { deletedAt },
        });
      }

      // 软删除子文件夹
      await tx.folder.update({
        where: { id: child.id },
        data: { deletedAt },
      });
    }
  }

  /**
   * 检查是否形成循环引用
   */
  private async isCircularReference(targetParentId: string, folderId: string | null): Promise<boolean> {
    if (!folderId) return false;
    if (targetParentId === folderId) return true;

    const parent = await this.prisma.folder.findUnique({
      where: { id: targetParentId },
      select: { parentId: true },
    });

    if (!parent || !parent.parentId) return false;

    return this.isCircularReference(parent.parentId, folderId);
  }

  /**
   * 获取文件夹路径
   */
  private async getFolderPath(folderId: string): Promise<string> {
    const path: string[] = [];
    let currentId: string | null = folderId;

    while (currentId) {
      const folder = await this.prisma.folder.findUnique({
        where: { id: currentId },
        select: { name: true, parentId: true },
      });

      if (!folder) break;

      path.unshift(folder.name);
      currentId = folder.parentId;
    }

    return path.join(' / ');
  }

  /**
   * 移动文件夹
   */
  async moveFolder(
    userId: string,
    folderId: string,
    targetParentId: string | null
  ): Promise<Folder> {
    const folder = await this.prisma.folder.findFirst({
      where: {
        id: folderId,
        userId,
        deletedAt: null,
      },
    });

    if (!folder) {
      throw new NotFoundError('文件夹');
    }

    // 检查目标父文件夹
    if (targetParentId) {
      const targetFolder = await this.prisma.folder.findFirst({
        where: {
          id: targetParentId,
          projectId: folder.projectId,
          deletedAt: null,
        },
      });

      if (!targetFolder) {
        throw new NotFoundError('目标文件夹');
      }

      // 检查循环引用
      if (await this.isCircularReference(targetParentId, folderId)) {
        throw new ValidationError('不能将文件夹移动到其子文件夹中');
      }
    }

    // 检查目标位置是否有同名文件夹
    const existingFolder = await this.prisma.folder.findFirst({
      where: {
        projectId: folder.projectId,
        parentId: targetParentId,
        name: folder.name,
        deletedAt: null,
        id: { not: folderId },
      },
    });

    if (existingFolder) {
      throw new ConflictError('目标目录下已存在同名文件夹');
    }

    const updatedFolder = await this.prisma.folder.update({
      where: { id: folderId },
      data: {
        parentId: targetParentId,
      },
      select: folderSelect,
    });

    logger.info(`Folder moved: ${folderId} to parent: ${targetParentId}`);
    return updatedFolder;
  }

  /**
   * 验证文件夹所有权
   */
  async validateFolderOwnership(userId: string, folderId: string): Promise<boolean> {
    const folder = await this.prisma.folder.findFirst({
      where: {
        id: folderId,
        userId,
        deletedAt: null,
      },
    });

    return !!folder;
  }
}

export default FolderService;
