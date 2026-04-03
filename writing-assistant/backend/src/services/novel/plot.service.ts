/**
 * 情节地图服务
 */

import { prisma } from '../../models/prisma';
import {
  Plot,
  CreatePlotInput,
  UpdatePlotInput,
  PlotNode,
  CreatePlotNodeInput,
  UpdatePlotNodeInput,
  PlotEdge,
  CreatePlotEdgeInput,
  UpdatePlotEdgeInput,
} from './types';

export class PlotService {
  // ==================== 情节线管理 ====================

  /**
   * 创建情节线
   */
  async createPlot(
    bookId: string,
    userId: string,
    input: CreatePlotInput
  ): Promise<Plot> {
    // 验证书籍归属
    const book = await prisma.book.findFirst({
      where: { id: bookId, userId },
    });

    if (!book) {
      throw new Error('Book not found');
    }

    const plot = await prisma.plot.create({
      data: {
        bookId,
        name: input.name,
        description: input.description,
        color: input.color || '#3b82f6',
        importance: input.importance || 'SECONDARY',
      },
    });

    return plot as Plot;
  }

  /**
   * 获取书籍的所有情节线
   */
  async getPlotsByBook(bookId: string, userId: string): Promise<Plot[]> {
    // 验证书籍归属
    const book = await prisma.book.findFirst({
      where: { id: bookId, userId },
    });

    if (!book) {
      throw new Error('Book not found');
    }

    const plots = await prisma.plot.findMany({
      where: { bookId },
      orderBy: [
        { importance: 'asc' },
        { createdAt: 'asc' },
      ],
    });

    return plots as Plot[];
  }

  /**
   * 获取单个情节线详情（包含节点）
   */
  async getPlotById(
    plotId: string,
    bookId: string,
    userId: string
  ): Promise<(Plot & { nodes: PlotNode[] }) | null> {
    // 验证书籍归属
    const book = await prisma.book.findFirst({
      where: { id: bookId, userId },
    });

    if (!book) {
      throw new Error('Book not found');
    }

    const plot = await prisma.plot.findFirst({
      where: { id: plotId, bookId },
      include: {
        nodes: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    return plot as unknown as (Plot & { nodes: PlotNode[] }) | null;
  }

  /**
   * 更新情节线
   */
  async updatePlot(
    plotId: string,
    bookId: string,
    userId: string,
    input: UpdatePlotInput
  ): Promise<Plot> {
    // 验证书籍归属
    const book = await prisma.book.findFirst({
      where: { id: bookId, userId },
    });

    if (!book) {
      throw new Error('Book not found');
    }

    const plot = await prisma.plot.update({
      where: { id: plotId },
      data: input,
    });

    return plot as Plot;
  }

  /**
   * 删除情节线
   */
  async deletePlot(
    plotId: string,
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

    await prisma.plot.deleteMany({
      where: { id: plotId, bookId },
    });
  }

  // ==================== 情节节点管理 ====================

  /**
   * 创建情节节点
   */
  async createPlotNode(
    bookId: string,
    userId: string,
    input: CreatePlotNodeInput
  ): Promise<PlotNode> {
    // 验证书籍归属
    const book = await prisma.book.findFirst({
      where: { id: bookId, userId },
    });

    if (!book) {
      throw new Error('Book not found');
    }

    // 验证情节线是否属于该书籍
    const plot = await prisma.plot.findFirst({
      where: { id: input.plotId, bookId },
    });

    if (!plot) {
      throw new Error('Plot not found');
    }

    // 如果提供了章节ID，验证章节归属
    if (input.chapterId) {
      const chapter = await prisma.chapter.findFirst({
        where: { id: input.chapterId, bookId },
      });
      if (!chapter) {
        throw new Error('Chapter not found');
      }
    }

    const node = await prisma.plotNode.create({
      data: {
        bookId,
        plotId: input.plotId,
        chapterId: input.chapterId,
        title: input.title,
        description: input.description,
        type: input.type || 'EVENT',
        positionX: input.positionX,
        positionY: input.positionY,
      },
    });

    return node as PlotNode;
  }

  /**
   * 获取情节地图的所有节点
   */
  async getPlotNodesByBook(
    bookId: string,
    userId: string
  ): Promise<PlotNode[]> {
    // 验证书籍归属
    const book = await prisma.book.findFirst({
      where: { id: bookId, userId },
    });

    if (!book) {
      throw new Error('Book not found');
    }

    const nodes = await prisma.plotNode.findMany({
      where: { bookId },
      include: {
        plot: {
          select: {
            name: true,
            color: true,
          },
        },
        chapter: {
          select: {
            title: true,
            order: true,
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    return nodes as unknown as PlotNode[];
  }

  /**
   * 获取单个情节节点
   */
  async getPlotNodeById(
    nodeId: string,
    bookId: string,
    userId: string
  ): Promise<PlotNode | null> {
    // 验证书籍归属
    const book = await prisma.book.findFirst({
      where: { id: bookId, userId },
    });

    if (!book) {
      throw new Error('Book not found');
    }

    const node = await prisma.plotNode.findFirst({
      where: { id: nodeId, bookId },
      include: {
        plot: {
          select: {
            name: true,
            color: true,
          },
        },
        chapter: {
          select: {
            title: true,
            order: true,
          },
        },
      },
    });

    return node as unknown as PlotNode | null;
  }

  /**
   * 更新情节节点
   */
  async updatePlotNode(
    nodeId: string,
    bookId: string,
    userId: string,
    input: UpdatePlotNodeInput
  ): Promise<PlotNode> {
    // 验证书籍归属
    const book = await prisma.book.findFirst({
      where: { id: bookId, userId },
    });

    if (!book) {
      throw new Error('Book not found');
    }

    // 如果更新情节线，验证归属
    if (input.plotId) {
      const plot = await prisma.plot.findFirst({
        where: { id: input.plotId, bookId },
      });
      if (!plot) {
        throw new Error('Plot not found');
      }
    }

    // 如果更新章节，验证归属
    if (input.chapterId) {
      const chapter = await prisma.chapter.findFirst({
        where: { id: input.chapterId, bookId },
      });
      if (!chapter) {
        throw new Error('Chapter not found');
      }
    }

    const node = await prisma.plotNode.update({
      where: { id: nodeId },
      data: input,
    });

    return node as PlotNode;
  }

  /**
   * 批量更新节点位置（用于拖拽）
   */
  async updateNodePositions(
    bookId: string,
    userId: string,
    updates: Array<{ id: string; positionX: number; positionY: number }>
  ): Promise<void> {
    // 验证书籍归属
    const book = await prisma.book.findFirst({
      where: { id: bookId, userId },
    });

    if (!book) {
      throw new Error('Book not found');
    }

    const transactions = updates.map((update) =>
      prisma.plotNode.update({
        where: { id: update.id },
        data: {
          positionX: update.positionX,
          positionY: update.positionY,
        },
      })
    );

    await prisma.$transaction(transactions);
  }

  /**
   * 删除情节节点
   */
  async deletePlotNode(
    nodeId: string,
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

    await prisma.plotNode.deleteMany({
      where: { id: nodeId, bookId },
    });
  }

  // ==================== 情节边管理 ====================

  /**
   * 创建情节边
   */
  async createPlotEdge(
    bookId: string,
    userId: string,
    input: CreatePlotEdgeInput
  ): Promise<PlotEdge> {
    // 验证书籍归属
    const book = await prisma.book.findFirst({
      where: { id: bookId, userId },
    });

    if (!book) {
      throw new Error('Book not found');
    }

    // 验证源节点和目标节点是否属于该书籍
    const [sourceNode, targetNode] = await Promise.all([
      prisma.plotNode.findFirst({
        where: { id: input.sourceId, bookId },
      }),
      prisma.plotNode.findFirst({
        where: { id: input.targetId, bookId },
      }),
    ]);

    if (!sourceNode || !targetNode) {
      throw new Error('Node not found');
    }

    const edge = await prisma.plotEdge.create({
      data: {
        bookId,
        sourceId: input.sourceId,
        targetId: input.targetId,
        label: input.label,
        type: input.type || 'SEQUENTIAL',
      },
    });

    return edge as PlotEdge;
  }

  /**
   * 获取情节地图的所有边
   */
  async getPlotEdgesByBook(
    bookId: string,
    userId: string
  ): Promise<PlotEdge[]> {
    // 验证书籍归属
    const book = await prisma.book.findFirst({
      where: { id: bookId, userId },
    });

    if (!book) {
      throw new Error('Book not found');
    }

    const edges = await prisma.plotEdge.findMany({
      where: { bookId },
      orderBy: { createdAt: 'asc' },
    });

    return edges as PlotEdge[];
  }

  /**
   * 更新情节边
   */
  async updatePlotEdge(
    edgeId: string,
    bookId: string,
    userId: string,
    input: UpdatePlotEdgeInput
  ): Promise<PlotEdge> {
    // 验证书籍归属
    const book = await prisma.book.findFirst({
      where: { id: bookId, userId },
    });

    if (!book) {
      throw new Error('Book not found');
    }

    const edge = await prisma.plotEdge.update({
      where: { id: edgeId },
      data: input,
    });

    return edge as PlotEdge;
  }

  /**
   * 删除情节边
   */
  async deletePlotEdge(
    edgeId: string,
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

    await prisma.plotEdge.deleteMany({
      where: { id: edgeId, bookId },
    });
  }

  // ==================== 情节地图数据 ====================

  /**
   * 获取完整的情节地图数据
   */
  async getPlotMapData(
    bookId: string,
    userId: string
  ): Promise<{
    plots: Plot[];
    nodes: Array<PlotNode & { plotName: string; plotColor: string; chapterTitle?: string }>;
    edges: PlotEdge[];
  }> {
    // 验证书籍归属
    const book = await prisma.book.findFirst({
      where: { id: bookId, userId },
    });

    if (!book) {
      throw new Error('Book not found');
    }

    const [plots, nodes, edges] = await Promise.all([
      prisma.plot.findMany({
        where: { bookId },
        orderBy: [
          { importance: 'asc' },
          { createdAt: 'asc' },
        ],
      }),
      prisma.plotNode.findMany({
        where: { bookId },
        include: {
          plot: {
            select: {
              name: true,
              color: true,
            },
          },
          chapter: {
            select: {
              title: true,
            },
          },
        },
        orderBy: { createdAt: 'asc' },
      }),
      prisma.plotEdge.findMany({
        where: { bookId },
        orderBy: { createdAt: 'asc' },
      }),
    ]);

    return {
      plots: plots as Plot[],
      nodes: nodes.map((n: any) => ({
        ...n,
        plotName: n.plot.name,
        plotColor: n.plot.color,
        chapterTitle: n.chapter?.title,
      })) as Array<PlotNode & { plotName: string; plotColor: string; chapterTitle?: string }>,
      edges: edges as PlotEdge[],
    };
  }
}

export const plotService = new PlotService();
