/**
 * 文档管理服务类型定义
 */

import { Project, Folder, Document, DocumentVersion, DocumentImport, DocumentExport, RecycleBin, Prisma } from '@prisma/client';

// ==================== 项目相关类型 ====================

export interface CreateProjectInput {
  name: string;
  description?: string;
  coverImage?: string;
}

export interface UpdateProjectInput {
  name?: string;
  description?: string;
  coverImage?: string;
  status?: 'ACTIVE' | 'ARCHIVED';
}

export interface ProjectQueryParams {
  page?: number;
  limit?: number;
  status?: 'ACTIVE' | 'ARCHIVED' | 'ALL';
  search?: string;
  sortBy?: 'name' | 'createdAt' | 'updatedAt';
  sortOrder?: 'asc' | 'desc';
}

export interface ProjectWithStats extends Project {
  documentCount: number;
  folderCount: number;
  totalWordCount: number;
}

// ==================== 文件夹相关类型 ====================

export interface CreateFolderInput {
  projectId: string;
  name: string;
  parentId?: string;
  sortOrder?: number;
}

export interface UpdateFolderInput {
  name?: string;
  parentId?: string | null;
  sortOrder?: number;
}

export interface FolderWithChildren extends Folder {
  children: FolderWithChildren[];
  documentCount: number;
}

// ==================== 文档相关类型 ====================

export interface CreateDocumentInput {
  projectId: string;
  folderId?: string;
  title: string;
  content?: string;
  status?: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
}

export interface UpdateDocumentInput {
  title?: string;
  content?: string;
  folderId?: string | null;
  status?: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  isFavorite?: boolean;
  sortOrder?: number;
}

export interface DocumentQueryParams {
  page?: number;
  limit?: number;
  projectId?: string;
  folderId?: string | 'root' | 'all';
  status?: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED' | 'ALL';
  isFavorite?: boolean;
  search?: string;
  sortBy?: 'title' | 'createdAt' | 'updatedAt' | 'wordCount';
  sortOrder?: 'asc' | 'desc';
}

export interface DocumentWithVersion extends Document {
  versions?: DocumentVersion[];
  versionCount?: number;
}

// ==================== 文档版本相关类型 ====================

export interface CreateVersionInput {
  title: string;
  content: string;
  wordCount: number;
  charCount: number;
  changeSummary?: string;
}

export interface VersionQueryParams {
  page?: number;
  limit?: number;
}

// ==================== 导入导出相关类型 ====================

export type ImportFileType = 'DOCX' | 'DOC' | 'MD' | 'TXT' | 'RTF';
export type ExportFileType = 'DOCX' | 'MD' | 'TXT' | 'PDF' | 'HTML';

export interface ImportDocumentInput {
  projectId: string;
  folderId?: string;
  filePath: string;
  originalName: string;
  fileType: ImportFileType;
  fileSize: number;
}

export interface ExportDocumentInput {
  documentId: string;
  fileType: ExportFileType;
}

export interface ImportResult {
  success: boolean;
  documentId?: string;
  title?: string;
  wordCount?: number;
  error?: string;
}

export interface ExportResult {
  success: boolean;
  filePath?: string;
  fileSize?: number;
  downloadUrl?: string;
  expiresAt?: Date;
  error?: string;
}

// ==================== 回收站相关类型 ====================

export type RecycleItemType = 'PROJECT' | 'FOLDER' | 'DOCUMENT';

export interface RecycleBinItem extends RecycleBin {
  itemData: {
    id: string;
    name?: string;
    title?: string;
    [key: string]: unknown;
  };
}

export interface RecycleBinQueryParams {
  page?: number;
  limit?: number;
  itemType?: RecycleItemType;
}

export interface RestoreItemInput {
  targetProjectId?: string;
  targetFolderId?: string;
}

// ==================== 搜索相关类型 ====================

export interface SearchDocumentsParams {
  query: string;
  projectId?: string;
  page?: number;
  limit?: number;
}

export interface SearchResult {
  documents: Document[];
  total: number;
  page: number;
  limit: number;
}

// ==================== 统计相关类型 ====================

export interface DocumentStats {
  totalDocuments: number;
  totalWordCount: number;
  totalCharCount: number;
  documentsByStatus: {
    status: string;
    count: number;
  }[];
  documentsByProject: {
    projectId: string;
    projectName: string;
    count: number;
  }[];
  recentDocuments: Document[];
  favoriteDocuments: Document[];
}

// ==================== 服务响应类型 ====================

export interface PaginatedResult<T> {
  items: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// ==================== Prisma选择器类型 ====================

export const projectSelect = {
  id: true,
  name: true,
  description: true,
  coverImage: true,
  status: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true,
} satisfies Prisma.ProjectSelect;

export const folderSelect = {
  id: true,
  projectId: true,
  parentId: true,
  name: true,
  sortOrder: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true,
} satisfies Prisma.FolderSelect;

export const documentSelect = {
  id: true,
  projectId: true,
  folderId: true,
  title: true,
  content: true,
  wordCount: true,
  charCount: true,
  status: true,
  sortOrder: true,
  isFavorite: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true,
} satisfies Prisma.DocumentSelect;

export const documentVersionSelect = {
  id: true,
  documentId: true,
  title: true,
  wordCount: true,
  charCount: true,
  version: true,
  changeSummary: true,
  createdAt: true,
} satisfies Prisma.DocumentVersionSelect;

export const recycleBinSelect = {
  id: true,
  userId: true,
  itemType: true,
  itemId: true,
  itemData: true,
  originalPath: true,
  deletedAt: true,
  expiresAt: true,
  restoredAt: true,
} satisfies Prisma.RecycleBinSelect;
