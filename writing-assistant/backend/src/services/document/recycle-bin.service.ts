/**
 * 回收站服务 - 管理已删除项目的恢复和彻底删除
 */

import { PrismaClient, RecycleBin, RecycleItemType, ProjectStatus, Prisma } from '@prisma/client';
import { NotFoundError, ValidationError } from '../../utils/errors';
import { createLogger } from '../../utils/logger';
import { RecycleBinQueryParams, PaginatedResult, RestoreItemInput, recycleBinSelect } from './types';

const logger = createLogger('RecycleBinService');

export class RecycleBinService {
  constructor(private prisma: PrismaClient) {}

  /**
   * 获取回收站列表
   */
  async getRecycleBinItems(
    userId: string,
    params: RecycleBinQueryParams = {}
  ): Promise<PaginatedResult<RecycleBin>> {
    const { page = 1, limit = 20, itemType } = params;

    const where: Prisma.RecycleBinWhereInput = {
      userId,
      restoredAt: null, // 只显示未恢复的项目
    };

    if (itemType) {
      where.itemType = itemType;
    }

    const total = await this.prisma.recycleBin.count({ where });

    const items = await this.prisma.recycleBin.findMany({
      where,
      orderBy: { deletedAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
      select: recycleBinSelect,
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
   * 获取回收站项目详情
   */
  async getRecycleBinItem(userId: string, itemId: string): Promise<RecycleBin> {
    const item = await this.prisma.recycleBin.findFirst({
      where: {
        id: itemId,
        userId,
        restoredAt: null,
      },
      select: recycleBinSelect,
    });

    if (!item) {
      throw new NotFoundError('回收站项目');
    }

    return item;
  }

  /**
   * 恢复项目
   */
  async restoreItem(
    userId: string,
    itemId: string,
    input: RestoreItemInput = {}
  ): Promise<{ success: boolean; restoredItems: string[]; error?: string }> {
    const { targetProjectId, targetFolderId } = input;

    const recycleItem = await this.prisma.recycleBin.findFirst({
      where: {
        id: itemId,
        userId,
        restoredAt: null,
      },
    });

    if (!recycleItem) {
      throw new NotFoundError('回收站项目');
    }

    const restoredItems: string[] = [];

    try {
      switch (recycleItem.itemType) {
        case 'DOCUMENT':
          await this.restoreDocument(userId, recycleItem, targetProjectId, targetFolderId);
          restoredItems.push(recycleItem.itemId);
          break;

        case 'FOLDER':
          await this.restoreFolder(userId, recycleItem, targetProjectId);
          restoredItems.push(recycleItem.itemId);
          break;

        case 'PROJECT':
          await this.restoreProject(userId, recycleItem);
          restoredItems.push(recycleItem.itemId);
          break;

        default:
          throw new ValidationError(`不支持的项目类型: ${recycleItem.itemType}`);
      }

      // 更新回收站记录
      await this.prisma.recycleBin.update({
        where: { id: itemId },
        data: {
          restoredAt: new Date(),
        },
      });

      logger.info(`Item restored: ${recycleItem.itemId} (${recycleItem.itemType})`);

      return { success: true, restoredItems };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : '恢复失败';
      logger.error(`Restore failed: ${recycleItem.itemId}`, { error });
      return { success: false, restoredItems, error: errorMessage };
    }
  }

  /**
   * 恢复文档
   */
  private async restoreDocument(
    userId: string,
    recycleItem: RecycleBin,
    targetProjectId?: string,
    targetFolderId?: string
  ): Promise<void> {
    const itemData = JSON.parse(recycleItem.itemData);

    // 确定目标项目和文件夹
    let projectId = targetProjectId || itemData.projectId;
    let folderId = targetFolderId !== undefined ? targetFolderId : itemData.folderId;

    // 验证目标项目是否存在
    const project = await this.prisma.project.findFirst({
      where: {
        id: projectId,
        userId,
        deletedAt: null,
      },
    });

    if (!project) {
      throw new NotFoundError('目标项目不存在或已被删除');
    }

    // 验证目标文件夹是否存在
    if (folderId) {
      const folder = await this.prisma.folder.findFirst({
        where: {
          id: folderId,
          projectId,
          deletedAt: null,
        },
      });

      if (!folder) {
        folderId = null; // 如果文件夹不存在，恢复到项目根目录
      }
    }

    // 检查是否已有同名文档
    const existingDoc = await this.prisma.document.findFirst({
      where: {
        projectId,
        folderId: folderId || null,
        title: itemData.title,
        deletedAt: null,
      },
    });

    if (existingDoc) {
      // 重命名恢复的文档
      itemData.title = `${itemData.title} (恢复)`;
    }

    // 恢复文档
    await this.prisma.document.update({
      where: { id: recycleItem.itemId },
      data: {
        projectId,
        folderId: folderId || null,
        title: itemData.title,
        deletedAt: null,
      },
    });
  }

  /**
   * 恢复文件夹
   */
  private async restoreFolder(
    userId: string,
    recycleItem: RecycleBin,
    targetProjectId?: string
  ): Promise<void> {
    const itemData = JSON.parse(recycleItem.itemData);

    // 确定目标项目
    const projectId = targetProjectId || itemData.projectId;

    // 验证目标项目是否存在
    const project = await this.prisma.project.findFirst({
      where: {
        id: projectId,
        userId,
        deletedAt: null,
      },
    });

    if (!project) {
      throw new NotFoundError('目标项目不存在或已被删除');
    }

    // 检查是否已有同名文件夹
    const existingFolder = await this.prisma.folder.findFirst({
      where: {
        projectId,
        parentId: itemData.parentId || null,
        name: itemData.name,
        deletedAt: null,
      },
    });

    if (existingFolder) {
      // 重命名恢复的文件夹
      itemData.name = `${itemData.name} (恢复)`;
    }

    // 恢复文件夹
    await this.prisma.folder.update({
      where: { id: recycleItem.itemId },
      data: {
        projectId,
        name: itemData.name,
        deletedAt: null,
      },
    });

    // 恢复文件夹下的文档
    await this.prisma.document.updateMany({
      where: {
        folderId: recycleItem.itemId,
        deletedAt: { not: null },
      },
      data: {
        deletedAt: null,
      },
    });

    // 递归恢复子文件夹
    await this.restoreChildrenFolders(recycleItem.itemId);
  }

  /**
   * 递归恢复子文件夹
   */
  private async restoreChildrenFolders(parentId: string): Promise<void> {
    const children = await this.prisma.folder.findMany({
      where: {
        parentId,
        deletedAt: { not: null },
      },
    });

    for (const child of children) {
      // 恢复子文件夹
      await this.prisma.folder.update({
        where: { id: child.id },
        data: {
          deletedAt: null,
        },
      });

      // 恢复子文件夹下的文档
      await this.prisma.document.updateMany({
        where: {
          folderId: child.id,
          deletedAt: { not: null },
        },
        data: {
          deletedAt: null,
        },
      });

      // 递归恢复
      await this.restoreChildrenFolders(child.id);
    }
  }

  /**
   * 恢复项目
   */
  private async restoreProject(userId: string, recycleItem: RecycleBin): Promise<void> {
    const itemData = JSON.parse(recycleItem.itemData);

    // 检查是否已有同名项目
    const existingProject = await this.prisma.project.findFirst({
      where: {
        userId,
        name: itemData.name,
        deletedAt: null,
      },
    });

    if (existingProject) {
      // 重命名恢复的项目
      itemData.name = `${itemData.name} (恢复)`;
    }

    // 恢复项目
    await this.prisma.project.update({
      where: { id: recycleItem.itemId },
      data: {
        name: itemData.name,
        deletedAt: null,
        status: ProjectStatus.ACTIVE,
      },
    });

    // 恢复项目下的文件夹
    await this.prisma.folder.updateMany({
      where: {
        projectId: recycleItem.itemId,
        deletedAt: { not: null },
      },
      data: {
        deletedAt: null,
      },
    });

    // 恢复项目下的文档
    await this.prisma.document.updateMany({
      where: {
        projectId: recycleItem.itemId,
        deletedAt: { not: null },
      },
      data: {
        deletedAt: null,
      },
    });
  }

  /**
   * 彻底删除项目
   */
  async permanentlyDeleteItem(userId: string, itemId: string): Promise<void> {
    const recycleItem = await this.prisma.recycleBin.findFirst({
      where: {
        id: itemId,
        userId,
        restoredAt: null,
      },
    });

    if (!recycleItem) {
      throw new NotFoundError('回收站项目');
    }

    await this.prisma.$transaction(async (tx) => {
      switch (recycleItem.itemType) {
        case 'DOCUMENT':
          await this.permanentlyDeleteDocument(tx, recycleItem.itemId);
          break;

        case 'FOLDER':
          await this.permanentlyDeleteFolder(tx, recycleItem.itemId);
          break;

        case 'PROJECT':
          await this.permanentlyDeleteProject(tx, recycleItem.itemId);
          break;
      }

      // 删除回收站记录
      await tx.recycleBin.delete({
        where: { id: itemId },
      });
    });

    logger.info(`Item permanently deleted: ${recycleItem.itemId} (${recycleItem.itemType})`);
  }

  /**
   * 彻底删除文档
   */
  private async permanentlyDeleteDocument(
    tx: Prisma.TransactionClient,
    documentId: string
  ): Promise<void> {
    // 删除文档版本历史
    await tx.documentVersion.deleteMany({
      where: { documentId },
    });

    // 删除文档导出记录
    await tx.documentExport.deleteMany({
      where: { documentId },
    });

    // 删除文档导入记录
    await tx.documentImport.deleteMany({
      where: { documentId },
    });

    // 彻底删除文档
    await tx.document.delete({
      where: { id: documentId },
    });
  }

  /**
   * 彻底删除文件夹
   */
  private async permanentlyDeleteFolder(
    tx: Prisma.TransactionClient,
    folderId: string
  ): Promise<void> {
    // 递归删除子文件夹
    await this.permanentlyDeleteChildren(tx, folderId);

    // 删除文件夹下的所有文档
    const documents = await tx.document.findMany({
      where: { folderId },
      select: { id: true },
    });

    for (const doc of documents) {
      await this.permanentlyDeleteDocument(tx, doc.id);
    }

    // 彻底删除文件夹
    await tx.folder.delete({
      where: { id: folderId },
    });
  }

  /**
   * 递归删除子文件夹
   */
  private async permanentlyDeleteChildren(
    tx: Prisma.TransactionClient,
    parentId: string
  ): Promise<void> {
    const children = await tx.folder.findMany({
      where: { parentId },
      select: { id: true },
    });

    for (const child of children) {
      await this.permanentlyDeleteChildren(tx, child.id);

      // 删除子文件夹下的文档
      const documents = await tx.document.findMany({
        where: { folderId: child.id },
        select: { id: true },
      });

      for (const doc of documents) {
        await this.permanentlyDeleteDocument(tx, doc.id);
      }

      await tx.folder.delete({
        where: { id: child.id },
      });
    }
  }

  /**
   * 彻底删除项目
   */
  private async permanentlyDeleteProject(
    tx: Prisma.TransactionClient,
    projectId: string
  ): Promise<void> {
    // 删除项目下的所有文件夹及其内容
    const folders = await tx.folder.findMany({
      where: { projectId },
      select: { id: true },
    });

    for (const folder of folders) {
      await this.permanentlyDeleteFolder(tx, folder.id);
    }

    // 删除项目下根目录的文档
    const rootDocuments = await tx.document.findMany({
      where: {
        projectId,
        folderId: null,
      },
      select: { id: true },
    });

    for (const doc of rootDocuments) {
      await this.permanentlyDeleteDocument(tx, doc.id);
    }

    // 删除项目导入记录
    await tx.documentImport.deleteMany({
      where: { projectId },
    });

    // 彻底删除项目
    await tx.project.delete({
      where: { id: projectId },
    });
  }

  /**
   * 批量恢复项目
   */
  async batchRestoreItems(
    userId: string,
    itemIds: string[],
    input: RestoreItemInput = {}
  ): Promise<{ success: number; failed: number; errors: string[] }> {
    let success = 0;
    let failed = 0;
    const errors: string[] = [];

    for (const itemId of itemIds) {
      try {
        const result = await this.restoreItem(userId, itemId, input);
        if (result.success) {
          success++;
        } else {
          failed++;
          if (result.error) {
            errors.push(`项目 ${itemId}: ${result.error}`);
          }
        }
      } catch (error) {
        failed++;
        const message = error instanceof Error ? error.message : '恢复失败';
        errors.push(`项目 ${itemId}: ${message}`);
      }
    }

    return { success, failed, errors };
  }

  /**
   * 批量彻底删除
   */
  async batchPermanentlyDelete(
    userId: string,
    itemIds: string[]
  ): Promise<{ success: number; failed: number; errors: string[] }> {
    let success = 0;
    let failed = 0;
    const errors: string[] = [];

    for (const itemId of itemIds) {
      try {
        await this.permanentlyDeleteItem(userId, itemId);
        success++;
      } catch (error) {
        failed++;
        const message = error instanceof Error ? error.message : '删除失败';
        errors.push(`项目 ${itemId}: ${message}`);
      }
    }

    return { success, failed, errors };
  }

  /**
   * 清空回收站
   */
  async emptyRecycleBin(userId: string): Promise<{ deleted: number; errors: string[] }> {
    const items = await this.prisma.recycleBin.findMany({
      where: {
        userId,
        restoredAt: null,
      },
    });

    let deleted = 0;
    const errors: string[] = [];

    for (const item of items) {
      try {
        await this.permanentlyDeleteItem(userId, item.id);
        deleted++;
      } catch (error) {
        const message = error instanceof Error ? error.message : '删除失败';
        errors.push(`项目 ${item.itemId}: ${message}`);
      }
    }

    logger.info(`Recycle bin emptied for user: ${userId}, deleted: ${deleted}`);

    return { deleted, errors };
  }

  /**
   * 获取回收站统计
   */
  async getRecycleBinStats(userId: string): Promise<{
    totalItems: number;
    byType: { type: string; count: number }[];
    expiringSoon: number;
  }> {
    const totalItems = await this.prisma.recycleBin.count({
      where: {
        userId,
        restoredAt: null,
      },
    });

    const byType = await this.prisma.recycleBin.groupBy({
      by: ['itemType'],
      where: {
        userId,
        restoredAt: null,
      },
      _count: { id: true },
    });

    // 即将过期的项目（7天内）
    const sevenDaysLater = new Date();
    sevenDaysLater.setDate(sevenDaysLater.getDate() + 7);

    const expiringSoon = await this.prisma.recycleBin.count({
      where: {
        userId,
        restoredAt: null,
        expiresAt: {
          lte: sevenDaysLater,
        },
      },
    });

    return {
      totalItems,
      byType: byType.map((item) => ({
        type: item.itemType,
        count: item._count.id,
      })),
      expiringSoon,
    };
  }

  /**
   * 清理过期项目（自动清理任务调用）
   */
  async cleanupExpiredItems(): Promise<number> {
    const expiredItems = await this.prisma.recycleBin.findMany({
      where: {
        expiresAt: {
          lt: new Date(),
        },
        restoredAt: null,
      },
    });

    let cleanedCount = 0;

    for (const item of expiredItems) {
      try {
        await this.permanentlyDeleteItem(item.userId, item.id);
        cleanedCount++;
      } catch (error) {
        logger.error(`Failed to cleanup expired item: ${item.id}`, { error });
      }
    }

    return cleanedCount;
  }
}

export default RecycleBinService;
