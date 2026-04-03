/**
 * 版本控制模块
 * 提供文档版本控制、分支管理、差异对比等功能
 */

// 导出类型定义
export * from './types';

// 导出服务
export { VersionService } from './version.service';
export { AutoSaveService } from './auto-save.service';
export { DiffEngine } from './diff-engine';

// 导出默认实例
import { VersionService } from './version.service';
import { AutoSaveService } from './auto-save.service';
import { DiffEngine } from './diff-engine';
import { PrismaClient } from '@prisma/client';

// 创建默认实例的工厂函数
export function createVersionServices(prisma: PrismaClient) {
  return {
    versionService: new VersionService(prisma),
    autoSaveService: new AutoSaveService(prisma),
    diffEngine: DiffEngine
  };
}

export default {
  VersionService,
  AutoSaveService,
  DiffEngine,
  createVersionServices
};
