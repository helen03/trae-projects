/**
 * 剧本场景工具路由
 * Screenplay Scene Tool Routes
 */

import { Router } from 'express';
import { screenplayController } from './controller';

const router = Router();

// ==================== 剧本管理路由 ====================

// 创建剧本
router.post('/screenplays', (req, res) => screenplayController.createScreenplay(req, res));

// 获取剧本列表
router.get('/screenplays', (req, res) => screenplayController.getScreenplays(req, res));

// 获取剧本详情
router.get('/screenplays/:id', (req, res) => screenplayController.getScreenplay(req, res));

// 更新剧本
router.put('/screenplays/:id', (req, res) => screenplayController.updateScreenplay(req, res));

// 删除剧本
router.delete('/screenplays/:id', (req, res) => screenplayController.deleteScreenplay(req, res));

// ==================== 场景管理路由 ====================

// 创建场景
router.post('/screenplays/:screenplayId/scenes', (req, res) => screenplayController.createScene(req, res));

// 获取场景列表
router.get('/screenplays/:screenplayId/scenes', (req, res) => screenplayController.getScenes(req, res));

// 获取场景详情
router.get('/scenes/:sceneId', (req, res) => screenplayController.getScene(req, res));

// 更新场景
router.put('/scenes/:sceneId', (req, res) => screenplayController.updateScene(req, res));

// 删除场景
router.delete('/scenes/:sceneId', (req, res) => screenplayController.deleteScene(req, res));

// 获取场景统计
router.get('/screenplays/:screenplayId/scenes/statistics', (req, res) => screenplayController.getSceneStatistics(req, res));

// 重新排序场景
router.post('/screenplays/:screenplayId/scenes/reorder', (req, res) => screenplayController.reorderScenes(req, res));

// 批量更新场景状态
router.post('/scenes/batch-update-status', (req, res) => screenplayController.batchUpdateSceneStatus(req, res));

// ==================== 场景元素管理路由 ====================

// 添加场景元素
router.post('/scenes/:sceneId/elements', (req, res) => screenplayController.addElement(req, res));

// 更新场景元素
router.put('/scenes/:sceneId/elements/:elementId', (req, res) => screenplayController.updateElement(req, res));

// 删除场景元素
router.delete('/scenes/:sceneId/elements/:elementId', (req, res) => screenplayController.deleteElement(req, res));

// 重新排序场景元素
router.post('/scenes/:sceneId/elements/reorder', (req, res) => screenplayController.reorderElements(req, res));

// ==================== 角色管理路由 ====================

// 创建角色
router.post('/screenplays/:screenplayId/characters', (req, res) => screenplayController.createCharacter(req, res));

// 获取角色列表
router.get('/screenplays/:screenplayId/characters', (req, res) => screenplayController.getCharacters(req, res));

// 获取角色详情
router.get('/characters/:characterId', (req, res) => screenplayController.getCharacter(req, res));

// 更新角色
router.put('/characters/:characterId', (req, res) => screenplayController.updateCharacter(req, res));

// 删除角色
router.delete('/characters/:characterId', (req, res) => screenplayController.deleteCharacter(req, res));

// 获取角色对白统计
router.get('/characters/:characterId/dialogue-stats', (req, res) => screenplayController.getCharacterDialogueStats(req, res));

// ==================== 格式校正路由 ====================

// 解析剧本文本
router.post('/format/parse', (req, res) => screenplayController.parseScreenplay(req, res));

// 验证剧本格式
router.post('/format/validate', (req, res) => screenplayController.validateFormat(req, res));

// 自动校正剧本格式
router.post('/format/auto-correct', (req, res) => screenplayController.autoCorrect(req, res));

// 转换为标准格式
router.post('/format/to-standard', (req, res) => screenplayController.toStandardFormat(req, res));

// ==================== 对白优化路由 ====================

// 分析对白
router.post('/dialogue/analyze', (req, res) => screenplayController.analyzeDialogue(req, res));

// 批量分析对白
router.post('/dialogue/analyze-batch', (req, res) => screenplayController.analyzeDialogues(req, res));

// 生成对白改进建议
router.post('/dialogue/improvements', (req, res) => screenplayController.generateDialogueImprovements(req, res));

// ==================== TTS朗读路由 ====================

// 朗读对白
router.post('/tts/speak', (req, res) => screenplayController.speakDialogue(req, res));

// 批量朗读对白
router.post('/tts/speak-batch', (req, res) => screenplayController.speakMultipleDialogues(req, res));

// 获取可用的语音列表
router.get('/tts/voices', (req, res) => screenplayController.getVoices(req, res));

// 配置TTS服务
router.post('/tts/configure', (req, res) => screenplayController.configureTTS(req, res));

// 为角色生成默认语音设置
router.post('/tts/generate-voice-settings', (req, res) => screenplayController.generateVoiceSettings(req, res));

// 获取TTS预览文本
router.get('/tts/preview-text', (req, res) => screenplayController.getTTSPreviewText(req, res));

export default router;
