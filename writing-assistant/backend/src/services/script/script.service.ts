/**
 * 视频脚本服务
 * 提供视频脚本的CRUD操作和分镜管理
 */

import { prisma } from '../../models/prisma';
import {
  VideoScript,
  VideoScriptListItem,
  VideoScriptDetail,
  CreateVideoScriptInput,
  UpdateVideoScriptInput,
  VideoShot,
  CreateVideoShotInput,
  UpdateVideoShotInput,
  ReorderShotsInput,
  DurationStats,
  RhythmAnalysis,
  ShotType,
  ShotStatus,
  VideoType,
  VideoScriptStatus,
  CameraAngle,
  CameraMovement,
  AudioType,
  VIDEO_TYPE_LABELS,
  SHOT_TYPE_LABELS,
  SHOT_STATUS_LABELS,
} from './types';

export class ScriptService {
  /**
   * 创建视频脚本
   */
  async createScript(userId: string, input: CreateVideoScriptInput): Promise<VideoScript> {
    const script = await prisma.videoScript.create({
      data: {
        userId,
        title: input.title,
        description: input.description,
        coverImage: input.coverImage,
        videoType: input.videoType,
        targetDuration: input.targetDuration,
        aspectRatio: input.aspectRatio || '16:9',
        resolution: input.resolution,
        status: 'DRAFT',
        totalDuration: 0,
        shotCount: 0,
      },
    });

    // 创建默认时间轴配置
    await prisma.videoTimeline.create({
      data: {
        scriptId: script.id,
        zoomLevel: 1.0,
        pixelPerSecond: 10.0,
        visibleStart: 0,
        visibleEnd: input.targetDuration || 300,
        tracks: JSON.stringify([
          {
            id: 'video-track-1',
            name: '视频轨道 1',
            type: 'video',
            visible: true,
            locked: false,
            items: [],
          },
          {
            id: 'audio-track-1',
            name: '音频轨道 1',
            type: 'audio',
            visible: true,
            locked: false,
            items: [],
          },
        ]),
        markers: JSON.stringify([]),
      },
    });

    return this.mapToVideoScript(script);
  }

  /**
   * 获取脚本列表
   */
  async getScripts(userId: string, options?: {
    status?: string;
    videoType?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<{ items: VideoScriptListItem[]; total: number }> {
    const { status, videoType, search, page = 1, limit = 20 } = options || {};

    const where: any = { userId };
    if (status) where.status = status;
    if (videoType) where.videoType = videoType;
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [scripts, total] = await Promise.all([
      prisma.videoScript.findMany({
        where,
        orderBy: { updatedAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          title: true,
          description: true,
          coverImage: true,
          status: true,
          videoType: true,
          targetDuration: true,
          totalDuration: true,
          shotCount: true,
          updatedAt: true,
        },
      }),
      prisma.videoScript.count({ where }),
    ]);

    return {
      items: scripts.map(s => ({
        ...s,
        status: s.status as any,
        videoType: s.videoType as any,
      })),
      total,
    };
  }

  /**
   * 获取脚本详情
   */
  async getScriptById(scriptId: string, userId: string): Promise<VideoScriptDetail | null> {
    const script = await prisma.videoScript.findFirst({
      where: { id: scriptId, userId },
      include: {
        shots: {
          orderBy: { shotNumber: 'asc' },
        },
        timelines: true,
        voiceoverScripts: true,
      },
    });

    if (!script) return null;

    return {
      ...this.mapToVideoScript(script),
      shots: script.shots.map(s => this.mapToVideoShot(s)),
      timeline: script.timelines[0] ? this.mapToVideoTimeline(script.timelines[0]) : undefined,
      voiceoverScript: script.voiceoverScripts[0] ? this.mapToVoiceoverScript(script.voiceoverScripts[0]) : undefined,
    };
  }

  /**
   * 更新脚本
   */
  async updateScript(
    scriptId: string,
    userId: string,
    input: UpdateVideoScriptInput
  ): Promise<VideoScript> {
    const script = await prisma.videoScript.updateMany({
      where: { id: scriptId, userId },
      data: {
        ...input,
        completedAt: input.status === 'COMPLETED' ? new Date() : undefined,
      },
    });

    if (script.count === 0) {
      throw new Error('Script not found or unauthorized');
    }

    const updated = await prisma.videoScript.findUnique({
      where: { id: scriptId },
    });

    return this.mapToVideoScript(updated!);
  }

  /**
   * 删除脚本
   */
  async deleteScript(scriptId: string, userId: string): Promise<void> {
    const result = await prisma.videoScript.deleteMany({
      where: { id: scriptId, userId },
    });

    if (result.count === 0) {
      throw new Error('Script not found or unauthorized');
    }
  }

  /**
   * 创建分镜
   */
  async createShot(
    scriptId: string,
    userId: string,
    input: CreateVideoShotInput
  ): Promise<VideoShot> {
    // 验证脚本所有权
    const script = await prisma.videoScript.findFirst({
      where: { id: scriptId, userId },
      include: { shots: { orderBy: { shotNumber: 'desc' }, take: 1 } },
    });

    if (!script) {
      throw new Error('Script not found or unauthorized');
    }

    // 计算新的分镜序号和开始时间
    const lastShot = script.shots[0];
    const shotNumber = lastShot ? lastShot.shotNumber + 1 : 1;
    const startTime = lastShot ? lastShot.endTime : 0;
    const duration = input.duration || 3;

    const shot = await prisma.videoShot.create({
      data: {
        scriptId,
        shotNumber,
        title: input.title,
        description: input.description,
        shotType: input.shotType || 'MEDIUM',
        cameraAngle: input.cameraAngle,
        cameraMovement: input.cameraMovement,
        duration,
        startTime,
        endTime: startTime + duration,
        audioType: input.audioType || 'VOICEOVER',
        audioContent: input.audioContent,
        musicNote: input.musicNote,
        referenceImages: input.referenceImages || [],
        props: input.props || [],
        characters: input.characters || [],
        location: input.location,
        notes: input.notes,
        status: 'PENDING',
      },
    });

    // 更新脚本统计
    await this.updateScriptStats(scriptId);

    return this.mapToVideoShot(shot);
  }

  /**
   * 批量创建分镜
   */
  async createShotsBatch(
    scriptId: string,
    userId: string,
    inputs: CreateVideoShotInput[]
  ): Promise<VideoShot[]> {
    const script = await prisma.videoScript.findFirst({
      where: { id: scriptId, userId },
      include: { shots: { orderBy: { shotNumber: 'desc' }, take: 1 } },
    });

    if (!script) {
      throw new Error('Script not found or unauthorized');
    }

    let currentShotNumber = script.shots[0]?.shotNumber || 0;
    let currentStartTime = script.shots[0]?.endTime || 0;

    const shots = await prisma.$transaction(
      inputs.map((input, index) => {
        currentShotNumber++;
        const duration = input.duration || 3;
        const startTime = currentStartTime;
        currentStartTime += duration;

        return prisma.videoShot.create({
          data: {
            scriptId,
            shotNumber: currentShotNumber,
            title: input.title,
            description: input.description,
            shotType: input.shotType || 'MEDIUM',
            cameraAngle: input.cameraAngle,
            cameraMovement: input.cameraMovement,
            duration,
            startTime,
            endTime: startTime + duration,
            audioType: input.audioType || 'VOICEOVER',
            audioContent: input.audioContent,
            musicNote: input.musicNote,
            referenceImages: input.referenceImages || [],
            props: input.props || [],
            characters: input.characters || [],
            location: input.location,
            notes: input.notes,
            status: 'PENDING',
          },
        });
      })
    );

    await this.updateScriptStats(scriptId);

    return shots.map(s => this.mapToVideoShot(s));
  }

  /**
   * 更新分镜
   */
  async updateShot(
    shotId: string,
    userId: string,
    input: UpdateVideoShotInput
  ): Promise<VideoShot> {
    // 验证分镜所有权
    const existingShot = await prisma.videoShot.findFirst({
      where: { id: shotId },
      include: { script: true },
    });

    if (!existingShot || existingShot.script.userId !== userId) {
      throw new Error('Shot not found or unauthorized');
    }

    // 如果时长改变，需要更新后续分镜的时间
    const durationChanged = input.duration !== undefined && input.duration !== existingShot.duration;

    const shot = await prisma.videoShot.update({
      where: { id: shotId },
      data: {
        ...input,
        endTime: input.duration
          ? existingShot.startTime + input.duration
          : existingShot.endTime,
      },
    });

    // 如果时长改变，更新后续分镜
    if (durationChanged) {
      await this.recalculateShotTimes(existingShot.scriptId);
    }

    await this.updateScriptStats(existingShot.scriptId);

    return this.mapToVideoShot(shot);
  }

  /**
   * 删除分镜
   */
  async deleteShot(shotId: string, userId: string): Promise<void> {
    const shot = await prisma.videoShot.findFirst({
      where: { id: shotId },
      include: { script: true },
    });

    if (!shot || shot.script.userId !== userId) {
      throw new Error('Shot not found or unauthorized');
    }

    const scriptId = shot.scriptId;

    await prisma.$transaction([
      prisma.videoShot.delete({ where: { id: shotId } }),
      // 重新排序分镜序号
      prisma.$executeRaw`
        UPDATE video_shots 
        SET shot_number = shot_number - 1 
        WHERE script_id = ${scriptId} AND shot_number > ${shot.shotNumber}
      `,
    ]);

    // 重新计算时间
    await this.recalculateShotTimes(scriptId);
    await this.updateScriptStats(scriptId);
  }

  /**
   * 重新排序分镜
   */
  async reorderShots(
    scriptId: string,
    userId: string,
    input: ReorderShotsInput
  ): Promise<VideoShot[]> {
    const script = await prisma.videoScript.findFirst({
      where: { id: scriptId, userId },
    });

    if (!script) {
      throw new Error('Script not found or unauthorized');
    }

    // 更新分镜序号
    await prisma.$transaction(
      input.shotIds.map((shotId, index) =>
        prisma.videoShot.update({
          where: { id: shotId },
          data: { shotNumber: index + 1 },
        })
      )
    );

    // 重新计算时间
    await this.recalculateShotTimes(scriptId);

    const shots = await prisma.videoShot.findMany({
      where: { scriptId },
      orderBy: { shotNumber: 'asc' },
    });

    return shots.map(s => this.mapToVideoShot(s));
  }

  /**
   * 获取分镜列表
   */
  async getShots(scriptId: string, userId: string): Promise<VideoShot[]> {
    const script = await prisma.videoScript.findFirst({
      where: { id: scriptId, userId },
    });

    if (!script) {
      throw new Error('Script not found or unauthorized');
    }

    const shots = await prisma.videoShot.findMany({
      where: { scriptId },
      orderBy: { shotNumber: 'asc' },
    });

    return shots.map(s => this.mapToVideoShot(s));
  }

  /**
   * 获取单个分镜
   */
  async getShotById(shotId: string, userId: string): Promise<VideoShot | null> {
    const shot = await prisma.videoShot.findFirst({
      where: { id: shotId },
      include: { script: true },
    });

    if (!shot || shot.script.userId !== userId) {
      return null;
    }

    return this.mapToVideoShot(shot);
  }

  /**
   * 重新计算所有分镜的时间
   */
  private async recalculateShotTimes(scriptId: string): Promise<void> {
    const shots = await prisma.videoShot.findMany({
      where: { scriptId },
      orderBy: { shotNumber: 'asc' },
    });

    let currentTime = 0;

    await prisma.$transaction(
      shots.map(shot => {
        const startTime = currentTime;
        currentTime += shot.duration;

        return prisma.videoShot.update({
          where: { id: shot.id },
          data: {
            startTime,
            endTime: currentTime,
          },
        });
      })
    );
  }

  /**
   * 更新脚本统计信息
   */
  private async updateScriptStats(scriptId: string): Promise<void> {
    const shots = await prisma.videoShot.findMany({
      where: { scriptId },
    });

    const totalDuration = shots.reduce((sum, s) => sum + s.duration, 0);

    await prisma.videoScript.update({
      where: { id: scriptId },
      data: {
        totalDuration,
        shotCount: shots.length,
      },
    });
  }

  /**
   * 获取时长统计
   */
  async getDurationStats(scriptId: string, userId: string): Promise<DurationStats> {
    const script = await prisma.videoScript.findFirst({
      where: { id: scriptId, userId },
      include: { shots: true },
    });

    if (!script) {
      throw new Error('Script not found or unauthorized');
    }

    const shots = script.shots;
    const completedShots = shots.filter(s => s.status === 'COMPLETED');

    // 按镜头类型统计
    const byShotType = {} as Record<ShotType, { count: number; duration: number }>;
    shots.forEach(shot => {
      if (!byShotType[shot.shotType as ShotType]) {
        byShotType[shot.shotType as ShotType] = { count: 0, duration: 0 };
      }
      byShotType[shot.shotType as ShotType].count++;
      byShotType[shot.shotType as ShotType].duration += shot.duration;
    });

    // 按状态统计
    const byStatus = {} as Record<ShotStatus, { count: number; duration: number }>;
    shots.forEach(shot => {
      if (!byStatus[shot.status as ShotStatus]) {
        byStatus[shot.status as ShotStatus] = { count: 0, duration: 0 };
      }
      byStatus[shot.status as ShotStatus].count++;
      byStatus[shot.status as ShotStatus].duration += shot.duration;
    });

    // 预估拍摄时间（简单估算：每个分镜平均5分钟拍摄时间）
    const estimatedShootingTime = shots.length * 5;
    // 预估剪辑时间（总时长的3-5倍）
    const estimatedEditingTime = Math.ceil(script.totalDuration / 60 * 4);

    return {
      totalDuration: script.totalDuration,
      totalShots: shots.length,
      completedShots: completedShots.length,
      remainingShots: shots.length - completedShots.length,
      estimatedShootingTime,
      estimatedEditingTime,
      byShotType,
      byStatus,
    };
  }

  /**
   * 分析节奏
   */
  async analyzeRhythm(scriptId: string, userId: string): Promise<RhythmAnalysis> {
    const script = await prisma.videoScript.findFirst({
      where: { id: scriptId, userId },
      include: { shots: { orderBy: { shotNumber: 'asc' } } },
    });

    if (!script) {
      throw new Error('Script not found or unauthorized');
    }

    const shots = script.shots;
    if (shots.length === 0) {
      return {
        totalDuration: 0,
        shotCount: 0,
        averageShotDuration: 0,
        shortestShot: { shotNumber: 0, duration: 0 },
        longestShot: { shotNumber: 0, duration: 0 },
        pacingScore: 0,
        pacingDistribution: { fast: 0, normal: 0, slow: 0 },
        rhythmPattern: [],
        suggestions: ['添加分镜以开始节奏分析'],
      };
    }

    const durations = shots.map(s => s.duration);
    const totalDuration = durations.reduce((a, b) => a + b, 0);
    const averageShotDuration = totalDuration / shots.length;

    // 找出最短和最长分镜
    const minDuration = Math.min(...durations);
    const maxDuration = Math.max(...durations);
    const shortestShot = shots.find(s => s.duration === minDuration)!;
    const longestShot = shots.find(s => s.duration === maxDuration)!;

    // 节奏分布
    const fast = shots.filter(s => s.duration < 2).length;
    const normal = shots.filter(s => s.duration >= 2 && s.duration <= 5).length;
    const slow = shots.filter(s => s.duration > 5).length;

    // 计算节奏分数（基于多样性和合理性）
    const idealAverage = 3; // 理想平均时长3秒
    const variance = durations.reduce((sum, d) => sum + Math.pow(d - idealAverage, 2), 0) / durations.length;
    const pacingScore = Math.max(0, Math.min(100, 100 - Math.sqrt(variance) * 10));

    // 分析节奏模式
    const rhythmPattern = this.analyzeRhythmPattern(shots);

    // 生成建议
    const suggestions = this.generateRhythmSuggestions(shots, averageShotDuration, { fast, normal, slow });

    return {
      totalDuration,
      shotCount: shots.length,
      averageShotDuration,
      shortestShot: { shotNumber: shortestShot.shotNumber, duration: shortestShot.duration },
      longestShot: { shotNumber: longestShot.shotNumber, duration: longestShot.duration },
      pacingScore: Math.round(pacingScore),
      pacingDistribution: {
        fast: Math.round((fast / shots.length) * 100),
        normal: Math.round((normal / shots.length) * 100),
        slow: Math.round((slow / shots.length) * 100),
      },
      rhythmPattern,
      suggestions,
    };
  }

  /**
   * 分析节奏模式
   */
  private analyzeRhythmPattern(shots: any[]): RhythmAnalysis['rhythmPattern'] {
    const patterns: RhythmAnalysis['rhythmPattern'] = [];
    const windowSize = 5; // 每5个分镜分析一次

    for (let i = 0; i < shots.length; i += windowSize) {
      const window = shots.slice(i, i + windowSize);
      const avgDuration = window.reduce((sum, s) => sum + s.duration, 0) / window.length;
      const startTime = window[0].startTime;
      const endTime = window[window.length - 1].endTime;

      let intensity: 'high' | 'medium' | 'low';
      let description: string;

      if (avgDuration < 2) {
        intensity = 'high';
        description = '快节奏剪辑，适合紧张或兴奋的场景';
      } else if (avgDuration > 5) {
        intensity = 'low';
        description = '慢节奏叙事，适合情感表达或细节展示';
      } else {
        intensity = 'medium';
        description = '中等节奏，适合常规叙事';
      }

      patterns.push({
        timeRange: [startTime, endTime],
        intensity,
        description,
      });
    }

    return patterns;
  }

  /**
   * 生成节奏建议
   */
  private generateRhythmSuggestions(
    shots: any[],
    averageDuration: number,
    distribution: { fast: number; normal: number; slow: number }
  ): string[] {
    const suggestions: string[] = [];

    if (averageDuration > 5) {
      suggestions.push('平均镜头时长较长，考虑增加一些短镜头来提升节奏感');
    }

    if (distribution.fast > 50) {
      suggestions.push('快节奏镜头较多，注意给观众留出消化信息的时间');
    }

    if (distribution.slow > 50) {
      suggestions.push('慢节奏镜头较多，考虑适当加快剪辑节奏');
    }

    // 检查是否有连续长镜头
    let consecutiveLong = 0;
    let maxConsecutiveLong = 0;
    shots.forEach(shot => {
      if (shot.duration > 8) {
        consecutiveLong++;
        maxConsecutiveLong = Math.max(maxConsecutiveLong, consecutiveLong);
      } else {
        consecutiveLong = 0;
      }
    });

    if (maxConsecutiveLong >= 3) {
      suggestions.push('存在连续长镜头，建议在长镜头之间插入短镜头来调节节奏');
    }

    // 检查镜头时长变化
    let hasGoodVariation = false;
    for (let i = 1; i < shots.length; i++) {
      const diff = Math.abs(shots[i].duration - shots[i - 1].duration);
      if (diff >= 2) {
        hasGoodVariation = true;
        break;
      }
    }

    if (!hasGoodVariation && shots.length > 5) {
      suggestions.push('镜头时长变化较小，建议增加时长多样性来提升视觉节奏');
    }

    if (suggestions.length === 0) {
      suggestions.push('节奏分布良好，继续保持！');
    }

    return suggestions;
  }

  /**
   * 复制脚本
   */
  async duplicateScript(scriptId: string, userId: string, newTitle?: string): Promise<VideoScript> {
    const original = await prisma.videoScript.findFirst({
      where: { id: scriptId, userId },
      include: { shots: true },
    });

    if (!original) {
      throw new Error('Script not found or unauthorized');
    }

    // 创建新脚本
    const newScript = await prisma.videoScript.create({
      data: {
        userId,
        title: newTitle || `${original.title} (副本)`,
        description: original.description,
        coverImage: original.coverImage,
        videoType: original.videoType,
        targetDuration: original.targetDuration,
        aspectRatio: original.aspectRatio,
        resolution: original.resolution,
        status: 'DRAFT',
        totalDuration: original.totalDuration,
        shotCount: original.shotCount,
      },
    });

    // 复制分镜
    if (original.shots.length > 0) {
      await prisma.videoShot.createMany({
        data: original.shots.map(shot => ({
          scriptId: newScript.id,
          shotNumber: shot.shotNumber,
          title: shot.title,
          description: shot.description,
          shotType: shot.shotType,
          cameraAngle: shot.cameraAngle,
          cameraMovement: shot.cameraMovement,
          duration: shot.duration,
          startTime: shot.startTime,
          endTime: shot.endTime,
          audioType: shot.audioType,
          audioContent: shot.audioContent,
          musicNote: shot.musicNote,
          referenceImages: shot.referenceImages,
          props: shot.props,
          characters: shot.characters,
          location: shot.location,
          notes: shot.notes,
          status: 'PENDING' as any,
        })),
      });
    }

    // 复制时间轴配置
    const originalTimeline = await prisma.videoTimeline.findFirst({
      where: { scriptId },
    });

    if (originalTimeline) {
      await prisma.videoTimeline.create({
        data: {
          scriptId: newScript.id,
          zoomLevel: originalTimeline.zoomLevel,
          pixelPerSecond: originalTimeline.pixelPerSecond,
          visibleStart: originalTimeline.visibleStart,
          visibleEnd: originalTimeline.visibleEnd,
          tracks: originalTimeline.tracks,
          markers: originalTimeline.markers,
        },
      });
    }

    return this.mapToVideoScript(newScript);
  }

  // ==================== 数据映射方法 ====================

  private mapToVideoScript(data: any): VideoScript {
    return {
      id: data.id,
      userId: data.userId,
      title: data.title,
      description: data.description,
      coverImage: data.coverImage,
      status: data.status as VideoScriptStatus,
      videoType: data.videoType as VideoType,
      targetDuration: data.targetDuration,
      aspectRatio: data.aspectRatio,
      resolution: data.resolution,
      totalDuration: data.totalDuration,
      shotCount: data.shotCount,
      createdAt: data.createdAt,
      updatedAt: data.updatedAt,
      completedAt: data.completedAt,
    };
  }

  private mapToVideoShot(data: any): VideoShot {
    return {
      id: data.id,
      scriptId: data.scriptId,
      shotNumber: data.shotNumber,
      title: data.title,
      description: data.description,
      shotType: data.shotType as ShotType,
      cameraAngle: data.cameraAngle as CameraAngle,
      cameraMovement: data.cameraMovement as CameraMovement,
      duration: data.duration,
      startTime: data.startTime,
      endTime: data.endTime,
      audioType: data.audioType as AudioType,
      audioContent: data.audioContent,
      musicNote: data.musicNote,
      referenceImages: data.referenceImages || [],
      props: data.props || [],
      characters: data.characters || [],
      location: data.location,
      notes: data.notes,
      status: data.status as ShotStatus,
      createdAt: data.createdAt,
      updatedAt: data.updatedAt,
    };
  }

  private mapToVideoTimeline(data: any) {
    return {
      id: data.id,
      scriptId: data.scriptId,
      zoomLevel: data.zoomLevel,
      pixelPerSecond: data.pixelPerSecond,
      visibleStart: data.visibleStart,
      visibleEnd: data.visibleEnd,
      tracks: JSON.parse(data.tracks),
      markers: data.markers ? JSON.parse(data.markers) : [],
      updatedAt: data.updatedAt,
    };
  }

  private mapToVoiceoverScript(data: any) {
    return {
      id: data.id,
      scriptId: data.scriptId,
      content: data.content,
      wordCount: data.wordCount,
      estimatedDuration: data.estimatedDuration,
      wordsPerMinute: data.wordsPerMinute,
      segments: JSON.parse(data.segments),
      teleprompterFormat: data.teleprompterFormat,
      createdAt: data.createdAt,
      updatedAt: data.updatedAt,
    };
  }
}

export const scriptService = new ScriptService();
