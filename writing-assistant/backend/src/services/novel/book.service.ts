/**
 * 书籍管理服务
 */

import { prisma } from '../../models/prisma';
import {
  Book,
  CreateBookInput,
  UpdateBookInput,
  Chapter,
  CreateChapterInput,
  UpdateChapterInput,
  ReorderChaptersInput,
} from './types';

export class BookService {
  /**
   * 创建书籍
   */
  async createBook(userId: string, input: CreateBookInput): Promise<Book> {
    const book = await prisma.book.create({
      data: {
        userId,
        title: input.title,
        subtitle: input.subtitle,
        description: input.description,
        coverImage: input.coverImage,
        genre: input.genre,
        tags: input.tags || [],
        targetWordCount: input.targetWordCount,
      },
    });

    return book as Book;
  }

  /**
   * 获取用户的所有书籍
   */
  async getBooksByUser(userId: string): Promise<Book[]> {
    const books = await prisma.book.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
    });

    return books as Book[];
  }

  /**
   * 获取单个书籍详情
   */
  async getBookById(bookId: string, userId: string): Promise<Book | null> {
    const book = await prisma.book.findFirst({
      where: { id: bookId, userId },
      include: {
        chapters: {
          orderBy: { order: 'asc' },
          select: {
            id: true,
            title: true,
            order: true,
            wordCount: true,
            status: true,
            updatedAt: true,
          },
        },
        characters: {
          orderBy: { importance: 'desc' },
          select: {
            id: true,
            name: true,
            avatar: true,
            role: true,
            importance: true,
          },
        },
        plots: {
          orderBy: { createdAt: 'asc' },
          select: {
            id: true,
            name: true,
            color: true,
            importance: true,
            status: true,
          },
        },
        _count: {
          select: {
            chapters: true,
            characters: true,
            plots: true,
          },
        },
      },
    });

    return book as unknown as Book | null;
  }

  /**
   * 更新书籍
   */
  async updateBook(
    bookId: string,
    userId: string,
    input: UpdateBookInput
  ): Promise<Book> {
    const updateData: any = { ...input };

    // 如果状态变为已完成，设置完成时间
    if (input.status === 'COMPLETED') {
      updateData.completedAt = new Date();
    }

    const book = await prisma.book.update({
      where: { id: bookId },
      data: updateData,
    });

    return book as Book;
  }

  /**
   * 删除书籍
   */
  async deleteBook(bookId: string, userId: string): Promise<void> {
    await prisma.book.deleteMany({
      where: { id: bookId, userId },
    });
  }

  /**
   * 更新书籍字数统计
   */
  async updateWordCount(bookId: string): Promise<void> {
    const result = await prisma.chapter.aggregate({
      where: { bookId },
      _sum: { wordCount: true },
    });

    await prisma.book.update({
      where: { id: bookId },
      data: { wordCount: result._sum.wordCount || 0 },
    });
  }

  // ==================== 章节管理 ====================

  /**
   * 创建章节
   */
  async createChapter(
    bookId: string,
    userId: string,
    input: CreateChapterInput
  ): Promise<Chapter> {
    // 验证书籍归属
    const book = await prisma.book.findFirst({
      where: { id: bookId, userId },
    });

    if (!book) {
      throw new Error('Book not found');
    }

    // 计算新章节的顺序
    const lastChapter = await prisma.chapter.findFirst({
      where: { bookId },
      orderBy: { order: 'desc' },
    });

    const order = input.order ?? (lastChapter ? lastChapter.order + 1 : 0);

    const chapter = await prisma.chapter.create({
      data: {
        bookId,
        title: input.title,
        content: input.content,
        summary: input.summary,
        order,
        wordCount: input.content?.length || 0,
      },
    });

    // 更新书籍字数
    await this.updateWordCount(bookId);

    return chapter as Chapter;
  }

  /**
   * 获取章节列表
   */
  async getChaptersByBook(bookId: string, userId: string): Promise<Chapter[]> {
    // 验证书籍归属
    const book = await prisma.book.findFirst({
      where: { id: bookId, userId },
    });

    if (!book) {
      throw new Error('Book not found');
    }

    const chapters = await prisma.chapter.findMany({
      where: { bookId },
      orderBy: { order: 'asc' },
    });

    return chapters as Chapter[];
  }

  /**
   * 获取单个章节
   */
  async getChapterById(
    chapterId: string,
    bookId: string,
    userId: string
  ): Promise<Chapter | null> {
    // 验证书籍归属
    const book = await prisma.book.findFirst({
      where: { id: bookId, userId },
    });

    if (!book) {
      throw new Error('Book not found');
    }

    const chapter = await prisma.chapter.findFirst({
      where: { id: chapterId, bookId },
    });

    return chapter as Chapter | null;
  }

  /**
   * 更新章节
   */
  async updateChapter(
    chapterId: string,
    bookId: string,
    userId: string,
    input: UpdateChapterInput
  ): Promise<Chapter> {
    // 验证书籍归属
    const book = await prisma.book.findFirst({
      where: { id: bookId, userId },
    });

    if (!book) {
      throw new Error('Book not found');
    }

    const updateData: any = { ...input };

    // 如果更新了内容，重新计算字数
    if (input.content !== undefined) {
      updateData.wordCount = input.content.length;
    }

    const chapter = await prisma.chapter.update({
      where: { id: chapterId },
      data: updateData,
    });

    // 更新书籍字数
    await this.updateWordCount(bookId);

    return chapter as Chapter;
  }

  /**
   * 删除章节
   */
  async deleteChapter(
    chapterId: string,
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

    await prisma.chapter.deleteMany({
      where: { id: chapterId, bookId },
    });

    // 更新书籍字数
    await this.updateWordCount(bookId);
  }

  /**
   * 重新排序章节
   */
  async reorderChapters(
    bookId: string,
    userId: string,
    input: ReorderChaptersInput
  ): Promise<void> {
    // 验证书籍归属
    const book = await prisma.book.findFirst({
      where: { id: bookId, userId },
    });

    if (!book) {
      throw new Error('Book not found');
    }

    // 使用事务批量更新顺序
    const updates = input.chapterIds.map((chapterId, index) =>
      prisma.chapter.update({
        where: { id: chapterId },
        data: { order: index },
      })
    );

    await prisma.$transaction(updates);
  }
}

export const bookService = new BookService();
