/**
 * 版本控制系统类型定义
 */

// 差异块类型
export enum DiffBlockType {
  ADDED = 'added',
  REMOVED = 'removed',
  UNCHANGED = 'unchanged',
  MODIFIED = 'modified'
}

// 差异块
export interface DiffBlock {
  type: DiffBlockType;
  oldStart: number;
  oldEnd: number;
  newStart: number;
  newEnd: number;
  oldContent: string[];
  newContent: string[];
  lineChanges?: LineChange[];
}

// 行级变更
export interface LineChange {
  oldLine: number;
  newLine: number;
  type: 'added' | 'removed' | 'modified';
  oldText: string;
  newText: string;
  charDiffs?: CharDiff[];
}

// 字符级差异
export interface CharDiff {
  type: 'added' | 'removed' | 'unchanged';
  value: string;
  start: number;
  end: number;
}

// 对比结果
export interface ComparisonResult {
  fromVersionId: string;
  toVersionId: string;
  fromVersionNumber: number;
  toVersionNumber: number;
  blocks: DiffBlock[];
  summary: {
    additions: number;
    deletions: number;
    modifications: number;
    totalChanges: number;
  };
  wordDiff?: WordDiffResult;
}

// 单词级差异结果
export interface WordDiffResult {
  added: string[];
  removed: string[];
  unchanged: string[];
}

// 版本信息
export interface VersionInfo {
  id: string;
  documentId: string;
  branchId: string;
  branchName: string;
  versionNumber: number;
  title: string;
  content: string;
  wordCount: number;
  charCount: number;
  commitMessage?: string;
  parentVersionId?: string;
  mergeFromId?: string;
  mergeFromBranch?: string;
  tags: string[];
  isTagged: boolean;
  isAutoSave: boolean;
  autoSaveSession?: string;
  changesAdded: number;
  changesDeleted: number;
  createdAt: Date;
  userId: string;
}

// 分支信息
export interface BranchInfo {
  id: string;
  documentId: string;
  name: string;
  description?: string;
  isDefault: boolean;
  isProtected: boolean;
  baseVersionId?: string;
  versionCount: number;
  latestVersion?: VersionInfo;
  createdAt: Date;
  updatedAt: Date;
}

// 创建版本请求
export interface CreateVersionRequest {
  documentId: string;
  branchId?: string;
  title: string;
  content: string;
  commitMessage?: string;
  isAutoSave?: boolean;
  autoSaveSession?: string;
  tags?: string[];
}

// 创建分支请求
export interface CreateBranchRequest {
  documentId: string;
  name: string;
  description?: string;
  baseVersionId?: string;
  fromBranchId?: string;
}

// 版本回滚请求
export interface RollbackRequest {
  documentId: string;
  versionId: string;
  targetBranchId?: string;
  commitMessage?: string;
}

// 合并请求
export interface CreateMergeRequest {
  documentId: string;
  sourceBranchId: string;
  targetBranchId: string;
  title: string;
  description?: string;
}

// 合并结果
export interface MergeResult {
  success: boolean;
  mergedVersionId?: string;
  hasConflicts: boolean;
  conflicts?: ConflictInfo[];
  message: string;
}

// 冲突信息
export interface ConflictInfo {
  lineStart: number;
  lineEnd: number;
  sourceContent: string;
  targetContent: string;
  baseContent?: string;
}

// 版本标签
export interface VersionTagInfo {
  id: string;
  versionId: string;
  name: string;
  description?: string;
  color: string;
  createdAt: Date;
}

// 自动保存配置
export interface AutoSaveConfigInfo {
  id: string;
  userId: string;
  documentId?: string;
  enabled: boolean;
  intervalSeconds: number;
  maxVersions: number;
  keepDays: number;
}

// 版本历史查询参数
export interface VersionHistoryQuery {
  documentId: string;
  branchId?: string;
  page?: number;
  limit?: number;
  includeAutoSave?: boolean;
  startDate?: Date;
  endDate?: Date;
}

// 版本历史结果
export interface VersionHistoryResult {
  versions: VersionInfo[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
}

// 差异计算选项
export interface DiffOptions {
  ignoreWhitespace?: boolean;
  ignoreCase?: boolean;
  contextLines?: number;
  wordLevel?: boolean;
  charLevel?: boolean;
}

// 统计信息
export interface VersionStats {
  totalVersions: number;
  autoSaveVersions: number;
  taggedVersions: number;
  branches: number;
  totalAdditions: number;
  totalDeletions: number;
  firstVersionAt?: Date;
  lastVersionAt?: Date;
}

// 导出选项
export interface ExportVersionOptions {
  format: 'json' | 'markdown' | 'txt';
  includeDiff?: boolean;
  includeMetadata?: boolean;
}
