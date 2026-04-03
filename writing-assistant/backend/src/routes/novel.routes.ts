/**
 * 小说创作场景路由
 */

import { Router } from 'express';
import { body, param } from 'express-validator';
import { authenticate } from '../middleware/auth.middleware';
import {
  bookController,
  chapterController,
  characterController,
  characterRelationController,
  plotController,
  plotNodeController,
  plotEdgeController,
  plotMapController,
  worldSettingController,
} from '../controllers/novel.controller';

const router = Router();

// 所有路由都需要认证
router.use(authenticate);

// ==================== 书籍路由 ====================

router.post(
  '/books',
  [
    body('title')
      .trim()
      .notEmpty()
      .withMessage('Title is required')
      .isLength({ max: 200 })
      .withMessage('Title must be less than 200 characters'),
    body('subtitle')
      .optional()
      .trim()
      .isLength({ max: 200 })
      .withMessage('Subtitle must be less than 200 characters'),
    body('description').optional().trim(),
    body('coverImage').optional().trim(),
    body('genre').optional().trim(),
    body('tags').optional().isArray(),
    body('targetWordCount').optional().isInt({ min: 0 }),
  ],
  bookController.createBook
);

router.get('/books', bookController.getBooks);

router.get(
  '/books/:bookId',
  [param('bookId').isUUID().withMessage('Invalid book ID')],
  bookController.getBookById
);

router.patch(
  '/books/:bookId',
  [
    param('bookId').isUUID().withMessage('Invalid book ID'),
    body('title')
      .optional()
      .trim()
      .notEmpty()
      .withMessage('Title cannot be empty')
      .isLength({ max: 200 }),
    body('subtitle').optional().trim().isLength({ max: 200 }),
    body('description').optional().trim(),
    body('coverImage').optional().trim(),
    body('status')
      .optional()
      .isIn(['PLANNING', 'WRITING', 'EDITING', 'COMPLETED', 'PUBLISHED', 'ARCHIVED']),
    body('genre').optional().trim(),
    body('tags').optional().isArray(),
    body('targetWordCount').optional().isInt({ min: 0 }),
  ],
  bookController.updateBook
);

router.delete(
  '/books/:bookId',
  [param('bookId').isUUID().withMessage('Invalid book ID')],
  bookController.deleteBook
);

// ==================== 章节路由 ====================

router.post(
  '/books/:bookId/chapters',
  [
    param('bookId').isUUID().withMessage('Invalid book ID'),
    body('title')
      .trim()
      .notEmpty()
      .withMessage('Title is required')
      .isLength({ max: 200 }),
    body('content').optional().trim(),
    body('summary').optional().trim(),
    body('order').optional().isInt(),
  ],
  chapterController.createChapter
);

router.get(
  '/books/:bookId/chapters',
  [param('bookId').isUUID().withMessage('Invalid book ID')],
  chapterController.getChapters
);

router.get(
  '/books/:bookId/chapters/:chapterId',
  [
    param('bookId').isUUID().withMessage('Invalid book ID'),
    param('chapterId').isUUID().withMessage('Invalid chapter ID'),
  ],
  chapterController.getChapterById
);

router.patch(
  '/books/:bookId/chapters/:chapterId',
  [
    param('bookId').isUUID().withMessage('Invalid book ID'),
    param('chapterId').isUUID().withMessage('Invalid chapter ID'),
    body('title').optional().trim().isLength({ max: 200 }),
    body('content').optional().trim(),
    body('summary').optional().trim(),
    body('order').optional().isInt(),
    body('status')
      .optional()
      .isIn(['DRAFT', 'WRITING', 'REVIEWING', 'COMPLETED']),
  ],
  chapterController.updateChapter
);

router.delete(
  '/books/:bookId/chapters/:chapterId',
  [
    param('bookId').isUUID().withMessage('Invalid book ID'),
    param('chapterId').isUUID().withMessage('Invalid chapter ID'),
  ],
  chapterController.deleteChapter
);

router.post(
  '/books/:bookId/chapters/reorder',
  [
    param('bookId').isUUID().withMessage('Invalid book ID'),
    body('chapterIds').isArray().withMessage('chapterIds must be an array'),
  ],
  chapterController.reorderChapters
);

// ==================== 角色路由 ====================

router.post(
  '/books/:bookId/characters',
  [
    param('bookId').isUUID().withMessage('Invalid book ID'),
    body('name')
      .trim()
      .notEmpty()
      .withMessage('Name is required')
      .isLength({ max: 100 }),
    body('aliases').optional().isArray(),
    body('avatar').optional().trim(),
    body('role')
      .optional()
      .isIn([
        'PROTAGONIST',
        'DEUTERAGONIST',
        'ANTAGONIST',
        'SUPPORTING',
        'MINOR',
        'CAMEO',
      ]),
    body('gender').optional().isIn(['MALE', 'FEMALE', 'NON_BINARY', 'UNKNOWN']),
    body('age').optional().trim(),
    body('birthday').optional().trim(),
    body('occupation').optional().trim(),
    body('appearance').optional().trim(),
    body('personality').optional().trim(),
    body('background').optional().trim(),
    body('goals').optional().trim(),
    body('conflicts').optional().trim(),
    body('relationships').optional().trim(),
    body('notes').optional().trim(),
    body('importance').optional().isInt({ min: 1, max: 5 }),
  ],
  characterController.createCharacter
);

router.get(
  '/books/:bookId/characters',
  [param('bookId').isUUID().withMessage('Invalid book ID')],
  characterController.getCharacters
);

router.get(
  '/books/:bookId/characters/graph',
  [param('bookId').isUUID().withMessage('Invalid book ID')],
  characterController.getCharacterGraph
);

router.get(
  '/books/:bookId/characters/:characterId',
  [
    param('bookId').isUUID().withMessage('Invalid book ID'),
    param('characterId').isUUID().withMessage('Invalid character ID'),
  ],
  characterController.getCharacterById
);

router.patch(
  '/books/:bookId/characters/:characterId',
  [
    param('bookId').isUUID().withMessage('Invalid book ID'),
    param('characterId').isUUID().withMessage('Invalid character ID'),
    body('name').optional().trim().isLength({ max: 100 }),
    body('aliases').optional().isArray(),
    body('avatar').optional().trim(),
    body('role')
      .optional()
      .isIn([
        'PROTAGONIST',
        'DEUTERAGONIST',
        'ANTAGONIST',
        'SUPPORTING',
        'MINOR',
        'CAMEO',
      ]),
    body('gender').optional().isIn(['MALE', 'FEMALE', 'NON_BINARY', 'UNKNOWN']),
    body('age').optional().trim(),
    body('birthday').optional().trim(),
    body('occupation').optional().trim(),
    body('appearance').optional().trim(),
    body('personality').optional().trim(),
    body('background').optional().trim(),
    body('goals').optional().trim(),
    body('conflicts').optional().trim(),
    body('relationships').optional().trim(),
    body('notes').optional().trim(),
    body('importance').optional().isInt({ min: 1, max: 5 }),
  ],
  characterController.updateCharacter
);

router.delete(
  '/books/:bookId/characters/:characterId',
  [
    param('bookId').isUUID().withMessage('Invalid book ID'),
    param('characterId').isUUID().withMessage('Invalid character ID'),
  ],
  characterController.deleteCharacter
);

// ==================== 角色关系路由 ====================

router.post(
  '/books/:bookId/character-relations',
  [
    param('bookId').isUUID().withMessage('Invalid book ID'),
    body('fromId').isUUID().withMessage('fromId is required'),
    body('toId').isUUID().withMessage('toId is required'),
    body('type')
      .notEmpty()
      .isIn([
        'FAMILY',
        'FRIEND',
        'ENEMY',
        'LOVER',
        'MENTOR',
        'STUDENT',
        'COLLEAGUE',
        'RIVAL',
        'ALLY',
        'MASTER',
        'OTHER',
      ]),
    body('description').optional().trim(),
    body('strength').optional().isInt({ min: 1, max: 5 }),
    body('isBidirectional').optional().isBoolean(),
  ],
  characterRelationController.createRelation
);

router.get(
  '/books/:bookId/character-relations',
  [param('bookId').isUUID().withMessage('Invalid book ID')],
  characterRelationController.getRelations
);

router.patch(
  '/books/:bookId/character-relations/:relationId',
  [
    param('bookId').isUUID().withMessage('Invalid book ID'),
    param('relationId').isUUID().withMessage('Invalid relation ID'),
    body('type')
      .optional()
      .isIn([
        'FAMILY',
        'FRIEND',
        'ENEMY',
        'LOVER',
        'MENTOR',
        'STUDENT',
        'COLLEAGUE',
        'RIVAL',
        'ALLY',
        'MASTER',
        'OTHER',
      ]),
    body('description').optional().trim(),
    body('strength').optional().isInt({ min: 1, max: 5 }),
    body('isBidirectional').optional().isBoolean(),
  ],
  characterRelationController.updateRelation
);

router.delete(
  '/books/:bookId/character-relations/:relationId',
  [
    param('bookId').isUUID().withMessage('Invalid book ID'),
    param('relationId').isUUID().withMessage('Invalid relation ID'),
  ],
  characterRelationController.deleteRelation
);

// ==================== 情节线路由 ====================

router.post(
  '/books/:bookId/plots',
  [
    param('bookId').isUUID().withMessage('Invalid book ID'),
    body('name')
      .trim()
      .notEmpty()
      .withMessage('Name is required')
      .isLength({ max: 100 }),
    body('description').optional().trim(),
    body('color').optional().trim(),
    body('importance').optional().isIn(['MAIN', 'SECONDARY', 'BACKGROUND']),
  ],
  plotController.createPlot
);

router.get(
  '/books/:bookId/plots',
  [param('bookId').isUUID().withMessage('Invalid book ID')],
  plotController.getPlots
);

router.get(
  '/books/:bookId/plots/:plotId',
  [
    param('bookId').isUUID().withMessage('Invalid book ID'),
    param('plotId').isUUID().withMessage('Invalid plot ID'),
  ],
  plotController.getPlotById
);

router.patch(
  '/books/:bookId/plots/:plotId',
  [
    param('bookId').isUUID().withMessage('Invalid book ID'),
    param('plotId').isUUID().withMessage('Invalid plot ID'),
    body('name').optional().trim().isLength({ max: 100 }),
    body('description').optional().trim(),
    body('color').optional().trim(),
    body('importance').optional().isIn(['MAIN', 'SECONDARY', 'BACKGROUND']),
    body('status').optional().isIn(['ACTIVE', 'COMPLETED', 'PLANNED', 'DROPPED']),
  ],
  plotController.updatePlot
);

router.delete(
  '/books/:bookId/plots/:plotId',
  [
    param('bookId').isUUID().withMessage('Invalid book ID'),
    param('plotId').isUUID().withMessage('Invalid plot ID'),
  ],
  plotController.deletePlot
);

// ==================== 情节节点路由 ====================

router.post(
  '/books/:bookId/plot-nodes',
  [
    param('bookId').isUUID().withMessage('Invalid book ID'),
    body('plotId').isUUID().withMessage('plotId is required'),
    body('chapterId').optional().isUUID(),
    body('title')
      .trim()
      .notEmpty()
      .withMessage('Title is required')
      .isLength({ max: 200 }),
    body('description').optional().trim(),
    body('type')
      .optional()
      .isIn(['EVENT', 'SCENE', 'DECISION', 'CLIMAX', 'RESOLUTION', 'HOOK']),
    body('positionX').isNumeric().withMessage('positionX is required'),
    body('positionY').isNumeric().withMessage('positionY is required'),
  ],
  plotNodeController.createNode
);

router.get(
  '/books/:bookId/plot-nodes',
  [param('bookId').isUUID().withMessage('Invalid book ID')],
  plotNodeController.getNodes
);

router.get(
  '/books/:bookId/plot-nodes/:nodeId',
  [
    param('bookId').isUUID().withMessage('Invalid book ID'),
    param('nodeId').isUUID().withMessage('Invalid node ID'),
  ],
  plotNodeController.getNodeById
);

router.patch(
  '/books/:bookId/plot-nodes/:nodeId',
  [
    param('bookId').isUUID().withMessage('Invalid book ID'),
    param('nodeId').isUUID().withMessage('Invalid node ID'),
    body('plotId').optional().isUUID(),
    body('chapterId').optional().isUUID(),
    body('title').optional().trim().isLength({ max: 200 }),
    body('description').optional().trim(),
    body('type')
      .optional()
      .isIn(['EVENT', 'SCENE', 'DECISION', 'CLIMAX', 'RESOLUTION', 'HOOK']),
    body('positionX').optional().isNumeric(),
    body('positionY').optional().isNumeric(),
    body('status')
      .optional()
      .isIn(['PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED']),
  ],
  plotNodeController.updateNode
);

router.patch(
  '/books/:bookId/plot-nodes/positions',
  [
    param('bookId').isUUID().withMessage('Invalid book ID'),
    body('updates').isArray().withMessage('updates must be an array'),
    body('updates.*.id').isUUID().withMessage('Each update must have an id'),
    body('updates.*.positionX').isNumeric(),
    body('updates.*.positionY').isNumeric(),
  ],
  plotNodeController.updateNodePositions
);

router.delete(
  '/books/:bookId/plot-nodes/:nodeId',
  [
    param('bookId').isUUID().withMessage('Invalid book ID'),
    param('nodeId').isUUID().withMessage('Invalid node ID'),
  ],
  plotNodeController.deleteNode
);

// ==================== 情节边路由 ====================

router.post(
  '/books/:bookId/plot-edges',
  [
    param('bookId').isUUID().withMessage('Invalid book ID'),
    body('sourceId').isUUID().withMessage('sourceId is required'),
    body('targetId').isUUID().withMessage('targetId is required'),
    body('label').optional().trim(),
    body('type')
      .optional()
      .isIn([
        'SEQUENTIAL',
        'CAUSAL',
        'PARALLEL',
        'ALTERNATIVE',
        'FLASHBACK',
        'FORESHADOW',
      ]),
  ],
  plotEdgeController.createEdge
);

router.get(
  '/books/:bookId/plot-edges',
  [param('bookId').isUUID().withMessage('Invalid book ID')],
  plotEdgeController.getEdges
);

router.patch(
  '/books/:bookId/plot-edges/:edgeId',
  [
    param('bookId').isUUID().withMessage('Invalid book ID'),
    param('edgeId').isUUID().withMessage('Invalid edge ID'),
    body('label').optional().trim(),
    body('type')
      .optional()
      .isIn([
        'SEQUENTIAL',
        'CAUSAL',
        'PARALLEL',
        'ALTERNATIVE',
        'FLASHBACK',
        'FORESHADOW',
      ]),
  ],
  plotEdgeController.updateEdge
);

router.delete(
  '/books/:bookId/plot-edges/:edgeId',
  [
    param('bookId').isUUID().withMessage('Invalid book ID'),
    param('edgeId').isUUID().withMessage('Invalid edge ID'),
  ],
  plotEdgeController.deleteEdge
);

// ==================== 情节地图路由 ====================

router.get(
  '/books/:bookId/plot-map',
  [param('bookId').isUUID().withMessage('Invalid book ID')],
  plotMapController.getPlotMapData
);

// ==================== 世界观设定路由 ====================

router.post(
  '/books/:bookId/world-settings',
  [
    param('bookId').isUUID().withMessage('Invalid book ID'),
    body('category')
      .notEmpty()
      .isIn([
        'OVERVIEW',
        'GEOGRAPHY',
        'HISTORY',
        'CULTURE',
        'POLITICS',
        'ECONOMY',
        'MAGIC_SYSTEM',
        'TECHNOLOGY',
        'RACES',
        'ORGANIZATIONS',
        'LOCATIONS',
        'ITEMS',
        'LANGUAGES',
        'RELIGIONS',
        'CONFLICTS',
        'OTHER',
      ]),
    body('name')
      .trim()
      .notEmpty()
      .withMessage('Name is required')
      .isLength({ max: 200 }),
    body('content').trim().notEmpty().withMessage('Content is required'),
    body('description').optional().trim(),
    body('parentId').optional().isUUID(),
    body('order').optional().isInt(),
  ],
  worldSettingController.createSetting
);

router.get(
  '/books/:bookId/world-settings',
  [param('bookId').isUUID().withMessage('Invalid book ID')],
  worldSettingController.getSettings
);

router.get(
  '/books/:bookId/world-settings/tree',
  [param('bookId').isUUID().withMessage('Invalid book ID')],
  worldSettingController.getSettingTree
);

router.get(
  '/books/:bookId/world-settings/templates',
  worldSettingController.getTemplates
);

router.get(
  '/books/:bookId/world-settings/search',
  [
    param('bookId').isUUID().withMessage('Invalid book ID'),
  ],
  worldSettingController.searchSettings
);

router.get(
  '/books/:bookId/world-settings/:settingId',
  [
    param('bookId').isUUID().withMessage('Invalid book ID'),
    param('settingId').isUUID().withMessage('Invalid setting ID'),
  ],
  worldSettingController.getSettingById
);

router.patch(
  '/books/:bookId/world-settings/:settingId',
  [
    param('bookId').isUUID().withMessage('Invalid book ID'),
    param('settingId').isUUID().withMessage('Invalid setting ID'),
    body('category')
      .optional()
      .isIn([
        'OVERVIEW',
        'GEOGRAPHY',
        'HISTORY',
        'CULTURE',
        'POLITICS',
        'ECONOMY',
        'MAGIC_SYSTEM',
        'TECHNOLOGY',
        'RACES',
        'ORGANIZATIONS',
        'LOCATIONS',
        'ITEMS',
        'LANGUAGES',
        'RELIGIONS',
        'CONFLICTS',
        'OTHER',
      ]),
    body('name').optional().trim().isLength({ max: 200 }),
    body('content').optional().trim(),
    body('description').optional().trim(),
    body('parentId').optional().isUUID(),
    body('order').optional().isInt(),
  ],
  worldSettingController.updateSetting
);

router.delete(
  '/books/:bookId/world-settings/:settingId',
  [
    param('bookId').isUUID().withMessage('Invalid book ID'),
    param('settingId').isUUID().withMessage('Invalid setting ID'),
  ],
  worldSettingController.deleteSetting
);

router.post(
  '/books/:bookId/world-settings/reorder',
  [
    param('bookId').isUUID().withMessage('Invalid book ID'),
    body('category').notEmpty(),
    body('settingIds').isArray().withMessage('settingIds must be an array'),
  ],
  worldSettingController.reorderSettings
);

export default router;
