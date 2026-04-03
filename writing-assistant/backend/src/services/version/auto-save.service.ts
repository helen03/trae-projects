/**
 * 自动保存服务
 * 管理文档的自动保存逻辑和配置
 */

import { PrismaClient } from '@prisma/client';
import { VersionService } from './version.service';
import { AutoSaveConfigInfo } from './types';
import { logger } from '../../utils/logger';

export class AutoSaveService {
  private prisma: PrismaClient;
  private versionService: VersionService;
  private autoSaveSessions: Map<string, NodeJS.Timeout> = new Map();

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
    this.versionService = new VersionService(prisma);
  }

  /**
   * 获取或创建自动保存配置
   */
  async getOrCreateConfig(userId: string, documentId?: string): Promise<AutoSaveConfigInfo> {
    let config = await this.prisma.autoSaveConfig.findFirst({
      where: {
        userId,
        ...(documentId ? { documentId } : { documentId: null })
      }
    });

    if (!config) {
      // 如果没有特定配置，尝试获取全局配置
      if (documentId) {
        const globalConfig = await this.prisma.autoSaveConfig.findFirst({
          where: { userId, documentId: null }
        });

        if (globalConfig) {
          return {
            id: globalConfig.id,
            userId: globalConfig.userId,
            documentId: globalConfig.documentId || undefined,
            enabled: globalConfig.enabled,
            intervalSeconds: globalConfig.intervalSeconds,
            maxVersions: globalConfig.maxVersions,
            keepDays: globalConfig.keepDays
          };
        }
      }

      // 创建默认配置
      config = await this.prisma.autoSaveConfig.create({
        data: {
          userId,
          documentId: documentId || null,
          enabled: true,
          intervalSeconds: 30,
          maxVersions: 50,
          keepDays: 30
        }
      });
    }

    return {
      id: config.id,
      userId: config.userId,
      documentId: config.documentId || undefined,
      enabled: config.enabled,
      intervalSeconds: config.intervalSeconds,
      maxVersions: config.maxVersions,
      keepDays: config.keepDays
    };
  }

  /**
   * 更新自动保存配置
   */
  async updateConfig(
    userId: string,
    updates: Partial<Omit<AutoSaveConfigInfo, 'id' | 'userId'>>,
    documentId?: string
  ): Promise<AutoSaveConfigInfo> {
    const config = await this.prisma.autoSaveConfig.findFirst({
      where: {
        userId,
        ...(documentId ? { documentId } : { documentId: null })
      }
    });

    if (config) {
      const updated = await this.prisma.autoSaveConfig.update({
        where: { id: config.id },
        data: {
          ...(updates.enabled !== undefined && { enabled: updates.enabled }),
          ...(updates.intervalSeconds && { intervalSeconds: updates.intervalSeconds }),
          ...(updates.maxVersions && { maxVersions: updates.maxVersions }),
          ...(updates.keepDays && { keepDays: updates.keepDays }),
          updatedAt: new Date()
        }
      });

      return {
        id: updated.id,
        userId: updated.userId,
        documentId: updated.documentId || undefined,
        enabled: updated.enabled,
        intervalSeconds: updated.intervalSeconds,
        maxVersions: updated.maxVersions,
        keepDays: updated.keepDays
      };
    } else {
      // 创建新配置
      return this.getOrCreateConfig(userId, documentId);
    }
  }

  /**
   * 启动自动保存会话
   */
  async startAutoSaveSession(
    userId: string,
    documentId: string,
    branchId: string,
    getContent: () => { title: string; content: string }
  ): Promise<string> {
    // 停止现有的自动保存会话
    this.stopAutoSaveSession(documentId);

    const config = await this.getOrCreateConfig(userId, documentId);

    if (!config.enabled) {
      logger.info(`Auto-save disabled for document ${documentId}`);
      return '';
    }

    const sessionId = `autosave_${documentId}_${Date.now()}`;
    const intervalMs = config.intervalSeconds * 1000;

    const intervalId = setInterval(async () => {
      try {
        const { title, content } = getContent();
        await this.performAutoSave(userId, documentId, branchId, title, content, sessionId);
      } catch (error) {
        logger.error('Auto-save failed:', error);
      }
    }, intervalMs);

    this.autoSaveSessions.set(documentId, intervalId);

    logger.info(`Started auto-save session ${sessionId} for document ${documentId}`);

    return sessionId;
  }

  /**
   * 停止自动保存会话
   */
  stopAutoSaveSession(documentId: string): void {
    const existingInterval = this.autoSaveSessions.get(documentId);
    if (existingInterval) {
      clearInterval(existingInterval);
      this.autoSaveSessions.delete(documentId);
      logger.info(`Stopped auto-save session for document ${documentId}`);
    }
  }

  /**
   * 执行自动保存
   */
  private async performAutoSave(
    userId: string,
    documentId: string,
    branchId: string,
    title: string,
    content: string,
    sessionId: string
  ): Promise<void> {
    // 检查是否需要保存（内容是否有变化）
    const latestVersion = await this.prisma.documentVersionV2.findFirst({
      where: {
        documentId,
        branchId,
        autoSaveSession: sessionId
      },
      orderBy: { createdAt: 'desc' }
    });

    // 如果内容没有变化，跳过保存
    if (latestVersion && latestVersion.content === content) {
      return;
    }

    // 检查距离上次保存的时间间隔
    if (latestVersion) {
      const timeSinceLastSave = Date.now() - latestVersion.createdAt.getTime();
      const minInterval = 10000; // 最少10秒间隔

      if (timeSinceLastSave < minInterval) {
        return;
      }
    }

    await this.versionService.createVersion(userId, {
      documentId,
      branchId,
      title,
      content,
      commitMessage: 'Auto-save',
      isAutoSave: true,
      autoSaveSession: sessionId
    });

    logger.debug(`Auto-saved document ${documentId}`);
  }

  /**
   * 立即保存（手动触发自动保存）
   */
  async saveNow(
    userId: string,
    documentId: string,
    branchId: string,
    title: string,
    content: string,
    commitMessage?: string
  ): Promise<void> {
    await this.versionService.createVersion(userId, {
      documentId,
      branchId,
      title,
      content,
      commitMessage: commitMessage || 'Manual save',
      isAutoSave: false
    });

    logger.info(`Manual save for document ${documentId}`);
  }

  /**
   * 获取自动保存历史
   */
  async getAutoSaveHistory(
    documentId: string,
    branchId?: string,
    limit: number = 10
  ): Promise<Array<{
    id: string;
    versionNumber: number;
    createdAt: Date;
    wordCount: number;
    changesAdded: number;
    changesDeleted: number;
  }>> {
    const versions = await this.prisma.documentVersionV2.findMany({
      where: {
        documentId,
        ...(branchId && { branchId }),
        isAutoSave: true
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
      select: {
        id: true,
        versionNumber: true,
        createdAt: true,
        wordCount: true,
        changesAdded: true,
        changesDeleted: true
      }
    });

    return versions;
  }

  /**
   * 清理过期的自动保存版本
   */
  async cleanupExpiredAutoSaves(documentId: string): Promise<number> {
    const config = await this.getOrCreateConfig(documentId);
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - config.keepDays);

    const result = await this.prisma.documentVersionV2.deleteMany({
      where: {
        documentId,
        isAutoSave: true,
        isTagged: false,
        createdAt: { lt: cutoffDate }
      }
    });

    logger.info(`Cleaned up ${result.count} expired auto-save versions for document ${documentId}`);

    return result.count;
  }

  /**
   * 恢复自动保存版本
   */
  async restoreAutoSaveVersion(
    userId: string,
    autoSaveVersionId: string
  ): Promise<{ title: string; content: string }> {
    const version = await this.prisma.documentVersionV2.findFirst({
      where: {
        id: autoSaveVersionId,
        userId,
        isAutoSave: true
      }
    });

    if (!version) {
      throw new Error('Auto-save version not found');
    }

    return {
      title: version.title,
      content: version.content
    };
  }

  /**
   * 获取最近的自动保存点
   */
  async getLastAutoSavePoint(
    documentId: string,
    branchId?: string
  ): Promise<{ id: string; createdAt: Date } | null> {
    const version = await this.prisma.documentVersionV2.findFirst({
      where: {
        documentId,
        ...(branchId && { branchId }),
        isAutoSave: true
      },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        createdAt: true
      }
    });

    return version;
  }

  /**
   * 停止所有自动保存会话
   */
  stopAllSessions(): void {
    for (const [documentId, intervalId] of this.autoSaveSessions.entries()) {
      clearInterval(intervalId);
      logger.info(`Stopped auto-save session for document ${documentId}`);
    }
    this.autoSaveSessions.clear();
  }
}

export default AutoSaveService;
