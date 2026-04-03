/**
 * 小说创作场景控制器
 */

import { Request, Response, NextFunction } from 'express';
import { validationResult } from 'express-validator';
import {
  bookService,
  characterService,
  plotService,
  worldSettingService,
} from '../services/novel';
import { ApiError } from '../utils/errors';

// ==================== 书籍控制器 ====================

export const bookController = {
  /**
   * 创建书籍
   */
  async createBook(req: Request, res: Response, next: NextFunction) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        throw new ApiError(400, 'Validation error', errors.array());
      }

      const userId = req.user!.id;
      const book = await bookService.createBook(userId, req.body);

      res.status(201).json({
        success: true,
        data: book,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * 获取用户的书籍列表
   */
  async getBooks(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.id;
      const books = await bookService.getBooksByUser(userId);

      res.json({
        success: true,
        data: books,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * 获取单个书籍详情
   */
  async getBookById(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.id;
      const { bookId } = req.params;

      const book = await bookService.getBookById(bookId, userId);

      if (!book) {
        throw new ApiError(404, 'Book not found');
      }

      res.json({
        success: true,
        data: book,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * 更新书籍
   */
  async updateBook(req: Request, res: Response, next: NextFunction) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        throw new ApiError(400, 'Validation error', errors.array());
      }

      const userId = req.user!.id;
      const { bookId } = req.params;

      const book = await bookService.updateBook(bookId, userId, req.body);

      res.json({
        success: true,
        data: book,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * 删除书籍
   */
  async deleteBook(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.id;
      const { bookId } = req.params;

      await bookService.deleteBook(bookId, userId);

      res.json({
        success: true,
        message: 'Book deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  },
};

// ==================== 章节控制器 ====================

export const chapterController = {
  /**
   * 创建章节
   */
  async createChapter(req: Request, res: Response, next: NextFunction) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        throw new ApiError(400, 'Validation error', errors.array());
      }

      const userId = req.user!.id;
      const { bookId } = req.params;

      const chapter = await bookService.createChapter(bookId, userId, req.body);

      res.status(201).json({
        success: true,
        data: chapter,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * 获取章节列表
   */
  async getChapters(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.id;
      const { bookId } = req.params;

      const chapters = await bookService.getChaptersByBook(bookId, userId);

      res.json({
        success: true,
        data: chapters,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * 获取单个章节
   */
  async getChapterById(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.id;
      const { bookId, chapterId } = req.params;

      const chapter = await bookService.getChapterById(chapterId, bookId, userId);

      if (!chapter) {
        throw new ApiError(404, 'Chapter not found');
      }

      res.json({
        success: true,
        data: chapter,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * 更新章节
   */
  async updateChapter(req: Request, res: Response, next: NextFunction) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        throw new ApiError(400, 'Validation error', errors.array());
      }

      const userId = req.user!.id;
      const { bookId, chapterId } = req.params;

      const chapter = await bookService.updateChapter(
        chapterId,
        bookId,
        userId,
        req.body
      );

      res.json({
        success: true,
        data: chapter,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * 删除章节
   */
  async deleteChapter(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.id;
      const { bookId, chapterId } = req.params;

      await bookService.deleteChapter(chapterId, bookId, userId);

      res.json({
        success: true,
        message: 'Chapter deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * 重新排序章节
   */
  async reorderChapters(req: Request, res: Response, next: NextFunction) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        throw new ApiError(400, 'Validation error', errors.array());
      }

      const userId = req.user!.id;
      const { bookId } = req.params;

      await bookService.reorderChapters(bookId, userId, req.body);

      res.json({
        success: true,
        message: 'Chapters reordered successfully',
      });
    } catch (error) {
      next(error);
    }
  },
};

// ==================== 角色控制器 ====================

export const characterController = {
  /**
   * 创建角色
   */
  async createCharacter(req: Request, res: Response, next: NextFunction) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        throw new ApiError(400, 'Validation error', errors.array());
      }

      const userId = req.user!.id;
      const { bookId } = req.params;

      const character = await characterService.createCharacter(
        bookId,
        userId,
        req.body
      );

      res.status(201).json({
        success: true,
        data: character,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * 获取角色列表
   */
  async getCharacters(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.id;
      const { bookId } = req.params;

      const characters = await characterService.getCharactersByBook(bookId, userId);

      res.json({
        success: true,
        data: characters,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * 获取单个角色详情
   */
  async getCharacterById(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.id;
      const { bookId, characterId } = req.params;

      const character = await characterService.getCharacterById(
        characterId,
        bookId,
        userId
      );

      if (!character) {
        throw new ApiError(404, 'Character not found');
      }

      res.json({
        success: true,
        data: character,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * 更新角色
   */
  async updateCharacter(req: Request, res: Response, next: NextFunction) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        throw new ApiError(400, 'Validation error', errors.array());
      }

      const userId = req.user!.id;
      const { bookId, characterId } = req.params;

      const character = await characterService.updateCharacter(
        characterId,
        bookId,
        userId,
        req.body
      );

      res.json({
        success: true,
        data: character,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * 删除角色
   */
  async deleteCharacter(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.id;
      const { bookId, characterId } = req.params;

      await characterService.deleteCharacter(characterId, bookId, userId);

      res.json({
        success: true,
        message: 'Character deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * 获取角色关系图谱数据
   */
  async getCharacterGraph(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.id;
      const { bookId } = req.params;

      const graph = await characterService.getCharacterGraph(bookId, userId);

      res.json({
        success: true,
        data: graph,
      });
    } catch (error) {
      next(error);
    }
  },
};

// ==================== 角色关系控制器 ====================

export const characterRelationController = {
  /**
   * 创建角色关系
   */
  async createRelation(req: Request, res: Response, next: NextFunction) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        throw new ApiError(400, 'Validation error', errors.array());
      }

      const userId = req.user!.id;
      const { bookId } = req.params;

      const relation = await characterService.createCharacterRelation(
        bookId,
        userId,
        req.body
      );

      res.status(201).json({
        success: true,
        data: relation,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * 获取角色关系列表
   */
  async getRelations(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.id;
      const { bookId } = req.params;

      const relations = await characterService.getCharacterRelationsByBook(
        bookId,
        userId
      );

      res.json({
        success: true,
        data: relations,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * 更新角色关系
   */
  async updateRelation(req: Request, res: Response, next: NextFunction) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        throw new ApiError(400, 'Validation error', errors.array());
      }

      const userId = req.user!.id;
      const { bookId, relationId } = req.params;

      const relation = await characterService.updateCharacterRelation(
        relationId,
        bookId,
        userId,
        req.body
      );

      res.json({
        success: true,
        data: relation,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * 删除角色关系
   */
  async deleteRelation(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.id;
      const { bookId, relationId } = req.params;

      await characterService.deleteCharacterRelation(relationId, bookId, userId);

      res.json({
        success: true,
        message: 'Relation deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  },
};

// ==================== 情节线控制器 ====================

export const plotController = {
  /**
   * 创建情节线
   */
  async createPlot(req: Request, res: Response, next: NextFunction) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        throw new ApiError(400, 'Validation error', errors.array());
      }

      const userId = req.user!.id;
      const { bookId } = req.params;

      const plot = await plotService.createPlot(bookId, userId, req.body);

      res.status(201).json({
        success: true,
        data: plot,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * 获取情节线列表
   */
  async getPlots(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.id;
      const { bookId } = req.params;

      const plots = await plotService.getPlotsByBook(bookId, userId);

      res.json({
        success: true,
        data: plots,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * 获取单个情节线详情
   */
  async getPlotById(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.id;
      const { bookId, plotId } = req.params;

      const plot = await plotService.getPlotById(plotId, bookId, userId);

      if (!plot) {
        throw new ApiError(404, 'Plot not found');
      }

      res.json({
        success: true,
        data: plot,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * 更新情节线
   */
  async updatePlot(req: Request, res: Response, next: NextFunction) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        throw new ApiError(400, 'Validation error', errors.array());
      }

      const userId = req.user!.id;
      const { bookId, plotId } = req.params;

      const plot = await plotService.updatePlot(plotId, bookId, userId, req.body);

      res.json({
        success: true,
        data: plot,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * 删除情节线
   */
  async deletePlot(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.id;
      const { bookId, plotId } = req.params;

      await plotService.deletePlot(plotId, bookId, userId);

      res.json({
        success: true,
        message: 'Plot deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  },
};

// ==================== 情节节点控制器 ====================

export const plotNodeController = {
  /**
   * 创建情节节点
   */
  async createNode(req: Request, res: Response, next: NextFunction) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        throw new ApiError(400, 'Validation error', errors.array());
      }

      const userId = req.user!.id;
      const { bookId } = req.params;

      const node = await plotService.createPlotNode(bookId, userId, req.body);

      res.status(201).json({
        success: true,
        data: node,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * 获取情节节点列表
   */
  async getNodes(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.id;
      const { bookId } = req.params;

      const nodes = await plotService.getPlotNodesByBook(bookId, userId);

      res.json({
        success: true,
        data: nodes,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * 获取单个情节节点
   */
  async getNodeById(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.id;
      const { bookId, nodeId } = req.params;

      const node = await plotService.getPlotNodeById(nodeId, bookId, userId);

      if (!node) {
        throw new ApiError(404, 'Node not found');
      }

      res.json({
        success: true,
        data: node,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * 更新情节节点
   */
  async updateNode(req: Request, res: Response, next: NextFunction) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        throw new ApiError(400, 'Validation error', errors.array());
      }

      const userId = req.user!.id;
      const { bookId, nodeId } = req.params;

      const node = await plotService.updatePlotNode(
        nodeId,
        bookId,
        userId,
        req.body
      );

      res.json({
        success: true,
        data: node,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * 批量更新节点位置
   */
  async updateNodePositions(req: Request, res: Response, next: NextFunction) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        throw new ApiError(400, 'Validation error', errors.array());
      }

      const userId = req.user!.id;
      const { bookId } = req.params;

      await plotService.updateNodePositions(bookId, userId, req.body.updates);

      res.json({
        success: true,
        message: 'Node positions updated successfully',
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * 删除情节节点
   */
  async deleteNode(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.id;
      const { bookId, nodeId } = req.params;

      await plotService.deletePlotNode(nodeId, bookId, userId);

      res.json({
        success: true,
        message: 'Node deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  },
};

// ==================== 情节边控制器 ====================

export const plotEdgeController = {
  /**
   * 创建情节边
   */
  async createEdge(req: Request, res: Response, next: NextFunction) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        throw new ApiError(400, 'Validation error', errors.array());
      }

      const userId = req.user!.id;
      const { bookId } = req.params;

      const edge = await plotService.createPlotEdge(bookId, userId, req.body);

      res.status(201).json({
        success: true,
        data: edge,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * 获取情节边列表
   */
  async getEdges(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.id;
      const { bookId } = req.params;

      const edges = await plotService.getPlotEdgesByBook(bookId, userId);

      res.json({
        success: true,
        data: edges,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * 更新情节边
   */
  async updateEdge(req: Request, res: Response, next: NextFunction) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        throw new ApiError(400, 'Validation error', errors.array());
      }

      const userId = req.user!.id;
      const { bookId, edgeId } = req.params;

      const edge = await plotService.updatePlotEdge(
        edgeId,
        bookId,
        userId,
        req.body
      );

      res.json({
        success: true,
        data: edge,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * 删除情节边
   */
  async deleteEdge(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.id;
      const { bookId, edgeId } = req.params;

      await plotService.deletePlotEdge(edgeId, bookId, userId);

      res.json({
        success: true,
        message: 'Edge deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  },
};

// ==================== 情节地图控制器 ====================

export const plotMapController = {
  /**
   * 获取完整的情节地图数据
   */
  async getPlotMapData(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.id;
      const { bookId } = req.params;

      const data = await plotService.getPlotMapData(bookId, userId);

      res.json({
        success: true,
        data,
      });
    } catch (error) {
      next(error);
    }
  },
};

// ==================== 世界观设定控制器 ====================

export const worldSettingController = {
  /**
   * 创建世界观设定
   */
  async createSetting(req: Request, res: Response, next: NextFunction) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        throw new ApiError(400, 'Validation error', errors.array());
      }

      const userId = req.user!.id;
      const { bookId } = req.params;

      const setting = await worldSettingService.createWorldSetting(
        bookId,
        userId,
        req.body
      );

      res.status(201).json({
        success: true,
        data: setting,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * 获取世界观设定列表
   */
  async getSettings(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.id;
      const { bookId } = req.params;
      const { category } = req.query;

      let settings;
      if (category) {
        settings = await worldSettingService.getWorldSettingsByCategory(
          bookId,
          userId,
          category as any
        );
      } else {
        settings = await worldSettingService.getWorldSettingsByBook(bookId, userId);
      }

      res.json({
        success: true,
        data: settings,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * 获取世界观设定树形结构
   */
  async getSettingTree(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.id;
      const { bookId } = req.params;

      const tree = await worldSettingService.getWorldSettingTree(bookId, userId);

      res.json({
        success: true,
        data: tree,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * 获取单个世界观设定详情
   */
  async getSettingById(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.id;
      const { bookId, settingId } = req.params;

      const setting = await worldSettingService.getWorldSettingById(
        settingId,
        bookId,
        userId
      );

      if (!setting) {
        throw new ApiError(404, 'Setting not found');
      }

      res.json({
        success: true,
        data: setting,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * 更新世界观设定
   */
  async updateSetting(req: Request, res: Response, next: NextFunction) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        throw new ApiError(400, 'Validation error', errors.array());
      }

      const userId = req.user!.id;
      const { bookId, settingId } = req.params;

      const setting = await worldSettingService.updateWorldSetting(
        settingId,
        bookId,
        userId,
        req.body
      );

      res.json({
        success: true,
        data: setting,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * 删除世界观设定
   */
  async deleteSetting(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.id;
      const { bookId, settingId } = req.params;

      await worldSettingService.deleteWorldSetting(settingId, bookId, userId);

      res.json({
        success: true,
        message: 'Setting deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * 重新排序世界观设定
   */
  async reorderSettings(req: Request, res: Response, next: NextFunction) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        throw new ApiError(400, 'Validation error', errors.array());
      }

      const userId = req.user!.id;
      const { bookId } = req.params;
      const { category, settingIds } = req.body;

      await worldSettingService.reorderWorldSettings(
        bookId,
        userId,
        category,
        settingIds
      );

      res.json({
        success: true,
        message: 'Settings reordered successfully',
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * 搜索世界观设定
   */
  async searchSettings(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.id;
      const { bookId } = req.params;
      const { q } = req.query;

      if (!q || typeof q !== 'string') {
        throw new ApiError(400, 'Query parameter is required');
      }

      const settings = await worldSettingService.searchWorldSettings(
        bookId,
        userId,
        q
      );

      res.json({
        success: true,
        data: settings,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * 获取世界观模板
   */
  async getTemplates(req: Request, res: Response, next: NextFunction) {
    try {
      const templates = worldSettingService.getWorldSettingTemplates();

      res.json({
        success: true,
        data: templates,
      });
    } catch (error) {
      next(error);
    }
  },
};
