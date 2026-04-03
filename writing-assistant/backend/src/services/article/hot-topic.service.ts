/**
 * 热点话题追踪服务
 * 集成多个热点API，提供热点话题抓取和管理功能
 */

import { PrismaClient, Prisma } from '@prisma/client';
import axios from 'axios';
import {
  HotTopic,
  HotTopicFilter,
  HotTopicSource,
  FetchHotTopicsOptions,
  HotTopicListResponse,
} from './types';

const prisma = new PrismaClient();

// 热点数据源配置
const HOT_TOPIC_SOURCES: Record<string, { name: string; icon: string; fetcher: () => Promise<Partial<HotTopic>[]> }> = {
  weibo: {
    name: '微博热搜',
    icon: '🔥',
    fetcher: fetchWeiboHotTopics,
  },
  zhihu: {
    name: '知乎热榜',
    icon: '📚',
    fetcher: fetchZhihuHotTopics,
  },
  baidu: {
    name: '百度热搜',
    icon: '🔍',
    fetcher: fetchBaiduHotTopics,
  },
  toutiao: {
    name: '今日头条',
    icon: '📰',
    fetcher: fetchToutiaoHotTopics,
  },
  douyin: {
    name: '抖音热榜',
    icon: '🎵',
    fetcher: fetchDouyinHotTopics,
  },
  bilibili: {
    name: 'B站热门',
    icon: '📺',
    fetcher: fetchBilibiliHotTopics,
  },
};

// ==================== 热点数据抓取函数 ====================

/**
 * 抓取微博热搜
 * 使用第三方API或爬虫获取
 */
async function fetchWeiboHotTopics(): Promise<Partial<HotTopic>[]> {
  try {
    // 这里使用示例数据，实际项目中应调用真实API
    // const response = await axios.get('https://api.example.com/weibo/hot');
    // return response.data.data.map(...);

    // 模拟数据
    return [
      { title: '科技创新推动经济发展', hotScore: 98.5, rank: 1, category: '科技' },
      { title: '春节旅游热度创新高', hotScore: 95.2, rank: 2, category: '旅游' },
      { title: '新能源汽车销量突破', hotScore: 92.8, rank: 3, category: '汽车' },
      { title: '人工智能应用新进展', hotScore: 89.5, rank: 4, category: '科技' },
      { title: '健康饮食新趋势', hotScore: 87.3, rank: 5, category: '健康' },
      { title: '教育改革新政策', hotScore: 85.1, rank: 6, category: '教育' },
      { title: '环保行动全民参与', hotScore: 82.9, rank: 7, category: '环保' },
      { title: '数字经济蓬勃发展', hotScore: 80.5, rank: 8, category: '经济' },
      { title: '文化传承与创新', hotScore: 78.3, rank: 9, category: '文化' },
      { title: '智慧城市新建设', hotScore: 76.1, rank: 10, category: '科技' },
    ].map(item => ({
      ...item,
      source: 'weibo',
      sourceUrl: `https://s.weibo.com/weibo?q=${encodeURIComponent(item.title!)}`,
      summary: `微博热搜：${item.title}`,
      tags: [item.category!],
      images: [],
    }));
  } catch (error) {
    console.error('抓取微博热搜失败:', error);
    return [];
  }
}

/**
 * 抓取知乎热榜
 */
async function fetchZhihuHotTopics(): Promise<Partial<HotTopic>[]> {
  try {
    return [
      { title: '如何评价最新发布的科技产品？', hotScore: 96.3, rank: 1, category: '科技', discussCount: 5234 },
      { title: '有哪些值得推荐的旅行目的地？', hotScore: 93.7, rank: 2, category: '旅游', discussCount: 3891 },
      { title: '职场新人如何快速成长？', hotScore: 91.2, rank: 3, category: '职场', discussCount: 4521 },
      { title: '如何看待当前的就业形势？', hotScore: 88.9, rank: 4, category: '社会', discussCount: 6789 },
      { title: '学习编程的最佳路径是什么？', hotScore: 86.5, rank: 5, category: '教育', discussCount: 3234 },
      { title: '如何保持高效的工作状态？', hotScore: 84.2, rank: 6, category: '职场', discussCount: 2890 },
      { title: '投资理财有哪些注意事项？', hotScore: 81.8, rank: 7, category: '财经', discussCount: 4156 },
      { title: '健康饮食的科学方法', hotScore: 79.5, rank: 8, category: '健康', discussCount: 2678 },
      { title: '如何培养良好的阅读习惯？', hotScore: 77.3, rank: 9, category: '文化', discussCount: 1987 },
      { title: '未来十年的发展趋势预测', hotScore: 75.1, rank: 10, category: '未来', discussCount: 5432 },
    ].map(item => ({
      ...item,
      source: 'zhihu',
      sourceUrl: `https://www.zhihu.com/search?type=content&q=${encodeURIComponent(item.title!)}`,
      summary: `知乎讨论：${item.title}，已有 ${item.discussCount} 个回答`,
      tags: [item.category!],
      images: [],
    }));
  } catch (error) {
    console.error('抓取知乎热榜失败:', error);
    return [];
  }
}

/**
 * 抓取百度热搜
 */
async function fetchBaiduHotTopics(): Promise<Partial<HotTopic>[]> {
  try {
    return [
      { title: '全国天气预警信息', hotScore: 97.8, rank: 1, category: '民生', readCount: 12500000 },
      { title: '最新政策法规解读', hotScore: 94.5, rank: 2, category: '政策', readCount: 9800000 },
      { title: '医疗健康知识科普', hotScore: 92.1, rank: 3, category: '健康', readCount: 8700000 },
      { title: '教育资源均衡配置', hotScore: 89.7, rank: 4, category: '教育', readCount: 7600000 },
      { title: '交通出行便民措施', hotScore: 87.4, rank: 5, category: '交通', readCount: 6500000 },
      { title: '就业创业扶持政策', hotScore: 85.2, rank: 6, category: '就业', readCount: 5400000 },
      { title: '文化娱乐活动推荐', hotScore: 82.9, rank: 7, category: '娱乐', readCount: 4800000 },
      { title: '科技创新成果展示', hotScore: 80.6, rank: 8, category: '科技', readCount: 4200000 },
      { title: '环境保护行动倡议', hotScore: 78.3, rank: 9, category: '环保', readCount: 3600000 },
      { title: '消费者权益保护', hotScore: 76.1, rank: 10, category: '消费', readCount: 3200000 },
    ].map(item => ({
      ...item,
      source: 'baidu',
      sourceUrl: `https://www.baidu.com/s?wd=${encodeURIComponent(item.title!)}`,
      summary: `百度搜索：${item.title}，搜索指数 ${item.readCount}`,
      tags: [item.category!],
      images: [],
    }));
  } catch (error) {
    console.error('抓取百度热搜失败:', error);
    return [];
  }
}

/**
 * 抓取今日头条热榜
 */
async function fetchToutiaoHotTopics(): Promise<Partial<HotTopic>[]> {
  try {
    return [
      { title: '本地新闻快讯', hotScore: 95.6, rank: 1, category: '本地' },
      { title: '国际国内大事', hotScore: 93.2, rank: 2, category: '国际' },
      { title: '财经市场动态', hotScore: 90.8, rank: 3, category: '财经' },
      { title: '体育赛事报道', hotScore: 88.5, rank: 4, category: '体育' },
      { title: '娱乐明星八卦', hotScore: 86.3, rank: 5, category: '娱乐' },
      { title: '科技数码评测', hotScore: 84.1, rank: 6, category: '数码' },
      { title: '美食探店推荐', hotScore: 81.9, rank: 7, category: '美食' },
      { title: '时尚穿搭指南', hotScore: 79.7, rank: 8, category: '时尚' },
      { title: '家居装修经验', hotScore: 77.5, rank: 9, category: '家居' },
      { title: '汽车选购攻略', hotScore: 75.3, rank: 10, category: '汽车' },
    ].map(item => ({
      ...item,
      source: 'toutiao',
      sourceUrl: `https://www.toutiao.com/search/?keyword=${encodeURIComponent(item.title!)}`,
      summary: `今日头条：${item.title}`,
      tags: [item.category!],
      images: [],
    }));
  } catch (error) {
    console.error('抓取今日头条热榜失败:', error);
    return [];
  }
}

/**
 * 抓取抖音热榜
 */
async function fetchDouyinHotTopics(): Promise<Partial<HotTopic>[]> {
  try {
    return [
      { title: '热门挑战赛', hotScore: 99.2, rank: 1, category: '挑战' },
      { title: '创意短视频', hotScore: 96.8, rank: 2, category: '创意' },
      { title: '音乐舞蹈', hotScore: 94.5, rank: 3, category: '音乐' },
      { title: '美食制作', hotScore: 92.3, rank: 4, category: '美食' },
      { title: '萌宠日常', hotScore: 90.1, rank: 5, category: '萌宠' },
      { title: '搞笑段子', hotScore: 87.9, rank: 6, category: '搞笑' },
      { title: '知识科普', hotScore: 85.7, rank: 7, category: '知识' },
      { title: '生活技巧', hotScore: 83.5, rank: 8, category: '生活' },
      { title: '旅行vlog', hotScore: 81.3, rank: 9, category: '旅行' },
      { title: '时尚变装', hotScore: 79.1, rank: 10, category: '时尚' },
    ].map(item => ({
      ...item,
      source: 'douyin',
      sourceUrl: `https://www.douyin.com/search/${encodeURIComponent(item.title!)}`,
      summary: `抖音热榜：${item.title}`,
      tags: [item.category!],
      images: [],
    }));
  } catch (error) {
    console.error('抓取抖音热榜失败:', error);
    return [];
  }
}

/**
 * 抓取B站热门
 */
async function fetchBilibiliHotTopics(): Promise<Partial<HotTopic>[]> {
  try {
    return [
      { title: '热门动画推荐', hotScore: 94.7, rank: 1, category: '动画' },
      { title: '游戏实况解说', hotScore: 92.4, rank: 2, category: '游戏' },
      { title: '科技数码评测', hotScore: 90.2, rank: 3, category: '科技' },
      { title: '学习教程分享', hotScore: 88.0, rank: 4, category: '学习' },
      { title: '音乐舞蹈表演', hotScore: 85.8, rank: 5, category: '音乐' },
      { title: '影视剪辑解说', hotScore: 83.6, rank: 6, category: '影视' },
      { title: '生活日常记录', hotScore: 81.4, rank: 7, category: '生活' },
      { title: '美食探店测评', hotScore: 79.2, rank: 8, category: '美食' },
      { title: '鬼畜搞笑视频', hotScore: 77.0, rank: 9, category: '鬼畜' },
      { title: '知识科普讲解', hotScore: 74.8, rank: 10, category: '知识' },
    ].map(item => ({
      ...item,
      source: 'bilibili',
      sourceUrl: `https://search.bilibili.com/all?keyword=${encodeURIComponent(item.title!)}`,
      summary: `B站热门：${item.title}`,
      tags: [item.category!],
      images: [],
    }));
  } catch (error) {
    console.error('抓取B站热门失败:', error);
    return [];
  }
}

// ==================== 热点话题服务类 ====================

export class HotTopicService {
  /**
   * 获取热点数据源列表
   */
  getSources(): HotTopicSource[] {
    return Object.entries(HOT_TOPIC_SOURCES).map(([id, config]) => ({
      id,
      name: config.name,
      icon: config.icon,
      enabled: true,
    }));
  }

  /**
   * 抓取并保存热点话题
   */
  async fetchAndSaveHotTopics(options: FetchHotTopicsOptions = {}): Promise<number> {
    const { sources = Object.keys(HOT_TOPIC_SOURCES), limit = 50 } = options;

    const allTopics: Partial<HotTopic>[] = [];

    for (const sourceId of sources) {
      const source = HOT_TOPIC_SOURCES[sourceId];
      if (!source) continue;

      try {
        const topics = await source.fetcher();
        allTopics.push(...topics.slice(0, Math.ceil(limit / sources.length)));
      } catch (error) {
        console.error(`抓取 ${sourceId} 热点失败:`, error);
      }
    }

    // 设置过期时间为24小时后
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    // 保存到数据库
    let savedCount = 0;
    for (const topic of allTopics) {
      try {
        await prisma.hotTopic.upsert({
          where: {
            // 使用复合唯一约束：标题+来源
            id: `${topic.source}_${topic.title}`,
          },
          update: {
            hotScore: topic.hotScore,
            rank: topic.rank,
            readCount: topic.readCount,
            discussCount: topic.discussCount,
            expiresAt,
            updatedAt: new Date(),
          },
          create: {
            id: `${topic.source}_${topic.title}`,
            title: topic.title!,
            summary: topic.summary || null,
            source: topic.source!,
            sourceUrl: topic.sourceUrl || null,
            category: topic.category || null,
            hotScore: topic.hotScore || 0,
            rank: topic.rank || null,
            readCount: topic.readCount || null,
            discussCount: topic.discussCount || null,
            tags: topic.tags || [],
            images: topic.images || [],
            fetchedAt: new Date(),
            expiresAt,
            isRead: false,
            isFavorite: false,
          },
        });
        savedCount++;
      } catch (error) {
        console.error('保存热点话题失败:', error);
      }
    }

    console.log(`成功保存 ${savedCount} 条热点话题`);
    return savedCount;
  }

  /**
   * 获取热点话题列表
   */
  async getHotTopics(
    userId: string | null,
    filter: HotTopicFilter = {},
    page: number = 1,
    limit: number = 20
  ): Promise<HotTopicListResponse> {
    const where: Prisma.HotTopicWhereInput = {
      expiresAt: { gt: new Date() },
    };

    if (filter.source) {
      where.source = filter.source;
    }

    if (filter.category) {
      where.category = filter.category;
    }

    if (filter.isFavorite !== undefined && userId) {
      where.userId = userId;
      where.isFavorite = filter.isFavorite;
    }

    if (filter.startDate) {
      where.fetchedAt = { gte: filter.startDate };
    }

    if (filter.endDate) {
      where.fetchedAt = { ...((where.fetchedAt as object) || {}), lte: filter.endDate };
    }

    const [topics, total] = await Promise.all([
      prisma.hotTopic.findMany({
        where,
        orderBy: [{ hotScore: 'desc' }, { fetchedAt: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.hotTopic.count({ where }),
    ]);

    // 获取最后更新时间
    const lastUpdated = await prisma.hotTopic.findFirst({
      orderBy: { fetchedAt: 'desc' },
      select: { fetchedAt: true },
    });

    return {
      data: topics,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      sources: this.getSources(),
      lastUpdated: lastUpdated?.fetchedAt || new Date(),
    };
  }

  /**
   * 获取单个热点话题
   */
  async getHotTopicById(id: string): Promise<HotTopic | null> {
    return await prisma.hotTopic.findUnique({
      where: { id },
    });
  }

  /**
   * 标记热点为已读
   */
  async markAsRead(id: string, userId: string): Promise<boolean> {
    try {
      await prisma.hotTopic.updateMany({
        where: { id, userId },
        data: { isRead: true },
      });
      return true;
    } catch (error) {
      console.error('标记已读失败:', error);
      return false;
    }
  }

  /**
   * 收藏/取消收藏热点
   */
  async toggleFavorite(id: string, userId: string): Promise<boolean> {
    try {
      const topic = await prisma.hotTopic.findFirst({
        where: { id, userId },
      });

      if (!topic) {
        // 如果用户没有这条记录，创建一条用户专属的副本
        const originalTopic = await prisma.hotTopic.findUnique({
          where: { id },
        });

        if (!originalTopic) return false;

        await prisma.hotTopic.create({
          data: {
            ...originalTopic,
            id: `${id}_user_${userId}`,
            userId,
            isFavorite: true,
            isRead: false,
            createdAt: new Date(),
            updatedAt: new Date(),
          },
        });
      } else {
        await prisma.hotTopic.updateMany({
          where: { id, userId },
          data: { isFavorite: !topic.isFavorite },
        });
      }

      return true;
    } catch (error) {
      console.error('切换收藏状态失败:', error);
      return false;
    }
  }

  /**
   * 根据热点创建文章草稿
   */
  async createDraftFromHotTopic(
    hotTopicId: string,
    userId: string
  ): Promise<{ title: string; content: string; tags: string[] } | null> {
    const topic = await prisma.hotTopic.findUnique({
      where: { id: hotTopicId },
    });

    if (!topic) return null;

    return {
      title: topic.title,
      content: `<h1>${topic.title}</h1>
<p>${topic.summary || '暂无摘要'}</p>
<p>来源：${HOT_TOPIC_SOURCES[topic.source]?.name || topic.source}</p>
<p>热度：${topic.hotScore.toFixed(1)}</p>
<hr />
<p>在这里开始写作...</p>`,
      tags: topic.tags,
    };
  }

  /**
   * 获取推荐话题（基于热度）
   */
  async getRecommendedTopics(limit: number = 5): Promise<HotTopic[]> {
    return await prisma.hotTopic.findMany({
      where: {
        expiresAt: { gt: new Date() },
      },
      orderBy: { hotScore: 'desc' },
      take: limit,
    });
  }

  /**
   * 搜索热点话题
   */
  async searchHotTopics(query: string, limit: number = 10): Promise<HotTopic[]> {
    return await prisma.hotTopic.findMany({
      where: {
        expiresAt: { gt: new Date() },
        OR: [
          { title: { contains: query, mode: 'insensitive' } },
          { summary: { contains: query, mode: 'insensitive' } },
          { category: { contains: query, mode: 'insensitive' } },
        ],
      },
      orderBy: { hotScore: 'desc' },
      take: limit,
    });
  }

  /**
   * 清理过期热点
   */
  async cleanExpiredTopics(): Promise<number> {
    const result = await prisma.hotTopic.deleteMany({
      where: {
        expiresAt: { lt: new Date() },
        isFavorite: false,
      },
    });

    console.log(`清理了 ${result.count} 条过期热点话题`);
    return result.count;
  }
}

export const hotTopicService = new HotTopicService();
