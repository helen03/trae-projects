/**
 * 文档管理服务入口
 */

import { PrismaClient } from '@prisma/client';
import { ProjectService } from './project.service';
import { FolderService } from './folder.service';
import { DocumentService } from './document.service';
import { ImportExportService } from './import-export.service';
import { RecycleBinService } from './recycle-bin.service';

// 导出所有服务
export * from './types';
export * from './project.service';
export * from './folder.service';
export * from './document.service';
export * from './import-export.service';
export * from './recycle-bin.service';

/**
 * 文档管理服务类
 * 整合所有文档管理相关的服务
 */
export class DocumentManager {
  public project: ProjectService;
  public folder: FolderService;
  public document: DocumentService;
  public importExport: ImportExportService;
  public recycleBin: RecycleBinService;

  constructor(private prisma: PrismaClient) {
    this.project = new ProjectService(prisma);
    this.folder = new FolderService(prisma);
    this.document = new DocumentService(prisma);
    this.importExport = new ImportExportService(prisma);
    this.recycleBin = new RecycleBinService(prisma);
  }
}

export default DocumentManager;
