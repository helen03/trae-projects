/**
 * 视频脚本控制器
 */

import { Request, Response } from 'express';
import {
  scriptService,
  voiceoverService,
  timelineService,
  CreateVideoScriptInput,
  UpdateVideoScriptInput,
  CreateVideoShotInput,
  UpdateVideoShotInput,
  ReorderShotsInput,
  UpdateTimelineInput,
  VoiceoverGenerationOptions,
} from '../services/script';
import { successResponse, errorResponse } from '../utils/response';

export class ScriptController {
  // ==================== 脚本管理 ====================

  /**
   * 创建脚本
   */
  async createScript(req: Request, res: Response) {
    try {
      const userId = req.user!.id;
      const input: CreateVideoScriptInput = req.body;

      const script = await scriptService.createScript(userId, input);
      return successResponse(res, script, 'Script created successfully', 201);
    } catch (error: any) {
      return errorResponse(res, error.message, 400);
    }
  }

  /**
   * 获取脚本列表
   */
  async getScripts(req: Request, res: Response) {
    try {
      const userId = req.user!.id;
      const { status, videoType, search, page, limit } = req.query;

      const result = await scriptService.getScripts(userId, {
        status: status as string,
        videoType: videoType as string,
        search: search as string,
        page: page ? parseInt(page as string) : undefined,
        limit: limit ? parseInt(limit as string) : undefined,
      });

      return successResponse(res, result);
    } catch (error: any) {
      return errorResponse(res, error.message, 400);
    }
  }

  /**
   * 获取脚本详情
   */
  async getScriptById(req: Request, res: Response) {
    try {
      const userId = req.user!.id;
      const { scriptId } = req.params;

      const script = await scriptService.getScriptById(scriptId, userId);
      if (!script) {
        return errorResponse(res, 'Script not found', 404);
      }

      return successResponse(res, script);
    } catch (error: any) {
      return errorResponse(res, error.message, 400);
    }
  }

  /**
   * 更新脚本
   */
  async updateScript(req: Request, res: Response) {
    try {
      const userId = req.user!.id;
      const { scriptId } = req.params;
      const input: UpdateVideoScriptInput = req.body;

      const script = await scriptService.updateScript(scriptId, userId, input);
      return successResponse(res, script, 'Script updated successfully');
    } catch (error: any) {
      return errorResponse(res, error.message, 400);
    }
  }

  /**
   * 删除脚本
   */
  async deleteScript(req: Request, res: Response) {
    try {
      const userId = req.user!.id;
      const { scriptId } = req.params;

      await scriptService.deleteScript(scriptId, userId);
      return successResponse(res, null, 'Script deleted successfully');
    } catch (error: any) {
      return errorResponse(res, error.message, 400);
    }
  }

  /**
   * 复制脚本
   */
  async duplicateScript(req: Request, res: Response) {
    try {
      const userId = req.user!.id;
      const { scriptId } = req.params;
      const { newTitle } = req.body;

      const script = await scriptService.duplicateScript(scriptId, userId, newTitle);
      return successResponse(res, script, 'Script duplicated successfully', 201);
    } catch (error: any) {
      return errorResponse(res, error.message, 400);
    }
  }

  // ==================== 分镜管理 ====================

  /**
   * 创建分镜
   */
  async createShot(req: Request, res: Response) {
    try {
      const userId = req.user!.id;
      const { scriptId } = req.params;
      const input: CreateVideoShotInput = req.body;

      const shot = await scriptService.createShot(scriptId, userId, input);
      return successResponse(res, shot, 'Shot created successfully', 201);
    } catch (error: any) {
      return errorResponse(res, error.message, 400);
    }
  }

  /**
   * 批量创建分镜
   */
  async createShotsBatch(req: Request, res: Response) {
    try {
      const userId = req.user!.id;
      const { scriptId } = req.params;
      const { shots }: { shots: CreateVideoShotInput[] } = req.body;

      const createdShots = await scriptService.createShotsBatch(scriptId, userId, shots);
      return successResponse(res, createdShots, 'Shots created successfully', 201);
    } catch (error: any) {
      return errorResponse(res, error.message, 400);
    }
  }

  /**
   * 获取分镜列表
   */
  async getShots(req: Request, res: Response) {
    try {
      const userId = req.user!.id;
      const { scriptId } = req.params;

      const shots = await scriptService.getShots(scriptId, userId);
      return successResponse(res, shots);
    } catch (error: any) {
      return errorResponse(res, error.message, 400);
    }
  }

  /**
   * 获取单个分镜
   */
  async getShotById(req: Request, res: Response) {
    try {
      const userId = req.user!.id;
      const { shotId } = req.params;

      const shot = await scriptService.getShotById(shotId, userId);
      if (!shot) {
        return errorResponse(res, 'Shot not found', 404);
      }

      return successResponse(res, shot);
    } catch (error: any) {
      return errorResponse(res, error.message, 400);
    }
  }

  /**
   * 更新分镜
   */
  async updateShot(req: Request, res: Response) {
    try {
      const userId = req.user!.id;
      const { shotId } = req.params;
      const input: UpdateVideoShotInput = req.body;

      const shot = await scriptService.updateShot(shotId, userId, input);
      return successResponse(res, shot, 'Shot updated successfully');
    } catch (error: any) {
      return errorResponse(res, error.message, 400);
    }
  }

  /**
   * 删除分镜
   */
  async deleteShot(req: Request, res: Response) {
    try {
      const userId = req.user!.id;
      const { shotId } = req.params;

      await scriptService.deleteShot(shotId, userId);
      return successResponse(res, null, 'Shot deleted successfully');
    } catch (error: any) {
      return errorResponse(res, error.message, 400);
    }
  }

  /**
   * 重新排序分镜
   */
  async reorderShots(req: Request, res: Response) {
    try {
      const userId = req.user!.id;
      const { scriptId } = req.params;
      const input: ReorderShotsInput = req.body;

      const shots = await scriptService.reorderShots(scriptId, userId, input);
      return successResponse(res, shots, 'Shots reordered successfully');
    } catch (error: any) {
      return errorResponse(res, error.message, 400);
    }
  }

  // ==================== 统计与分析 ====================

  /**
   * 获取时长统计
   */
  async getDurationStats(req: Request, res: Response) {
    try {
      const userId = req.user!.id;
      const { scriptId } = req.params;

      const stats = await scriptService.getDurationStats(scriptId, userId);
      return successResponse(res, stats);
    } catch (error: any) {
      return errorResponse(res, error.message, 400);
    }
  }

  /**
   * 分析节奏
   */
  async analyzeRhythm(req: Request, res: Response) {
    try {
      const userId = req.user!.id;
      const { scriptId } = req.params;

      const analysis = await scriptService.analyzeRhythm(scriptId, userId);
      return successResponse(res, analysis);
    } catch (error: any) {
      return errorResponse(res, error.message, 400);
    }
  }

  // ==================== 口播稿管理 ====================

  /**
   * 生成口播稿
   */
  async generateVoiceover(req: Request, res: Response) {
    try {
      const userId = req.user!.id;
      const { scriptId } = req.params;
      const options: VoiceoverGenerationOptions = req.body;

      const voiceover = await voiceoverService.generateVoiceover(scriptId, userId, options);
      return successResponse(res, voiceover, 'Voiceover generated successfully');
    } catch (error: any) {
      return errorResponse(res, error.message, 400);
    }
  }

  /**
   * 预览口播稿
   */
  async previewVoiceover(req: Request, res: Response) {
    try {
      const userId = req.user!.id;
      const { scriptId } = req.params;
      const options: VoiceoverGenerationOptions = req.body;

      const preview = await voiceoverService.previewVoiceover(scriptId, userId, options);
      return successResponse(res, preview);
    } catch (error: any) {
      return errorResponse(res, error.message, 400);
    }
  }

  /**
   * 获取口播稿
   */
  async getVoiceover(req: Request, res: Response) {
    try {
      const userId = req.user!.id;
      const { scriptId } = req.params;

      const voiceover = await voiceoverService.getVoiceover(scriptId, userId);
      if (!voiceover) {
        return errorResponse(res, 'Voiceover not found', 404);
      }

      return successResponse(res, voiceover);
    } catch (error: any) {
      return errorResponse(res, error.message, 400);
    }
  }

  /**
   * 更新口播稿
   */
  async updateVoiceover(req: Request, res: Response) {
    try {
      const userId = req.user!.id;
      const { scriptId } = req.params;
      const { content, wordsPerMinute, segments } = req.body;

      const voiceover = await voiceoverService.updateVoiceover(scriptId, userId, {
        content,
        wordsPerMinute,
        segments,
      });
      return successResponse(res, voiceover, 'Voiceover updated successfully');
    } catch (error: any) {
      return errorResponse(res, error.message, 400);
    }
  }

  /**
   * 删除口播稿
   */
  async deleteVoiceover(req: Request, res: Response) {
    try {
      const userId = req.user!.id;
      const { scriptId } = req.params;

      await voiceoverService.deleteVoiceover(scriptId, userId);
      return successResponse(res, null, 'Voiceover deleted successfully');
    } catch (error: any) {
      return errorResponse(res, error.message, 400);
    }
  }

  /**
   * 导出口播稿
   */
  async exportVoiceover(req: Request, res: Response) {
    try {
      const userId = req.user!.id;
      const { scriptId } = req.params;
      const { format } = req.query as { format: 'txt' | 'docx' | 'pdf' | 'srt' };

      const result = await voiceoverService.exportVoiceover(scriptId, userId, format);

      res.setHeader('Content-Type', result.mimeType);
      res.setHeader('Content-Disposition', `attachment; filename="${result.filename}"`);
      res.send(result.content);
    } catch (error: any) {
      return errorResponse(res, error.message, 400);
    }
  }

  // ==================== 时间轴管理 ====================

  /**
   * 获取时间轴
   */
  async getTimeline(req: Request, res: Response) {
    try {
      const userId = req.user!.id;
      const { scriptId } = req.params;

      const timeline = await timelineService.getTimeline(scriptId, userId);
      if (!timeline) {
        return errorResponse(res, 'Timeline not found', 404);
      }

      return successResponse(res, timeline);
    } catch (error: any) {
      return errorResponse(res, error.message, 400);
    }
  }

  /**
   * 更新时间轴
   */
  async updateTimeline(req: Request, res: Response) {
    try {
      const userId = req.user!.id;
      const { scriptId } = req.params;
      const input: UpdateTimelineInput = req.body;

      const timeline = await timelineService.updateTimeline(scriptId, userId, input);
      return successResponse(res, timeline, 'Timeline updated successfully');
    } catch (error: any) {
      return errorResponse(res, error.message, 400);
    }
  }

  /**
   * 同步分镜到时间轴
   */
  async syncShotsToTimeline(req: Request, res: Response) {
    try {
      const userId = req.user!.id;
      const { scriptId } = req.params;

      const timeline = await timelineService.syncShotsToTimeline(scriptId, userId);
      return successResponse(res, timeline, 'Shots synced to timeline successfully');
    } catch (error: any) {
      return errorResponse(res, error.message, 400);
    }
  }

  /**
   * 设置时间轴缩放
   */
  async setTimelineZoom(req: Request, res: Response) {
    try {
      const userId = req.user!.id;
      const { scriptId } = req.params;
      const { zoomLevel, centerTime } = req.body;

      const timeline = await timelineService.setZoom(scriptId, userId, zoomLevel, centerTime);
      return successResponse(res, timeline);
    } catch (error: any) {
      return errorResponse(res, error.message, 400);
    }
  }

  /**
   * 滚动时间轴
   */
  async scrollTimeline(req: Request, res: Response) {
    try {
      const userId = req.user!.id;
      const { scriptId } = req.params;
      const { time, align } = req.body;

      const timeline = await timelineService.scrollTo(scriptId, userId, time, align);
      return successResponse(res, timeline);
    } catch (error: any) {
      return errorResponse(res, error.message, 400);
    }
  }

  /**
   * 适应全部内容
   */
  async fitTimelineToContent(req: Request, res: Response) {
    try {
      const userId = req.user!.id;
      const { scriptId } = req.params;

      const timeline = await timelineService.fitToContent(scriptId, userId);
      return successResponse(res, timeline);
    } catch (error: any) {
      return errorResponse(res, error.message, 400);
    }
  }

  /**
   * 获取分镜位置
   */
  async getShotPositions(req: Request, res: Response) {
    try {
      const userId = req.user!.id;
      const { scriptId } = req.params;

      const positions = await timelineService.getShotPositions(scriptId, userId);
      return successResponse(res, positions);
    } catch (error: any) {
      return errorResponse(res, error.message, 400);
    }
  }

  /**
   * 添加时间轴项目
   */
  async addTimelineItem(req: Request, res: Response) {
    try {
      const userId = req.user!.id;
      const { scriptId } = req.params;
      const { trackId, item } = req.body;

      const timeline = await timelineService.addTimelineItem(scriptId, userId, trackId, item);
      return successResponse(res, timeline, 'Timeline item added successfully');
    } catch (error: any) {
      return errorResponse(res, error.message, 400);
    }
  }

  /**
   * 更新时间轴项目
   */
  async updateTimelineItem(req: Request, res: Response) {
    try {
      const userId = req.user!.id;
      const { scriptId } = req.params;
      const { trackId, itemId, updates } = req.body;

      const timeline = await timelineService.updateTimelineItem(
        scriptId,
        userId,
        trackId,
        itemId,
        updates
      );
      return successResponse(res, timeline, 'Timeline item updated successfully');
    } catch (error: any) {
      return errorResponse(res, error.message, 400);
    }
  }

  /**
   * 删除时间轴项目
   */
  async removeTimelineItem(req: Request, res: Response) {
    try {
      const userId = req.user!.id;
      const { scriptId } = req.params;
      const { trackId, itemId } = req.body;

      const timeline = await timelineService.removeTimelineItem(scriptId, userId, trackId, itemId);
      return successResponse(res, timeline, 'Timeline item removed successfully');
    } catch (error: any) {
      return errorResponse(res, error.message, 400);
    }
  }

  /**
   * 移动时间轴项目
   */
  async moveTimelineItem(req: Request, res: Response) {
    try {
      const userId = req.user!.id;
      const { scriptId } = req.params;
      const { itemId, sourceTrackId, targetTrackId, newStartTime } = req.body;

      const timeline = await timelineService.moveTimelineItem(
        scriptId,
        userId,
        itemId,
        sourceTrackId,
        targetTrackId,
        newStartTime
      );
      return successResponse(res, timeline, 'Timeline item moved successfully');
    } catch (error: any) {
      return errorResponse(res, error.message, 400);
    }
  }

  /**
   * 添加标记点
   */
  async addMarker(req: Request, res: Response) {
    try {
      const userId = req.user!.id;
      const { scriptId } = req.params;
      const { time, label, color, type } = req.body;

      const timeline = await timelineService.addMarker(scriptId, userId, {
        time,
        label,
        color,
        type,
      });
      return successResponse(res, timeline, 'Marker added successfully');
    } catch (error: any) {
      return errorResponse(res, error.message, 400);
    }
  }

  /**
   * 更新标记点
   */
  async updateMarker(req: Request, res: Response) {
    try {
      const userId = req.user!.id;
      const { scriptId } = req.params;
      const { markerId, updates } = req.body;

      const timeline = await timelineService.updateMarker(scriptId, userId, markerId, updates);
      return successResponse(res, timeline, 'Marker updated successfully');
    } catch (error: any) {
      return errorResponse(res, error.message, 400);
    }
  }

  /**
   * 删除标记点
   */
  async removeMarker(req: Request, res: Response) {
    try {
      const userId = req.user!.id;
      const { scriptId } = req.params;
      const { markerId } = req.body;

      const timeline = await timelineService.removeMarker(scriptId, userId, markerId);
      return successResponse(res, timeline, 'Marker removed successfully');
    } catch (error: any) {
      return errorResponse(res, error.message, 400);
    }
  }
}

export const scriptController = new ScriptController();
