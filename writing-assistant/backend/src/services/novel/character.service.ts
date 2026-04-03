/**
 * 角色管理服务
 */

import { prisma } from '../../models/prisma';
import {
  Character,
  CreateCharacterInput,
  UpdateCharacterInput,
  CharacterRelation,
  CreateCharacterRelationInput,
  UpdateCharacterRelationInput,
} from './types';

export class CharacterService {
  /**
   * 创建角色
   */
  async createCharacter(
    bookId: string,
    userId: string,
    input: CreateCharacterInput
  ): Promise<Character> {
    // 验证书籍归属
    const book = await prisma.book.findFirst({
      where: { id: bookId, userId },
    });

    if (!book) {
      throw new Error('Book not found');
    }

    const character = await prisma.character.create({
      data: {
        bookId,
        name: input.name,
        aliases: input.aliases || [],
        avatar: input.avatar,
        role: input.role || 'SUPPORTING',
        gender: input.gender,
        age: input.age,
        birthday: input.birthday,
        occupation: input.occupation,
        appearance: input.appearance,
        personality: input.personality,
        background: input.background,
        goals: input.goals,
        conflicts: input.conflicts,
        relationships: input.relationships,
        notes: input.notes,
        importance: input.importance || 3,
      },
    });

    return character as Character;
  }

  /**
   * 获取书籍的所有角色
   */
  async getCharactersByBook(
    bookId: string,
    userId: string
  ): Promise<Character[]> {
    // 验证书籍归属
    const book = await prisma.book.findFirst({
      where: { id: bookId, userId },
    });

    if (!book) {
      throw new Error('Book not found');
    }

    const characters = await prisma.character.findMany({
      where: { bookId },
      orderBy: [{ importance: 'desc' }, { createdAt: 'asc' }],
    });

    return characters as Character[];
  }

  /**
   * 获取单个角色详情（包含关系）
   */
  async getCharacterById(
    characterId: string,
    bookId: string,
    userId: string
  ): Promise<(Character & { relations: CharacterRelation[] }) | null> {
    // 验证书籍归属
    const book = await prisma.book.findFirst({
      where: { id: bookId, userId },
    });

    if (!book) {
      throw new Error('Book not found');
    }

    const character = await prisma.character.findFirst({
      where: { id: characterId, bookId },
      include: {
        relationsFrom: {
          include: {
            to: {
              select: {
                id: true,
                name: true,
                avatar: true,
                role: true,
              },
            },
          },
        },
        relationsTo: {
          include: {
            from: {
              select: {
                id: true,
                name: true,
                avatar: true,
                role: true,
              },
            },
          },
        },
      },
    });

    if (!character) return null;

    // 合并双向关系
    const relations = [
      ...character.relationsFrom.map((r: any) => ({
        ...r,
        direction: 'outgoing' as const,
        relatedCharacter: r.to,
      })),
      ...character.relationsTo.map((r: any) => ({
        ...r,
        direction: 'incoming' as const,
        relatedCharacter: r.from,
      })),
    ];

    return {
      ...character,
      relations: relations as CharacterRelation[],
    };
  }

  /**
   * 更新角色
   */
  async updateCharacter(
    characterId: string,
    bookId: string,
    userId: string,
    input: UpdateCharacterInput
  ): Promise<Character> {
    // 验证书籍归属
    const book = await prisma.book.findFirst({
      where: { id: bookId, userId },
    });

    if (!book) {
      throw new Error('Book not found');
    }

    const character = await prisma.character.update({
      where: { id: characterId },
      data: input,
    });

    return character as Character;
  }

  /**
   * 删除角色
   */
  async deleteCharacter(
    characterId: string,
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

    await prisma.character.deleteMany({
      where: { id: characterId, bookId },
    });
  }

  // ==================== 角色关系管理 ====================

  /**
   * 创建角色关系
   */
  async createCharacterRelation(
    bookId: string,
    userId: string,
    input: CreateCharacterRelationInput
  ): Promise<CharacterRelation> {
    // 验证书籍归属
    const book = await prisma.book.findFirst({
      where: { id: bookId, userId },
    });

    if (!book) {
      throw new Error('Book not found');
    }

    // 验证角色是否存在且属于该书籍
    const [fromCharacter, toCharacter] = await Promise.all([
      prisma.character.findFirst({
        where: { id: input.fromId, bookId },
      }),
      prisma.character.findFirst({
        where: { id: input.toId, bookId },
      }),
    ]);

    if (!fromCharacter || !toCharacter) {
      throw new Error('Character not found');
    }

    const relation = await prisma.characterRelation.create({
      data: {
        bookId,
        fromId: input.fromId,
        toId: input.toId,
        type: input.type,
        description: input.description,
        strength: input.strength || 3,
        isBidirectional: input.isBidirectional || false,
      },
      include: {
        from: {
          select: {
            id: true,
            name: true,
            avatar: true,
            role: true,
          },
        },
        to: {
          select: {
            id: true,
            name: true,
            avatar: true,
            role: true,
          },
        },
      },
    });

    return relation as CharacterRelation;
  }

  /**
   * 获取书籍的所有角色关系
   */
  async getCharacterRelationsByBook(
    bookId: string,
    userId: string
  ): Promise<CharacterRelation[]> {
    // 验证书籍归属
    const book = await prisma.book.findFirst({
      where: { id: bookId, userId },
    });

    if (!book) {
      throw new Error('Book not found');
    }

    const relations = await prisma.characterRelation.findMany({
      where: { bookId },
      include: {
        from: {
          select: {
            id: true,
            name: true,
            avatar: true,
            role: true,
          },
        },
        to: {
          select: {
            id: true,
            name: true,
            avatar: true,
            role: true,
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    return relations as CharacterRelation[];
  }

  /**
   * 更新角色关系
   */
  async updateCharacterRelation(
    relationId: string,
    bookId: string,
    userId: string,
    input: UpdateCharacterRelationInput
  ): Promise<CharacterRelation> {
    // 验证书籍归属
    const book = await prisma.book.findFirst({
      where: { id: bookId, userId },
    });

    if (!book) {
      throw new Error('Book not found');
    }

    const relation = await prisma.characterRelation.update({
      where: { id: relationId },
      data: input,
      include: {
        from: {
          select: {
            id: true,
            name: true,
            avatar: true,
            role: true,
          },
        },
        to: {
          select: {
            id: true,
            name: true,
            avatar: true,
            role: true,
          },
        },
      },
    });

    return relation as CharacterRelation;
  }

  /**
   * 删除角色关系
   */
  async deleteCharacterRelation(
    relationId: string,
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

    await prisma.characterRelation.deleteMany({
      where: { id: relationId, bookId },
    });
  }

  /**
   * 获取角色关系图谱数据
   */
  async getCharacterGraph(
    bookId: string,
    userId: string
  ): Promise<{
    nodes: Array<{
      id: string;
      name: string;
      avatar?: string;
      role: string;
      importance: number;
    }>;
    edges: Array<{
      id: string;
      source: string;
      target: string;
      type: string;
      strength: number;
      isBidirectional: boolean;
    }>;
  }> {
    // 验证书籍归属
    const book = await prisma.book.findFirst({
      where: { id: bookId, userId },
    });

    if (!book) {
      throw new Error('Book not found');
    }

    const [characters, relations] = await Promise.all([
      prisma.character.findMany({
        where: { bookId },
        select: {
          id: true,
          name: true,
          avatar: true,
          role: true,
          importance: true,
        },
      }),
      prisma.characterRelation.findMany({
        where: { bookId },
        select: {
          id: true,
          fromId: true,
          toId: true,
          type: true,
          strength: true,
          isBidirectional: true,
        },
      }),
    ]);

    return {
      nodes: characters,
      edges: relations.map((r) => ({
        id: r.id,
        source: r.fromId,
        target: r.toId,
        type: r.type,
        strength: r.strength,
        isBidirectional: r.isBidirectional,
      })),
    };
  }
}

export const characterService = new CharacterService();
