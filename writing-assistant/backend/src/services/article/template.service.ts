/**
 * 排版模板服务
 * 提供模板的CRUD操作和预设模板管理
 */

import { PrismaClient, TemplateCategory, TemplateStatus, Prisma } from '@prisma/client';
import {
  ArticleTemplate,
  CreateTemplateInput,
  UpdateTemplateInput,
  TemplateFilter,
  TemplateStyleConfig,
  TemplateListResponse,
} from './types';

const prisma = new PrismaClient();

// ==================== 预设模板数据 ====================

const defaultStyleConfig: TemplateStyleConfig = {
  base: {
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
    fontSize: 16,
    lineHeight: 1.75,
    color: '#333333',
    backgroundColor: '#ffffff',
    padding: '20px',
    maxWidth: '100%',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1a1a1a',
    textAlign: 'center',
    marginBottom: '16px',
    lineHeight: 1.4,
  },
  subtitle: {
    fontSize: 16,
    color: '#666666',
    textAlign: 'center',
    marginBottom: '24px',
  },
  paragraph: {
    fontSize: 16,
    lineHeight: 1.75,
    color: '#333333',
    textAlign: 'justify',
    marginBottom: '16px',
    textIndent: '2em',
  },
  blockquote: {
    borderLeft: '4px solid #3b82f6',
    paddingLeft: '16px',
    color: '#666666',
    fontStyle: 'italic',
    backgroundColor: '#f8f9fa',
    padding: '16px',
    borderRadius: '4px',
  },
  image: {
    borderRadius: '8px',
    margin: '20px 0',
    boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
  },
  link: {
    color: '#3b82f6',
    textDecoration: 'none',
    hoverColor: '#2563eb',
  },
  divider: {
    border: 'none',
    margin: '24px 0',
  },
  list: {
    paddingLeft: '24px',
    itemMargin: '8px 0',
    bulletColor: '#3b82f6',
  },
  emphasis: {
    boldColor: '#1a1a1a',
    highlightColor: '#1a1a1a',
    highlightBackground: '#fef3c7',
  },
  code: {
    fontFamily: 'Consolas, Monaco, "Courier New", monospace',
    fontSize: 14,
    backgroundColor: '#f5f5f5',
    color: '#333333',
    padding: '2px 6px',
    borderRadius: '3px',
  },
  table: {
    borderColor: '#e5e7eb',
    headerBackground: '#f9fafb',
    cellPadding: '12px',
  },
};

// 20+ 预设模板
const presetTemplates: Array<{
  name: string;
  description: string;
  category: TemplateCategory;
  thumbnail: string;
  styleConfig: TemplateStyleConfig;
  sampleContent: string;
}> = [
  // ========== 图文风格 ==========
  {
    name: '经典图文',
    description: '传统图文排版，适合新闻资讯类文章',
    category: 'TEXT_IMAGE',
    thumbnail: '/templates/classic-text-image.jpg',
    styleConfig: {
      ...defaultStyleConfig,
      base: { ...defaultStyleConfig.base, fontFamily: '"PingFang SC", "Microsoft YaHei", sans-serif' },
      title: { ...defaultStyleConfig.title, fontSize: 26, color: '#1a1a1a', textAlign: 'left' },
      paragraph: { ...defaultStyleConfig.paragraph, textIndent: '0', textAlign: 'left' },
    },
    sampleContent: '<h1>文章标题</h1><p>这是正文内容，经典图文风格适合新闻资讯类文章...</p>',
  },
  {
    name: '杂志风格',
    description: '时尚杂志风格，大图配文字',
    category: 'TEXT_IMAGE',
    thumbnail: '/templates/magazine-style.jpg',
    styleConfig: {
      ...defaultStyleConfig,
      base: { ...defaultStyleConfig.base, backgroundColor: '#fafafa' },
      title: { ...defaultStyleConfig.title, fontSize: 32, fontWeight: '300', letterSpacing: '2px' },
      image: { ...defaultStyleConfig.image, borderRadius: '0', boxShadow: 'none' },
    },
    sampleContent: '<h1>杂志风格标题</h1><img src="cover.jpg" /><p>大图配文字的时尚排版...</p>',
  },
  {
    name: '摄影集',
    description: '以图片为主，适合摄影作品展示',
    category: 'TEXT_IMAGE',
    thumbnail: '/templates/photography.jpg',
    styleConfig: {
      ...defaultStyleConfig,
      base: { ...defaultStyleConfig.base, backgroundColor: '#000000', color: '#ffffff' },
      title: { ...defaultStyleConfig.title, color: '#ffffff', fontSize: 28 },
      paragraph: { ...defaultStyleConfig.paragraph, color: '#cccccc', textAlign: 'center' },
      image: { ...defaultStyleConfig.image, borderRadius: '0', margin: '0', boxShadow: 'none' },
    },
    sampleContent: '<h1>摄影作品</h1><img src="photo1.jpg" /><img src="photo2.jpg" />',
  },
  {
    name: '旅行日记',
    description: '记录旅行见闻，图文结合',
    category: 'TEXT_IMAGE',
    thumbnail: '/templates/travel-diary.jpg',
    styleConfig: {
      ...defaultStyleConfig,
      base: { ...defaultStyleConfig.base, backgroundColor: '#f0f9ff' },
      title: { ...defaultStyleConfig.title, color: '#0ea5e9' },
      blockquote: { ...defaultStyleConfig.blockquote, borderLeftColor: '#0ea5e9' },
    },
    sampleContent: '<h1>我的旅行日记</h1><p>记录美好的旅行时光...</p>',
  },

  // ========== 列表风格 ==========
  {
    name: '清单列表',
    description: '清晰的列表排版，适合清单类文章',
    category: 'LIST',
    thumbnail: '/templates/checklist.jpg',
    styleConfig: {
      ...defaultStyleConfig,
      list: { ...defaultStyleConfig.list, paddingLeft: '32px', itemMargin: '12px 0' },
      paragraph: { ...defaultStyleConfig.paragraph, marginBottom: '8px' },
    },
    sampleContent: '<h1>今日待办清单</h1><ul><li>第一项任务</li><li>第二项任务</li></ul>',
  },
  {
    name: '排行榜',
    description: '数字排行风格，适合榜单类内容',
    category: 'LIST',
    thumbnail: '/templates/ranking.jpg',
    styleConfig: {
      ...defaultStyleConfig,
      title: { ...defaultStyleConfig.title, color: '#dc2626' },
      list: { ...defaultStyleConfig.list, bulletColor: '#dc2626' },
    },
    sampleContent: '<h1>TOP 10 排行榜</h1><ol><li>第一名</li><li>第二名</li></ol>',
  },
  {
    name: '时间轴',
    description: '时间线排版，适合历史回顾',
    category: 'LIST',
    thumbnail: '/templates/timeline.jpg',
    styleConfig: {
      ...defaultStyleConfig,
      base: { ...defaultStyleConfig.base, backgroundColor: '#fefce8' },
      blockquote: { ...defaultStyleConfig.blockquote, borderLeft: '3px solid #eab308' },
    },
    sampleContent: '<h1>发展历程</h1><p>2020年 - 创立之初</p><p>2021年 - 快速发展</p>',
  },
  {
    name: '步骤指南',
    description: '步骤说明风格，适合教程类内容',
    category: 'LIST',
    thumbnail: '/templates/guide.jpg',
    styleConfig: {
      ...defaultStyleConfig,
      list: { ...defaultStyleConfig.list, paddingLeft: '40px' },
      emphasis: { ...defaultStyleConfig.emphasis, boldColor: '#059669' },
    },
    sampleContent: '<h1>操作指南</h1><ol><li>第一步：准备工作</li><li>第二步：开始操作</li></ol>',
  },

  // ========== 引用风格 ==========
  {
    name: '名言金句',
    description: '突出引用内容，适合语录类文章',
    category: 'QUOTE',
    thumbnail: '/templates/quotes.jpg',
    styleConfig: {
      ...defaultStyleConfig,
      blockquote: {
        ...defaultStyleConfig.blockquote,
        fontSize: 20,
        textAlign: 'center',
        borderLeft: 'none',
        backgroundColor: 'transparent',
        fontStyle: 'italic',
      },
    },
    sampleContent: '<blockquote>"这是一句名言金句"</blockquote><p>—— 作者</p>',
  },
  {
    name: '读书笔记',
    description: '书籍摘录风格，适合读后感',
    category: 'QUOTE',
    thumbnail: '/templates/book-notes.jpg',
    styleConfig: {
      ...defaultStyleConfig,
      base: { ...defaultStyleConfig.base, backgroundColor: '#fffbeb' },
      blockquote: { ...defaultStyleConfig.blockquote, borderLeftColor: '#d97706' },
    },
    sampleContent: '<h1>读书笔记</h1><blockquote>书中摘录的精彩段落...</blockquote>',
  },
  {
    name: '访谈记录',
    description: '对话形式排版，适合访谈内容',
    category: 'QUOTE',
    thumbnail: '/templates/interview.jpg',
    styleConfig: {
      ...defaultStyleConfig,
      blockquote: { ...defaultStyleConfig.blockquote, backgroundColor: '#f0fdf4', borderLeftColor: '#22c55e' },
    },
    sampleContent: '<p>记者：请问...</p><blockquote>受访者：我认为...</blockquote>',
  },

  // ========== 卡片风格 ==========
  {
    name: '卡片网格',
    description: '卡片式布局，适合产品展示',
    category: 'CARD',
    thumbnail: '/templates/card-grid.jpg',
    styleConfig: {
      ...defaultStyleConfig,
      base: { ...defaultStyleConfig.base, backgroundColor: '#f3f4f6' },
      paragraph: { ...defaultStyleConfig.paragraph, backgroundColor: '#ffffff', padding: '16px', borderRadius: '8px' },
    },
    sampleContent: '<h1>产品展示</h1><div class="card">产品卡片内容</div>',
  },
  {
    name: '产品卡片',
    description: '产品详情卡片，适合电商内容',
    category: 'CARD',
    thumbnail: '/templates/product-card.jpg',
    styleConfig: {
      ...defaultStyleConfig,
      title: { ...defaultStyleConfig.title, color: '#ea580c' },
      emphasis: { ...defaultStyleConfig.emphasis, boldColor: '#ea580c' },
    },
    sampleContent: '<h1>产品名称</h1><img src="product.jpg" /><p>产品描述...</p>',
  },

  // ========== 极简风格 ==========
  {
    name: '极简白',
    description: '纯白极简风格，突出内容本身',
    category: 'MINIMAL',
    thumbnail: '/templates/minimal-white.jpg',
    styleConfig: {
      ...defaultStyleConfig,
      base: { ...defaultStyleConfig.base, maxWidth: '680px', margin: '0 auto' },
      title: { ...defaultStyleConfig.title, fontWeight: '400', fontSize: 28 },
      paragraph: { ...defaultStyleConfig.paragraph, lineHeight: 2 },
    },
    sampleContent: '<h1>极简标题</h1><p>简洁的段落内容...</p>',
  },
  {
    name: '极简黑',
    description: '深色极简风格，护眼阅读',
    category: 'MINIMAL',
    thumbnail: '/templates/minimal-dark.jpg',
    styleConfig: {
      ...defaultStyleConfig,
      base: { ...defaultStyleConfig.base, backgroundColor: '#1a1a1a', color: '#e5e5e5' },
      title: { ...defaultStyleConfig.title, color: '#ffffff', fontWeight: '300' },
      paragraph: { ...defaultStyleConfig.paragraph, color: '#d4d4d4' },
    },
    sampleContent: '<h1>深色模式</h1><p>适合夜间阅读的深色主题...</p>',
  },

  // ========== 商务风格 ==========
  {
    name: '企业简报',
    description: '正式商务风格，适合企业通讯',
    category: 'BUSINESS',
    thumbnail: '/templates/corporate.jpg',
    styleConfig: {
      ...defaultStyleConfig,
      base: { ...defaultStyleConfig.base, fontFamily: '"Microsoft YaHei", sans-serif' },
      title: { ...defaultStyleConfig.title, color: '#1e40af', textAlign: 'left' },
      blockquote: { ...defaultStyleConfig.blockquote, borderLeftColor: '#1e40af' },
    },
    sampleContent: '<h1>企业简报</h1><p>公司最新动态...</p>',
  },
  {
    name: '行业报告',
    description: '数据分析风格，适合报告类内容',
    category: 'BUSINESS',
    thumbnail: '/templates/report.jpg',
    styleConfig: {
      ...defaultStyleConfig,
      title: { ...defaultStyleConfig.title, fontSize: 22 },
      table: { ...defaultStyleConfig.table, headerBackground: '#dbeafe' },
    },
    sampleContent: '<h1>行业分析报告</h1><table>...</table>',
  },

  // ========== 创意风格 ==========
  {
    name: '手账风格',
    description: '可爱手账风格，适合生活记录',
    category: 'CREATIVE',
    thumbnail: '/templates/scrapbook.jpg',
    styleConfig: {
      ...defaultStyleConfig,
      base: { ...defaultStyleConfig.base, backgroundColor: '#fdf2f8' },
      title: { ...defaultStyleConfig.title, color: '#db2777', fontFamily: 'cursive' },
      paragraph: { ...defaultStyleConfig.paragraph, color: '#831843' },
    },
    sampleContent: '<h1>今日心情</h1><p>记录美好生活...</p>',
  },
  {
    name: '复古风格',
    description: '怀旧复古排版，适合文艺内容',
    category: 'CREATIVE',
    thumbnail: '/templates/vintage.jpg',
    styleConfig: {
      ...defaultStyleConfig,
      base: { ...defaultStyleConfig.base, backgroundColor: '#faf5ef' },
      title: { ...defaultStyleConfig.title, color: '#78350f', fontFamily: 'serif' },
      paragraph: { ...defaultStyleConfig.paragraph, color: '#451a03' },
    },
    sampleContent: '<h1>复古时光</h1><p>怀旧的故事...</p>',
  },
  {
    name: '渐变风格',
    description: '现代渐变色彩，适合年轻受众',
    category: 'CREATIVE',
    thumbnail: '/templates/gradient.jpg',
    styleConfig: {
      ...defaultStyleConfig,
      title: { ...defaultStyleConfig.title, background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', WebkitBackgroundClip: 'text', color: 'transparent' },
    },
    sampleContent: '<h1>渐变标题</h1><p>时尚的内容...</p>',
  },

  // ========== 新闻风格 ==========
  {
    name: '快讯简报',
    description: '简洁新闻风格，快速传递信息',
    category: 'NEWS',
    thumbnail: '/templates/news-brief.jpg',
    styleConfig: {
      ...defaultStyleConfig,
      title: { ...defaultStyleConfig.title, fontSize: 22, textAlign: 'left' },
      paragraph: { ...defaultStyleConfig.paragraph, textIndent: '0', textAlign: 'left' },
    },
    sampleContent: '<h1>最新消息</h1><p>简明扼要的新闻内容...</p>',
  },

  // ========== 科技风格 ==========
  {
    name: '科技资讯',
    description: '科技感排版，适合技术文章',
    category: 'TECH',
    thumbnail: '/templates/tech-news.jpg',
    styleConfig: {
      ...defaultStyleConfig,
      base: { ...defaultStyleConfig.base, fontFamily: '"SF Mono", Monaco, monospace' },
      title: { ...defaultStyleConfig.title, color: '#0891b2' },
      code: { ...defaultStyleConfig.code, backgroundColor: '#164e63', color: '#22d3ee' },
    },
    sampleContent: '<h1>技术文章</h1><pre><code>const code = "example";</code></pre>',
  },

  // ========== 生活方式 ==========
  {
    name: '美食分享',
    description: '美食主题风格，适合食谱分享',
    category: 'LIFESTYLE',
    thumbnail: '/templates/food.jpg',
    styleConfig: {
      ...defaultStyleConfig,
      base: { ...defaultStyleConfig.base, backgroundColor: '#fff7ed' },
      title: { ...defaultStyleConfig.title, color: '#c2410c' },
      image: { ...defaultStyleConfig.image, borderRadius: '16px' },
    },
    sampleContent: '<h1>美食食谱</h1><img src="food.jpg" /><p>制作步骤...</p>',
  },
  {
    name: '健身记录',
    description: '运动健康风格，适合健身内容',
    category: 'LIFESTYLE',
    thumbnail: '/templates/fitness.jpg',
    styleConfig: {
      ...defaultStyleConfig,
      base: { ...defaultStyleConfig.base, backgroundColor: '#f0fdf4' },
      title: { ...defaultStyleConfig.title, color: '#15803d' },
      emphasis: { ...defaultStyleConfig.emphasis, boldColor: '#15803d' },
    },
    sampleContent: '<h1>健身计划</h1><p>今日训练内容...</p>',
  },
];

// ==================== 模板服务类 ====================

export class TemplateService {
  /**
   * 初始化预设模板
   */
  async initPresetTemplates(): Promise<void> {
    const existingCount = await prisma.articleTemplate.count({
      where: { isSystem: true },
    });

    if (existingCount > 0) {
      console.log(`已有 ${existingCount} 个系统预设模板，跳过初始化`);
      return;
    }

    console.log(`开始初始化 ${presetTemplates.length} 个预设模板...`);

    for (const template of presetTemplates) {
      await prisma.articleTemplate.create({
        data: {
          name: template.name,
          description: template.description,
          category: template.category,
          thumbnail: template.thumbnail,
          isSystem: true,
          isPublic: true,
          status: 'ACTIVE',
          styleConfig: JSON.stringify(template.styleConfig),
          sampleContent: template.sampleContent,
          useCount: 0,
        },
      });
    }

    console.log('预设模板初始化完成');
  }

  /**
   * 获取模板列表
   */
  async getTemplates(
    filter: TemplateFilter = {},
    page: number = 1,
    limit: number = 20
  ): Promise<TemplateListResponse> {
    const where: Prisma.ArticleTemplateWhereInput = {
      status: filter.status || 'ACTIVE',
    };

    if (filter.category) {
      where.category = filter.category;
    }

    if (filter.isSystem !== undefined) {
      where.isSystem = filter.isSystem;
    }

    if (filter.search) {
      where.OR = [
        { name: { contains: filter.search, mode: 'insensitive' } },
        { description: { contains: filter.search, mode: 'insensitive' } },
      ];
    }

    const [templates, total, categories] = await Promise.all([
      prisma.articleTemplate.findMany({
        where,
        orderBy: [
          { isSystem: 'desc' },
          { useCount: 'desc' },
          { createdAt: 'desc' },
        ],
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.articleTemplate.count({ where }),
      prisma.articleTemplate.groupBy({
        by: ['category'],
        where: { status: 'ACTIVE' },
        _count: { category: true },
      }),
    ]);

    return {
      data: templates.map(this.mapTemplateFromDB),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      categories: categories.map((c) => ({
        category: c.category,
        count: c._count.category,
      })),
    };
  }

  /**
   * 获取单个模板
   */
  async getTemplateById(id: string): Promise<ArticleTemplate | null> {
    const template = await prisma.articleTemplate.findUnique({
      where: { id },
    });

    if (!template) return null;

    return this.mapTemplateFromDB(template);
  }

  /**
   * 创建模板
   */
  async createTemplate(
    userId: string,
    input: CreateTemplateInput
  ): Promise<ArticleTemplate> {
    const template = await prisma.articleTemplate.create({
      data: {
        userId,
        name: input.name,
        description: input.description,
        category: input.category,
        thumbnail: input.thumbnail,
        isSystem: false,
        isPublic: input.isPublic ?? false,
        status: 'ACTIVE',
        styleConfig: JSON.stringify(input.styleConfig),
        sampleContent: input.sampleContent,
        useCount: 0,
      },
    });

    return this.mapTemplateFromDB(template);
  }

  /**
   * 更新模板
   */
  async updateTemplate(
    id: string,
    userId: string,
    input: UpdateTemplateInput
  ): Promise<ArticleTemplate | null> {
    const existing = await prisma.articleTemplate.findFirst({
      where: { id, userId },
    });

    if (!existing) return null;

    const updateData: Prisma.ArticleTemplateUpdateInput = {};

    if (input.name !== undefined) updateData.name = input.name;
    if (input.description !== undefined) updateData.description = input.description;
    if (input.category !== undefined) updateData.category = input.category;
    if (input.thumbnail !== undefined) updateData.thumbnail = input.thumbnail;
    if (input.isPublic !== undefined) updateData.isPublic = input.isPublic;
    if (input.status !== undefined) updateData.status = input.status;
    if (input.styleConfig !== undefined) {
      updateData.styleConfig = JSON.stringify(input.styleConfig);
    }
    if (input.sampleContent !== undefined) updateData.sampleContent = input.sampleContent;

    const template = await prisma.articleTemplate.update({
      where: { id },
      data: updateData,
    });

    return this.mapTemplateFromDB(template);
  }

  /**
   * 删除模板
   */
  async deleteTemplate(id: string, userId: string): Promise<boolean> {
    const existing = await prisma.articleTemplate.findFirst({
      where: { id, userId, isSystem: false },
    });

    if (!existing) return false;

    await prisma.articleTemplate.update({
      where: { id },
      data: { status: 'DELETED' },
    });

    return true;
  }

  /**
   * 增加模板使用次数
   */
  async incrementUseCount(id: string): Promise<void> {
    await prisma.articleTemplate.update({
      where: { id },
      data: { useCount: { increment: 1 } },
    });
  }

  /**
   * 获取推荐模板
   */
  async getRecommendedTemplates(limit: number = 6): Promise<ArticleTemplate[]> {
    const templates = await prisma.articleTemplate.findMany({
      where: { status: 'ACTIVE', isSystem: true },
      orderBy: { useCount: 'desc' },
      take: limit,
    });

    return templates.map(this.mapTemplateFromDB);
  }

  /**
   * 获取分类列表
   */
  getCategories(): { value: TemplateCategory; label: string }[] {
    return [
      { value: 'TEXT_IMAGE', label: '图文风格' },
      { value: 'LIST', label: '列表风格' },
      { value: 'QUOTE', label: '引用风格' },
      { value: 'CARD', label: '卡片风格' },
      { value: 'MINIMAL', label: '极简风格' },
      { value: 'BUSINESS', label: '商务风格' },
      { value: 'CREATIVE', label: '创意风格' },
      { value: 'NEWS', label: '新闻风格' },
      { value: 'TECH', label: '科技风格' },
      { value: 'LIFESTYLE', label: '生活方式' },
      { value: 'OTHER', label: '其他' },
    ];
  }

  /**
   * 数据库模型映射
   */
  private mapTemplateFromDB(template: {
    id: string;
    userId: string | null;
    name: string;
    description: string | null;
    category: TemplateCategory;
    thumbnail: string | null;
    isSystem: boolean;
    isPublic: boolean;
    status: TemplateStatus;
    styleConfig: string;
    sampleContent: string | null;
    useCount: number;
    createdAt: Date;
    updatedAt: Date;
  }): ArticleTemplate {
    return {
      ...template,
      styleConfig: JSON.parse(template.styleConfig) as TemplateStyleConfig,
    };
  }
}

export const templateService = new TemplateService();
