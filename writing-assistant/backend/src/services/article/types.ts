/**
 * 公众号文章场景类型定义
 */

import { TemplateCategory, TemplateStatus, DraftStatus } from '@prisma/client';

// ==================== 模板相关类型 ====================

export interface TemplateStyleConfig {
  // 基础样式
  base: {
    fontFamily: string;
    fontSize: number;
    lineHeight: number;
    color: string;
    backgroundColor: string;
    padding: string;
    maxWidth: string;
  };
  // 标题样式
  title: {
    fontSize: number;
    fontWeight: string;
    color: string;
    textAlign: string;
    marginBottom: string;
    lineHeight: number;
  };
  // 副标题样式
  subtitle: {
    fontSize: number;
    color: string;
    textAlign: string;
    marginBottom: string;
  };
  // 段落样式
  paragraph: {
    fontSize: number;
    lineHeight: number;
    color: string;
    textAlign: string;
    marginBottom: string;
    textIndent: string;
  };
  // 引用样式
  blockquote: {
    borderLeft: string;
    paddingLeft: string;
    color: string;
    fontStyle: string;
    backgroundColor: string;
    padding: string;
    borderRadius: string;
  };
  // 图片样式
  image: {
    borderRadius: string;
    margin: string;
    boxShadow: string;
  };
  // 链接样式
  link: {
    color: string;
    textDecoration: string;
    hoverColor: string;
  };
  // 分隔线样式
  divider: {
    border: string;
    margin: string;
  };
  // 列表样式
  list: {
    paddingLeft: string;
    itemMargin: string;
    bulletColor: string;
  };
  // 强调样式
  emphasis: {
    boldColor: string;
    highlightColor: string;
    highlightBackground: string;
  };
  // 代码块样式
  code: {
    fontFamily: string;
    fontSize: number;
    backgroundColor: string;
    color: string;
    padding: string;
    borderRadius: string;
  };
  // 表格样式
  table: {
    borderColor: string;
    headerBackground: string;
    cellPadding: string;
  };
}

export interface ArticleTemplate {
  id: string;
  userId: string | null;
  name: string;
  description: string | null;
  category: TemplateCategory;
  thumbnail: string | null;
  isSystem: boolean;
  isPublic: boolean;
  status: TemplateStatus;
  styleConfig: TemplateStyleConfig;
  sampleContent: string | null;
  useCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateTemplateInput {
  name: string;
  description?: string;
  category: TemplateCategory;
  thumbnail?: string;
  isPublic?: boolean;
  styleConfig: TemplateStyleConfig;
  sampleContent?: string;
}

export interface UpdateTemplateInput {
  name?: string;
  description?: string;
  category?: TemplateCategory;
  thumbnail?: string;
  isPublic?: boolean;
  status?: TemplateStatus;
  styleConfig?: TemplateStyleConfig;
  sampleContent?: string;
}

export interface TemplateFilter {
  category?: TemplateCategory;
  isSystem?: boolean;
  status?: TemplateStatus;
  search?: string;
}

// ==================== 热点话题相关类型 ====================

export interface HotTopic {
  id: string;
  userId: string | null;
  title: string;
  summary: string | null;
  source: string;
  sourceUrl: string | null;
  category: string | null;
  hotScore: number;
  rank: number | null;
  readCount: number | null;
  discussCount: number | null;
  tags: string[];
  images: string[];
  fetchedAt: Date;
  expiresAt: Date;
  isRead: boolean;
  isFavorite: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface HotTopicFilter {
  source?: string;
  category?: string;
  isFavorite?: boolean;
  startDate?: Date;
  endDate?: Date;
}

export interface HotTopicSource {
  id: string;
  name: string;
  icon: string;
  enabled: boolean;
}

export interface FetchHotTopicsOptions {
  sources?: string[];
  limit?: number;
  category?: string;
}

// ==================== 文章草稿相关类型 ====================

export interface ArticleDraft {
  id: string;
  userId: string;
  templateId: string | null;
  title: string;
  subtitle: string | null;
  author: string | null;
  coverImage: string | null;
  content: string;
  rawContent: string | null;
  styleConfig: TemplateStyleConfig | null;
  status: DraftStatus;
  wordCount: number;
  readTime: number;
  publishedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  template?: ArticleTemplate;
}

export interface CreateDraftInput {
  title: string;
  subtitle?: string;
  author?: string;
  coverImage?: string;
  content: string;
  rawContent?: string;
  templateId?: string;
  styleConfig?: TemplateStyleConfig;
}

export interface UpdateDraftInput {
  title?: string;
  subtitle?: string;
  author?: string;
  coverImage?: string;
  content?: string;
  rawContent?: string;
  templateId?: string;
  styleConfig?: TemplateStyleConfig;
  status?: DraftStatus;
}

export interface DraftFilter {
  status?: DraftStatus;
  templateId?: string;
  search?: string;
}

// ==================== 一键排版相关类型 ====================

export interface AutoFormatOptions {
  // 段落优化
  optimizeParagraphs?: boolean;
  // 标题优化
  optimizeHeadings?: boolean;
  // 图片优化
  optimizeImages?: boolean;
  // 间距优化
  optimizeSpacing?: boolean;
  // 字体优化
  optimizeFonts?: boolean;
  // 颜色优化
  optimizeColors?: boolean;
  // 移除空行
  removeEmptyLines?: boolean;
  // 统一标点
  normalizePunctuation?: boolean;
}

export interface AutoFormatResult {
  content: string;
  styleConfig: TemplateStyleConfig;
  changes: {
    type: string;
    description: string;
  }[];
}

export interface FormatPreset {
  id: string;
  name: string;
  description: string;
  options: AutoFormatOptions;
}

// ==================== 预览相关类型 ====================

export interface PreviewOptions {
  device: 'mobile' | 'tablet' | 'desktop';
  wechatStyle: boolean;
  darkMode: boolean;
}

export interface PreviewData {
  html: string;
  css: string;
  meta: {
    title: string;
    author: string;
    wordCount: number;
    readTime: number;
  };
}

// ==================== API 响应类型 ====================

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface TemplateListResponse extends PaginatedResponse<ArticleTemplate> {
  categories: { category: TemplateCategory; count: number }[];
}

export interface HotTopicListResponse extends PaginatedResponse<HotTopic> {
  sources: HotTopicSource[];
  lastUpdated: Date;
}
