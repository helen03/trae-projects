/**
 * 小说创作场景 - 类型定义
 */

import {
  BookStatus,
  ChapterStatus,
  CharacterRole,
  Gender,
  RelationType,
  PlotImportance,
  PlotStatus,
  NodeType,
  NodeStatus,
  EdgeType,
  WorldCategory,
} from '@prisma/client';

// ==================== 书籍相关类型 ====================

export interface Book {
  id: string;
  userId: string;
  title: string;
  subtitle?: string | null;
  description?: string | null;
  coverImage?: string | null;
  status: BookStatus;
  wordCount: number;
  targetWordCount?: number | null;
  genre?: string | null;
  tags: string[];
  createdAt: Date;
  updatedAt: Date;
  completedAt?: Date | null;
}

export interface CreateBookInput {
  title: string;
  subtitle?: string;
  description?: string;
  coverImage?: string;
  genre?: string;
  tags?: string[];
  targetWordCount?: number;
}

export interface UpdateBookInput {
  title?: string;
  subtitle?: string;
  description?: string;
  coverImage?: string;
  status?: BookStatus;
  genre?: string;
  tags?: string[];
  targetWordCount?: number;
}

// ==================== 章节相关类型 ====================

export interface Chapter {
  id: string;
  bookId: string;
  title: string;
  content?: string | null;
  summary?: string | null;
  order: number;
  wordCount: number;
  status: ChapterStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateChapterInput {
  title: string;
  content?: string;
  summary?: string;
  order?: number;
}

export interface UpdateChapterInput {
  title?: string;
  content?: string;
  summary?: string;
  order?: number;
  status?: ChapterStatus;
}

export interface ReorderChaptersInput {
  chapterIds: string[];
}

// ==================== 角色相关类型 ====================

export interface Character {
  id: string;
  bookId: string;
  name: string;
  aliases: string[];
  avatar?: string | null;
  role: CharacterRole;
  gender?: Gender | null;
  age?: string | null;
  birthday?: string | null;
  occupation?: string | null;
  appearance?: string | null;
  personality?: string | null;
  background?: string | null;
  goals?: string | null;
  conflicts?: string | null;
  relationships?: string | null;
  notes?: string | null;
  importance: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateCharacterInput {
  name: string;
  aliases?: string[];
  avatar?: string;
  role?: CharacterRole;
  gender?: Gender;
  age?: string;
  birthday?: string;
  occupation?: string;
  appearance?: string;
  personality?: string;
  background?: string;
  goals?: string;
  conflicts?: string;
  relationships?: string;
  notes?: string;
  importance?: number;
}

export interface UpdateCharacterInput {
  name?: string;
  aliases?: string[];
  avatar?: string;
  role?: CharacterRole;
  gender?: Gender;
  age?: string;
  birthday?: string;
  occupation?: string;
  appearance?: string;
  personality?: string;
  background?: string;
  goals?: string;
  conflicts?: string;
  relationships?: string;
  notes?: string;
  importance?: number;
}

// ==================== 角色关系相关类型 ====================

export interface CharacterRelation {
  id: string;
  bookId: string;
  fromId: string;
  toId: string;
  type: RelationType;
  description?: string | null;
  strength: number;
  isBidirectional: boolean;
  createdAt: Date;
  updatedAt: Date;
  from?: Character;
  to?: Character;
}

export interface CreateCharacterRelationInput {
  fromId: string;
  toId: string;
  type: RelationType;
  description?: string;
  strength?: number;
  isBidirectional?: boolean;
}

export interface UpdateCharacterRelationInput {
  type?: RelationType;
  description?: string;
  strength?: number;
  isBidirectional?: boolean;
}

// ==================== 情节线相关类型 ====================

export interface Plot {
  id: string;
  bookId: string;
  name: string;
  description?: string | null;
  color: string;
  importance: PlotImportance;
  status: PlotStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreatePlotInput {
  name: string;
  description?: string;
  color?: string;
  importance?: PlotImportance;
}

export interface UpdatePlotInput {
  name?: string;
  description?: string;
  color?: string;
  importance?: PlotImportance;
  status?: PlotStatus;
}

// ==================== 情节节点相关类型 ====================

export interface PlotNode {
  id: string;
  bookId: string;
  plotId: string;
  chapterId?: string | null;
  title: string;
  description?: string | null;
  type: NodeType;
  positionX: number;
  positionY: number;
  status: NodeStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreatePlotNodeInput {
  plotId: string;
  chapterId?: string;
  title: string;
  description?: string;
  type?: NodeType;
  positionX: number;
  positionY: number;
}

export interface UpdatePlotNodeInput {
  plotId?: string;
  chapterId?: string;
  title?: string;
  description?: string;
  type?: NodeType;
  positionX?: number;
  positionY?: number;
  status?: NodeStatus;
}

// ==================== 情节边相关类型 ====================

export interface PlotEdge {
  id: string;
  bookId: string;
  sourceId: string;
  targetId: string;
  label?: string | null;
  type: EdgeType;
  createdAt: Date;
}

export interface CreatePlotEdgeInput {
  sourceId: string;
  targetId: string;
  label?: string;
  type?: EdgeType;
}

export interface UpdatePlotEdgeInput {
  label?: string;
  type?: EdgeType;
}

// ==================== 世界观设定相关类型 ====================

export interface WorldSetting {
  id: string;
  bookId: string;
  category: WorldCategory;
  name: string;
  content: string;
  description?: string | null;
  parentId?: string | null;
  order: number;
  createdAt: Date;
  updatedAt: Date;
  children?: WorldSetting[];
}

export interface CreateWorldSettingInput {
  category: WorldCategory;
  name: string;
  content: string;
  description?: string;
  parentId?: string;
  order?: number;
}

export interface UpdateWorldSettingInput {
  category?: WorldCategory;
  name?: string;
  content?: string;
  description?: string;
  parentId?: string;
  order?: number;
}

// ==================== 导出枚举 ====================

export {
  BookStatus,
  ChapterStatus,
  CharacterRole,
  Gender,
  RelationType,
  PlotImportance,
  PlotStatus,
  NodeType,
  NodeStatus,
  EdgeType,
  WorldCategory,
};
