/**
 * 模板市场类型定义
 */

// 模板分类
export interface TemplateCategory {
  id: string;
  name: string;
  slug: string;
  description?: string;
  icon?: string;
  color?: string;
  parentId?: string;
  sortOrder: number;
  isActive: boolean;
  children?: TemplateCategory[];
  templateCount?: number;
  createdAt: Date;
  updatedAt: Date;
}

// 模板标签
export interface TemplateTag {
  id: string;
  name: string;
  slug: string;
  description?: string;
  color?: string;
  icon?: string;
  useCount: number;
  createdAt: Date;
  updatedAt: Date;
}

// 模板变量定义
export interface TemplateVariable {
  name: string;
  type: 'text' | 'number' | 'date' | 'select' | 'multiselect' | 'boolean' | 'textarea';
  label: string;
  description?: string;
  required?: boolean;
  defaultValue?: any;
  options?: { label: string; value: string }[];
  placeholder?: string;
}

// 模板结构
export interface TemplateStructure {
  sections: TemplateSection[];
  style?: Record<string, any>;
}

export interface TemplateSection {
  id: string;
  type: string;
  title?: string;
  content?: string;
  children?: TemplateSection[];
  metadata?: Record<string, any>;
}

// 模板
export interface Template {
  id: string;
  userId: string;
  categoryId: string;
  name: string;
  slug: string;
  description?: string;
  summary?: string;
  thumbnail?: string;
  previewImages: string[];
  fileUrl: string;
  fileSize: number;
  fileType: string;
  content?: string;
  structure?: TemplateStructure;
  variables?: TemplateVariable[];
  version: string;
  language: string;
  license: string;
  authorName?: string;
  authorUrl?: string;
  downloadCount: number;
  viewCount: number;
  favoriteCount: number;
  ratingSum: number;
  ratingCount: number;
  rating?: number;
  status: TemplateMarketStatus;
  isPublic: boolean;
  isFeatured: boolean;
  isOfficial: boolean;
  reviewedAt?: Date;
  reviewedBy?: string;
  reviewComment?: string;
  createdAt: Date;
  updatedAt: Date;
  publishedAt?: Date;
  // 关联
  user?: {
    id: string;
    nickname?: string;
    avatar?: string;
  };
  category?: TemplateCategory;
  tags?: TemplateTag[];
  isFavorited?: boolean;
  userRating?: number;
}

export enum TemplateMarketStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  ARCHIVED = 'ARCHIVED',
  DELETED = 'DELETED',
}

// 模板收藏
export interface TemplateFavorite {
  id: string;
  userId: string;
  templateId: string;
  createdAt: Date;
  template?: Template;
}

// 模板下载记录
export interface TemplateDownload {
  id: string;
  userId?: string;
  templateId: string;
  ipAddress?: string;
  userAgent?: string;
  source?: string;
  createdAt: Date;
}

// 模板评分
export interface TemplateRating {
  id: string;
  userId: string;
  templateId: string;
  rating: number;
  comment?: string;
  createdAt: Date;
  updatedAt: Date;
  user?: {
    id: string;
    nickname?: string;
    avatar?: string;
  };
}

// 模板应用记录
export interface TemplateApplication {
  id: string;
  userId: string;
  templateId: string;
  targetType: string;
  targetId: string;
  targetTitle: string;
  variables?: Record<string, any>;
  createdAt: Date;
}

// 搜索参数
export interface TemplateSearchParams {
  query?: string;
  categoryId?: string;
  tagIds?: string[];
  status?: TemplateMarketStatus;
  isPublic?: boolean;
  isFeatured?: boolean;
  isOfficial?: boolean;
  userId?: string;
  sortBy?: 'createdAt' | 'updatedAt' | 'downloadCount' | 'favoriteCount' | 'rating' | 'viewCount';
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

// 搜索结果
export interface TemplateSearchResult {
  templates: Template[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// 创建模板DTO
export interface CreateTemplateDTO {
  name: string;
  description?: string;
  summary?: string;
  categoryId: string;
  tagIds?: string[];
  content?: string;
  structure?: TemplateStructure;
  variables?: TemplateVariable[];
  version?: string;
  language?: string;
  license?: string;
  authorName?: string;
  authorUrl?: string;
  isPublic?: boolean;
}

// 更新模板DTO
export interface UpdateTemplateDTO {
  name?: string;
  description?: string;
  summary?: string;
  categoryId?: string;
  tagIds?: string[];
  content?: string;
  structure?: TemplateStructure;
  variables?: TemplateVariable[];
  version?: string;
  language?: string;
  license?: string;
  authorName?: string;
  authorUrl?: string;
  isPublic?: boolean;
  status?: TemplateMarketStatus;
}

// 创建分类DTO
export interface CreateCategoryDTO {
  name: string;
  slug: string;
  description?: string;
  icon?: string;
  color?: string;
  parentId?: string;
  sortOrder?: number;
}

// 更新分类DTO
export interface UpdateCategoryDTO {
  name?: string;
  slug?: string;
  description?: string;
  icon?: string;
  color?: string;
  parentId?: string;
  sortOrder?: number;
  isActive?: boolean;
}

// 创建标签DTO
export interface CreateTagDTO {
  name: string;
  slug: string;
  description?: string;
  color?: string;
  icon?: string;
}

// 评分DTO
export interface RateTemplateDTO {
  rating: number;
  comment?: string;
}

// 应用模板DTO
export interface ApplyTemplateDTO {
  targetType: string;
  targetId: string;
  targetTitle: string;
  variables?: Record<string, any>;
}

// 模板统计
export interface TemplateStatistics {
  totalTemplates: number;
  totalDownloads: number;
  totalFavorites: number;
  totalViews: number;
  newTemplatesThisMonth: number;
  popularTemplates: Template[];
  trendingTemplates: Template[];
}

// 用户模板统计
export interface UserTemplateStatistics {
  uploadedTemplates: number;
  totalDownloads: number;
  totalFavorites: number;
  averageRating: number;
  recentUploads: Template[];
}
