/**
 * 视频脚本路由
 */

import { Router } from 'express';
import { scriptController } from '../controllers/script.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

// 所有路由都需要认证
router.use(authenticate);

// ==================== 脚本管理 ====================

// 创建脚本
router.post('/', scriptController.createScript);

// 获取脚本列表
router.get('/', scriptController.getScripts);

// 获取脚本详情
router.get('/:scriptId', scriptController.getScriptById);

// 更新脚本
router.patch('/:scriptId', scriptController.updateScript);

// 删除脚本
router.delete('/:scriptId', scriptController.deleteScript);

// 复制脚本
router.post('/:scriptId/duplicate', scriptController.duplicateScript);

// ==================== 分镜管理 ====================

// 创建分镜
router.post('/:scriptId/shots', scriptController.createShot);

// 批量创建分镜
router.post('/:scriptId/shots/batch', scriptController.createShotsBatch);

// 获取分镜列表
router.get('/:scriptId/shots', scriptController.getShots);

// 重新排序分镜
router.post('/:scriptId/shots/reorder', scriptController.reorderShots);

// 获取单个分镜
router.get('/:scriptId/shots/:shotId', scriptController.getShotById);

// 更新分镜
router.patch('/:scriptId/shots/:shotId', scriptController.updateShot);

// 删除分镜
router.delete('/:scriptId/shots/:shotId', scriptController.deleteShot);

// ==================== 统计与分析 ====================

// 获取时长统计
router.get('/:scriptId/stats/duration', scriptController.getDurationStats);

// 分析节奏
router.get('/:scriptId/analysis/rhythm', scriptController.analyzeRhythm);

// ==================== 口播稿管理 ====================

// 生成口播稿
router.post('/:scriptId/voiceover/generate', scriptController.generateVoiceover);

// 预览口播稿
router.post('/:scriptId/voiceover/preview', scriptController.previewVoiceover);

// 获取口播稿
router.get('/:scriptId/voiceover', scriptController.getVoiceover);

// 更新口播稿
router.patch('/:scriptId/voiceover', scriptController.updateVoiceover);

// 删除口播稿
router.delete('/:scriptId/voiceover', scriptController.deleteVoiceover);

// 导出口播稿
router.get('/:scriptId/voiceover/export', scriptController.exportVoiceover);

// ==================== 时间轴管理 ====================

// 获取时间轴
router.get('/:scriptId/timeline', scriptController.getTimeline);

// 更新时间轴
router.patch('/:scriptId/timeline', scriptController.updateTimeline);

// 同步分镜到时间轴
router.post('/:scriptId/timeline/sync', scriptController.syncShotsToTimeline);

// 设置时间轴缩放
router.post('/:scriptId/timeline/zoom', scriptController.setTimelineZoom);

// 滚动时间轴
router.post('/:scriptId/timeline/scroll', scriptController.scrollTimeline);

// 适应全部内容
router.post('/:scriptId/timeline/fit', scriptController.fitTimelineToContent);

// 获取分镜位置
router.get('/:scriptId/timeline/positions', scriptController.getShotPositions);

// 添加时间轴项目
router.post('/:scriptId/timeline/items', scriptController.addTimelineItem);

// 更新时间轴项目
router.patch('/:scriptId/timeline/items', scriptController.updateTimelineItem);

// 删除时间轴项目
router.delete('/:scriptId/timeline/items', scriptController.removeTimelineItem);

// 移动时间轴项目
router.post('/:scriptId/timeline/items/move', scriptController.moveTimelineItem);

// 添加标记点
router.post('/:scriptId/timeline/markers', scriptController.addMarker);

// 更新标记点
router.patch('/:scriptId/timeline/markers', scriptController.updateMarker);

// 删除标记点
router.delete('/:scriptId/timeline/markers', scriptController.removeMarker);

export default router;
