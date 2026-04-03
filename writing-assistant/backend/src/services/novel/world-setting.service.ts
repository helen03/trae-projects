/**
 * 世界观设定服务
 */

import { prisma } from '../../models/prisma';
import {
  WorldSetting,
  CreateWorldSettingInput,
  UpdateWorldSettingInput,
  WorldCategory,
} from './types';

export class WorldSettingService {
  /**
   * 创建世界观设定
   */
  async createWorldSetting(
    bookId: string,
    userId: string,
    input: CreateWorldSettingInput
  ): Promise<WorldSetting> {
    // 验证书籍归属
    const book = await prisma.book.findFirst({
      where: { id: bookId, userId },
    });

    if (!book) {
      throw new Error('Book not found');
    }

    // 如果提供了父级ID，验证父级设定归属
    if (input.parentId) {
      const parent = await prisma.worldSetting.findFirst({
        where: { id: input.parentId, bookId },
      });
      if (!parent) {
        throw new Error('Parent setting not found');
      }
    }

    // 如果没有提供order，计算新的order
    let order = input.order;
    if (order === undefined) {
      const lastSetting = await prisma.worldSetting.findFirst({
        where: {
          bookId,
          category: input.category,
          parentId: input.parentId || null,
        },
        orderBy: { order: 'desc' },
      });
      order = lastSetting ? lastSetting.order + 1 : 0;
    }

    const setting = await prisma.worldSetting.create({
      data: {
        bookId,
        category: input.category,
        name: input.name,
        content: input.content,
        description: input.description,
        parentId: input.parentId,
        order,
      },
    });

    return setting as WorldSetting;
  }

  /**
   * 获取书籍的所有世界观设定
   */
  async getWorldSettingsByBook(
    bookId: string,
    userId: string
  ): Promise<WorldSetting[]> {
    // 验证书籍归属
    const book = await prisma.book.findFirst({
      where: { id: bookId, userId },
    });

    if (!book) {
      throw new Error('Book not found');
    }

    const settings = await prisma.worldSetting.findMany({
      where: { bookId },
      orderBy: [
        { category: 'asc' },
        { parentId: 'asc' },
        { order: 'asc' },
      ],
    });

    return settings as WorldSetting[];
  }

  /**
   * 按类别获取世界观设定
   */
  async getWorldSettingsByCategory(
    bookId: string,
    userId: string,
    category: WorldCategory
  ): Promise<WorldSetting[]> {
    // 验证书籍归属
    const book = await prisma.book.findFirst({
      where: { id: bookId, userId },
    });

    if (!book) {
      throw new Error('Book not found');
    }

    const settings = await prisma.worldSetting.findMany({
      where: { bookId, category },
      orderBy: [
        { parentId: 'asc' },
        { order: 'asc' },
      ],
    });

    return settings as WorldSetting[];
  }

  /**
   * 获取世界观设定树形结构
   */
  async getWorldSettingTree(
    bookId: string,
    userId: string
  ): Promise<Array<WorldSetting & { children: WorldSetting[] }>> {
    // 验证书籍归属
    const book = await prisma.book.findFirst({
      where: { id: bookId, userId },
    });

    if (!book) {
      throw new Error('Book not found');
    }

    // 获取所有顶级设定（没有父级）
    const rootSettings = await prisma.worldSetting.findMany({
      where: { bookId, parentId: null },
      orderBy: [
        { category: 'asc' },
        { order: 'asc' },
      ],
      include: {
        children: {
          orderBy: { order: 'asc' },
          include: {
            children: {
              orderBy: { order: 'asc' },
            },
          },
        },
      },
    });

    return rootSettings as unknown as Array<WorldSetting & { children: WorldSetting[] }>;
  }

  /**
   * 获取单个世界观设定详情
   */
  async getWorldSettingById(
    settingId: string,
    bookId: string,
    userId: string
  ): Promise<(WorldSetting & { children: WorldSetting[] }) | null> {
    // 验证书籍归属
    const book = await prisma.book.findFirst({
      where: { id: bookId, userId },
    });

    if (!book) {
      throw new Error('Book not found');
    }

    const setting = await prisma.worldSetting.findFirst({
      where: { id: settingId, bookId },
      include: {
        children: {
          orderBy: { order: 'asc' },
        },
      },
    });

    return setting as unknown as (WorldSetting & { children: WorldSetting[] }) | null;
  }

  /**
   * 更新世界观设定
   */
  async updateWorldSetting(
    settingId: string,
    bookId: string,
    userId: string,
    input: UpdateWorldSettingInput
  ): Promise<WorldSetting> {
    // 验证书籍归属
    const book = await prisma.book.findFirst({
      where: { id: bookId, userId },
    });

    if (!book) {
      throw new Error('Book not found');
    }

    // 如果更新父级ID，验证父级设定归属
    if (input.parentId !== undefined) {
      if (input.parentId === settingId) {
        throw new Error('Cannot set self as parent');
      }
      if (input.parentId) {
        const parent = await prisma.worldSetting.findFirst({
          where: { id: input.parentId, bookId },
        });
        if (!parent) {
          throw new Error('Parent setting not found');
        }
        // 检查是否会导致循环引用
        const wouldCreateCycle = await this.wouldCreateCycle(
          settingId,
          input.parentId
        );
        if (wouldCreateCycle) {
          throw new Error('Cannot create circular reference');
        }
      }
    }

    const setting = await prisma.worldSetting.update({
      where: { id: settingId },
      data: input,
    });

    return setting as WorldSetting;
  }

  /**
   * 检查是否会导致循环引用
   */
  private async wouldCreateCycle(
    settingId: string,
    newParentId: string
  ): Promise<boolean> {
    let currentId: string | null = newParentId;
    const visited = new Set<string>();

    while (currentId) {
      if (currentId === settingId) {
        return true;
      }
      if (visited.has(currentId)) {
        return true;
      }
      visited.add(currentId);

      const parent = await prisma.worldSetting.findUnique({
        where: { id: currentId },
        select: { parentId: true },
      });
      currentId = parent?.parentId || null;
    }

    return false;
  }

  /**
   * 删除世界观设定
   */
  async deleteWorldSetting(
    settingId: string,
    bookId: string,
    userId: string
  ): Promise<void> {
    // 验证书籍归属
    const book = await prisma.book.findFirst({
      where: { id: bookId, userId },
    });

    if (!book) {
      throw new Error('Book not found');
    }

    await prisma.worldSetting.deleteMany({
      where: { id: settingId, bookId },
    });
  }

  /**
   * 重新排序世界观设定
   */
  async reorderWorldSettings(
    bookId: string,
    userId: string,
    category: WorldCategory,
    settingIds: string[]
  ): Promise<void> {
    // 验证书籍归属
    const book = await prisma.book.findFirst({
      where: { id: bookId, userId },
    });

    if (!book) {
      throw new Error('Book not found');
    }

    // 使用事务批量更新顺序
    const updates = settingIds.map((settingId, index) =>
      prisma.worldSetting.updateMany({
        where: { id: settingId, bookId, category },
        data: { order: index },
      })
    );

    await prisma.$transaction(updates);
  }

  /**
   * 搜索世界观设定
   */
  async searchWorldSettings(
    bookId: string,
    userId: string,
    query: string
  ): Promise<WorldSetting[]> {
    // 验证书籍归属
    const book = await prisma.book.findFirst({
      where: { id: bookId, userId },
    });

    if (!book) {
      throw new Error('Book not found');
    }

    const settings = await prisma.worldSetting.findMany({
      where: {
        bookId,
        OR: [
          { name: { contains: query, mode: 'insensitive' } },
          { content: { contains: query, mode: 'insensitive' } },
          { description: { contains: query, mode: 'insensitive' } },
        ],
      },
      orderBy: [
        { category: 'asc' },
        { order: 'asc' },
      ],
    });

    return settings as WorldSetting[];
  }

  /**
   * 获取世界观模板
   */
  getWorldSettingTemplates(): Array<{
    category: WorldCategory;
    name: string;
    description: string;
    template: string;
  }> {
    return [
      {
        category: 'OVERVIEW',
        name: '世界概述',
        description: '对整个世界的总体描述',
        template: `# 世界概述

## 基本信息
- 世界名称：
- 时代背景：
- 整体氛围：

## 核心特色
（描述这个世界最独特的地方）

## 主要冲突
（世界面临的主要矛盾或冲突）
`,
      },
      {
        category: 'GEOGRAPHY',
        name: '地理环境',
        description: '地形、气候、自然资源等',
        template: `# 地理环境

## 地形特征
（山脉、河流、平原、海洋等）

## 气候特点
（不同地区的气候类型）

## 重要地点
- 地点1：
- 地点2：
`,
      },
      {
        category: 'HISTORY',
        name: '历史背景',
        description: '世界的历史发展脉络',
        template: `# 历史背景

## 古代史
（远古时期到文明兴起）

## 近代史
（近几百年的重大事件）

## 现代史
（当前时代前几十年）

## 重大历史事件
1. 事件1：
2. 事件2：
`,
      },
      {
        category: 'CULTURE',
        name: '文化习俗',
        description: '语言、艺术、传统、节日等',
        template: `# 文化习俗

## 语言
（主要语言、方言等）

## 艺术形式
（音乐、绘画、文学等）

## 传统节日
- 节日1：
- 节日2：

## 风俗习惯
（日常生活习俗、礼仪等）
`,
      },
      {
        category: 'POLITICS',
        name: '政治体系',
        description: '政府结构、权力分配等',
        template: `# 政治体系

## 政体类型
（君主制、共和制等）

## 权力结构
（各级政府的权力分配）

## 主要势力
- 势力1：
- 势力2：

## 法律体系
（法律的基本特征）
`,
      },
      {
        category: 'ECONOMY',
        name: '经济体系',
        description: '货币、贸易、产业等',
        template: `# 经济体系

## 货币系统
（货币种类、价值等）

## 主要产业
- 产业1：
- 产业2：

## 贸易情况
（主要贸易路线、商品）

## 贫富差距
（社会阶层与经济状况）
`,
      },
      {
        category: 'MAGIC_SYSTEM',
        name: '魔法/能力体系',
        description: '超自然力量的规则',
        template: `# 魔法/能力体系

## 力量来源
（魔法/能力的来源）

## 使用规则
（使用条件、限制等）

## 能力分级
（不同等级的能力差异）

## 副作用/代价
（使用能力的代价）
`,
      },
      {
        category: 'TECHNOLOGY',
        name: '科技水平',
        description: '技术发展程度',
        template: `# 科技水平

## 整体水平
（相当于现实哪个时代）

## 主要技术
- 技术1：
- 技术2：

## 技术限制
（无法实现的科技）

## 独特技术
（这个世界特有的技术）
`,
      },
      {
        category: 'RACES',
        name: '种族/物种',
        description: '智慧生物的种类',
        template: `# 种族/物种

## 主要种族
- 种族1：
  - 特征：
  - 分布：
  - 文化：

## 种族关系
（不同种族间的相处方式）
`,
      },
      {
        category: 'ORGANIZATIONS',
        name: '组织/势力',
        description: '重要的团体和组织',
        template: `# 组织/势力

## 组织1
- 名称：
- 性质：
- 目标：
- 成员：
- 影响力：
`,
      },
      {
        category: 'LOCATIONS',
        name: '地点/场景',
        description: '重要的地点详细描述',
        template: `# 地点/场景

## 地点名称

### 基本信息
- 位置：
- 类型：
- 规模：

### 外观描述
（视觉上的特征）

### 历史背景
（该地点的历史）

### 重要作用
（在故事中的作用）
`,
      },
      {
        category: 'ITEMS',
        name: '物品/道具',
        description: '重要的物品和道具',
        template: `# 物品/道具

## 物品名称

### 外观
（物品的外观描述）

### 功能
（物品的作用）

### 来源
（物品的来历）

### 重要性
（在故事中的重要性）
`,
      },
      {
        category: 'LANGUAGES',
        name: '语言',
        description: '语言系统详细设定',
        template: `# 语言

## 语言名称

### 基本特征
- 使用人群：
- 分布地区：

### 语言特点
（发音、语法、词汇特点）

### 常用词汇
- 词汇1：含义
- 词汇2：含义
`,
      },
      {
        category: 'RELIGIONS',
        name: '宗教/信仰',
        description: '宗教信仰体系',
        template: `# 宗教/信仰

## 宗教名称

### 核心信仰
（主要教义）

### 神祇体系
（信仰的神灵）

### 仪式习俗
（宗教仪式）

### 影响力
（在社会中的地位）
`,
      },
      {
        category: 'CONFLICTS',
        name: '冲突/矛盾',
        description: '世界中的主要冲突',
        template: `# 冲突/矛盾

## 冲突1

### 冲突双方
（涉及的主要势力）

### 冲突根源
（冲突的起因）

### 当前状态
（冲突的发展阶段）

### 可能影响
（对故事的潜在影响）
`,
      },
    ];
  }
}

export const worldSettingService = new WorldSettingService();
