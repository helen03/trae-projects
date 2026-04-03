/**
 * 公众号文章场景路由
 * 定义模板、热点、草稿、排版、预览等相关API端点
 */

import { Router } from 'express';
import * as articleController from '../controllers/article.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

// ==================== 模板路由 ====================

// 获取模板列表
router.get('/templates', articleController.getTemplates);

// 获取模板分类
router.get('/templates/categories', articleController.getTemplateCategories);

// 获取推荐模板
router.get('/templates/recommended', articleController.getRecommendedTemplates);

// 获取单个模板
router.get('/templates/:id', articleController.getTemplateById);

// 创建模板（需要登录）
router.post('/templates', authenticate, articleController.createTemplate);

// 更新模板（需要登录）
router.put('/templates/:id', authenticate, articleController.updateTemplate);

// 删除模板（需要登录）
router.delete('/templates/:id', authenticate, articleController.deleteTemplate);

// ==================== 热点话题路由 ====================

// 获取热点话题列表
router.get('/hot-topics', articleController.getHotTopics);

// 搜索热点话题
router.get('/hot-topics/search', articleController.searchHotTopics);

// 抓取热点话题（需要登录）
router.post('/hot-topics/fetch', authenticate, articleController.fetchHotTopics);

// 收藏/取消收藏热点话题（需要登录）
router.post('/hot-topics/:id/favorite', authenticate, articleController.toggleFavoriteHotTopic);

// 根据热点创建草稿（需要登录）
router.post('/hot-topics/:id/draft', authenticate, articleController.createDraftFromHotTopic);

// ==================== 草稿路由 ====================

// 获取草稿列表（需要登录）
router.get('/drafts', authenticate, articleController.getDrafts);

// 获取最近编辑的草稿（需要登录）
router.get('/drafts/recent', authenticate, articleController.getRecentDrafts);

// 获取单个草稿（需要登录）
router.get('/drafts/:id', authenticate, articleController.getDraftById);

// 创建草稿（需要登录）
router.post('/drafts', authenticate, articleController.createDraft);

// 更新草稿（需要登录）
router.put('/drafts/:id', authenticate, articleController.updateDraft);

// 删除草稿（需要登录）
router.delete('/drafts/:id', authenticate, articleController.deleteDraft);

// 发布文章（需要登录）
router.post('/drafts/:id/publish', authenticate, articleController.publishDraft);

// 复制草稿（需要登录）
router.post('/drafts/:id/duplicate', authenticate, articleController.duplicateDraft);

// 应用模板到草稿（需要登录）
router.post('/drafts/:id/apply-template', authenticate, articleController.applyTemplateToDraft);

// ==================== 排版路由 ====================

// 获取排版预设
router.get('/format/presets', articleController.getFormatPresets);

// 自动排版
router.post('/format/auto', articleController.autoFormat);

// 分析内容
router.post('/format/analyze', articleController.analyzeContent);

// ==================== 预览路由 ====================

// 获取预览设备尺寸
router.get('/preview/devices', articleController.getPreviewDevices);

// 生成预览
router.post('/preview/generate', articleController.generatePreview);

// 生成分享预览
router.post('/preview/share', articleController.generateSharePreview);

export default router;
