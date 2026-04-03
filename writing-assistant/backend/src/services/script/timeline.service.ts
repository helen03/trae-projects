/**
 * 时间轴服务
 * 管理视频时间轴的配置和状态
 */

import { prisma } from '../../models/prisma';
import {
  VideoTimeline,
  TimelineTrack,
  TimelineItem,
  TimelineMarker,
  UpdateTimelineInput,
  VideoShot,
} from './types';

export class TimelineService {
  /**
   * 获取时间轴配置
   */
  async getTimeline(scriptId: string, userId: string): Promise<VideoTimeline | null> {
    const script = await prisma.videoScript.findFirst({
      where: { id: scriptId, userId },
      include: { timelines: true },
    });

    if (!script || script.timelines.length === 0) {
      return null;
    }

    return this.mapToVideoTimeline(script.timelines[0]);
  }

  /**
   * 更新时间轴配置
   */
  async updateTimeline(
    scriptId: string,
    userId: string,
    input: UpdateTimelineInput
  ): Promise<VideoTimeline> {
    const script = await prisma.videoScript.findFirst({
      where: { id: scriptId, userId },
      include: { timelines: true },
    });

    if (!script) {
      throw new Error('Script not found or unauthorized');
    }

    const timeline = script.timelines[0];

    if (timeline) {
      const updated = await prisma.videoTimeline.update({
        where: { id: timeline.id },
        data: {
          zoomLevel: input.zoomLevel,
          pixelPerSecond: input.pixelPerSecond,
          visibleStart: input.visibleStart,
          visibleEnd: input.visibleEnd,
          tracks: input.tracks ? JSON.stringify(input.tracks) : undefined,
          markers: input.markers ? JSON.stringify(input.markers) : undefined,
        },
      });
      return this.mapToVideoTimeline(updated);
    } else {
      // 创建新的时间轴配置
      const created = await prisma.videoTimeline.create({
        data: {
          scriptId,
          zoomLevel: input.zoomLevel || 1.0,
          pixelPerSecond: input.pixelPerSecond || 10.0,
          visibleStart: input.visibleStart || 0,
          visibleEnd: input.visibleEnd || 300,
          tracks: JSON.stringify(input.tracks || []),
          markers: JSON.stringify(input.markers || []),
        },
      });
      return this.mapToVideoTimeline(created);
    }
  }

  /**
   * 添加时间轴项目
   */
  async addTimelineItem(
    scriptId: string,
    userId: string,
    trackId: string,
    item: Omit<TimelineItem, 'id'>
  ): Promise<VideoTimeline> {
    const timeline = await this.getTimeline(scriptId, userId);
    if (!timeline) {
      throw new Error('Timeline not found');
    }

    const newItem: TimelineItem = {
      ...item,
      id: `item-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    };

    const updatedTracks = timeline.tracks.map(track => {
      if (track.id === trackId) {
        return {
          ...track,
          items: [...track.items, newItem],
        };
      }
      return track;
    });

    return this.updateTimeline(scriptId, userId, { tracks: updatedTracks });
  }

  /**
   * 更新时间轴项目
   */
  async updateTimelineItem(
    scriptId: string,
    userId: string,
    trackId: string,
    itemId: string,
    updates: Partial<TimelineItem>
  ): Promise<VideoTimeline> {
    const timeline = await this.getTimeline(scriptId, userId);
    if (!timeline) {
      throw new Error('Timeline not found');
    }

    const updatedTracks = timeline.tracks.map(track => {
      if (track.id === trackId) {
        return {
          ...track,
          items: track.items.map(item =>
            item.id === itemId ? { ...item, ...updates } : item
          ),
        };
      }
      return track;
    });

    return this.updateTimeline(scriptId, userId, { tracks: updatedTracks });
  }

  /**
   * 删除时间轴项目
   */
  async removeTimelineItem(
    scriptId: string,
    userId: string,
    trackId: string,
    itemId: string
  ): Promise<VideoTimeline> {
    const timeline = await this.getTimeline(scriptId, userId);
    if (!timeline) {
      throw new Error('Timeline not found');
    }

    const updatedTracks = timeline.tracks.map(track => {
      if (track.id === trackId) {
        return {
          ...track,
          items: track.items.filter(item => item.id !== itemId),
        };
      }
      return track;
    });

    return this.updateTimeline(scriptId, userId, { tracks: updatedTracks });
  }

  /**
   * 移动时间轴项目
   */
  async moveTimelineItem(
    scriptId: string,
    userId: string,
    itemId: string,
    sourceTrackId: string,
    targetTrackId: string,
    newStartTime: number
  ): Promise<VideoTimeline> {
    const timeline = await this.getTimeline(scriptId, userId);
    if (!timeline) {
      throw new Error('Timeline not found');
    }

    // 找到要移动的项目
    let itemToMove: TimelineItem | undefined;
    const updatedTracks = timeline.tracks.map(track => {
      if (track.id === sourceTrackId) {
        itemToMove = track.items.find(item => item.id === itemId);
        return {
          ...track,
          items: track.items.filter(item => item.id !== itemId),
        };
      }
      return track;
    });

    if (!itemToMove) {
      throw new Error('Item not found');
    }

    // 更新开始时间并添加到目标轨道
    const movedItem = { ...itemToMove, startTime: newStartTime, trackId: targetTrackId };

    const finalTracks = updatedTracks.map(track => {
      if (track.id === targetTrackId) {
        return {
          ...track,
          items: [...track.items, movedItem].sort((a, b) => a.startTime - b.startTime),
        };
      }
      return track;
    });

    return this.updateTimeline(scriptId, userId, { tracks: finalTracks });
  }

  /**
   * 添加标记点
   */
  async addMarker(
    scriptId: string,
    userId: string,
    marker: Omit<TimelineMarker, 'id'>
  ): Promise<VideoTimeline> {
    const timeline = await this.getTimeline(scriptId, userId);
    if (!timeline) {
      throw new Error('Timeline not found');
    }

    const newMarker: TimelineMarker = {
      ...marker,
      id: `marker-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    };

    const updatedMarkers = [...(timeline.markers || []), newMarker].sort(
      (a, b) => a.time - b.time
    );

    return this.updateTimeline(scriptId, userId, { markers: updatedMarkers });
  }

  /**
   * 更新标记点
   */
  async updateMarker(
    scriptId: string,
    userId: string,
    markerId: string,
    updates: Partial<TimelineMarker>
  ): Promise<VideoTimeline> {
    const timeline = await this.getTimeline(scriptId, userId);
    if (!timeline) {
      throw new Error('Timeline not found');
    }

    const updatedMarkers = (timeline.markers || [])
      .map(marker => (marker.id === markerId ? { ...marker, ...updates } : marker))
      .sort((a, b) => a.time - b.time);

    return this.updateTimeline(scriptId, userId, { markers: updatedMarkers });
  }

  /**
   * 删除标记点
   */
  async removeMarker(scriptId: string, userId: string, markerId: string): Promise<VideoTimeline> {
    const timeline = await this.getTimeline(scriptId, userId);
    if (!timeline) {
      throw new Error('Timeline not found');
    }

    const updatedMarkers = (timeline.markers || []).filter(marker => marker.id !== markerId);

    return this.updateTimeline(scriptId, userId, { markers: updatedMarkers });
  }

  /**
   * 添加轨道
   */
  async addTrack(
    scriptId: string,
    userId: string,
    track: Omit<TimelineTrack, 'id' | 'items'>
  ): Promise<VideoTimeline> {
    const timeline = await this.getTimeline(scriptId, userId);
    if (!timeline) {
      throw new Error('Timeline not found');
    }

    const newTrack: TimelineTrack = {
      ...track,
      id: `track-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      items: [],
    };

    const updatedTracks = [...timeline.tracks, newTrack];

    return this.updateTimeline(scriptId, userId, { tracks: updatedTracks });
  }

  /**
   * 更新轨道
   */
  async updateTrack(
    scriptId: string,
    userId: string,
    trackId: string,
    updates: Partial<TimelineTrack>
  ): Promise<VideoTimeline> {
    const timeline = await this.getTimeline(scriptId, userId);
    if (!timeline) {
      throw new Error('Timeline not found');
    }

    const updatedTracks = timeline.tracks.map(track =>
      track.id === trackId ? { ...track, ...updates } : track
    );

    return this.updateTimeline(scriptId, userId, { tracks: updatedTracks });
  }

  /**
   * 删除轨道
   */
  async removeTrack(scriptId: string, userId: string, trackId: string): Promise<VideoTimeline> {
    const timeline = await this.getTimeline(scriptId, userId);
    if (!timeline) {
      throw new Error('Timeline not found');
    }

    const updatedTracks = timeline.tracks.filter(track => track.id !== trackId);

    return this.updateTimeline(scriptId, userId, { tracks: updatedTracks });
  }

  /**
   * 同步分镜到时间轴
   * 将分镜数据同步到时间轴轨道
   */
  async syncShotsToTimeline(scriptId: string, userId: string): Promise<VideoTimeline> {
    const script = await prisma.videoScript.findFirst({
      where: { id: scriptId, userId },
      include: {
        shots: { orderBy: { shotNumber: 'asc' } },
        timelines: true,
      },
    });

    if (!script) {
      throw new Error('Script not found or unauthorized');
    }

    const timeline = script.timelines[0];
    if (!timeline) {
      throw new Error('Timeline not found');
    }

    // 找到视频轨道
    const tracks = JSON.parse(timeline.tracks) as TimelineTrack[];
    const videoTrackIndex = tracks.findIndex(t => t.type === 'video');

    if (videoTrackIndex === -1) {
      throw new Error('Video track not found');
    }

    // 清除现有的分镜项目
    const videoTrack = tracks[videoTrackIndex];
    videoTrack.items = videoTrack.items.filter(item => item.type !== 'shot');

    // 添加分镜项目
    script.shots.forEach(shot => {
      const item: TimelineItem = {
        id: `shot-item-${shot.id}`,
        shotId: shot.id,
        type: 'shot',
        startTime: shot.startTime,
        duration: shot.duration,
        trackId: videoTrack.id,
        data: {
          shotNumber: shot.shotNumber,
          title: shot.title,
          shotType: shot.shotType,
        },
      };
      videoTrack.items.push(item);
    });

    // 按开始时间排序
    videoTrack.items.sort((a, b) => a.startTime - b.startTime);

    const updated = await prisma.videoTimeline.update({
      where: { id: timeline.id },
      data: {
        tracks: JSON.stringify(tracks),
      },
    });

    return this.mapToVideoTimeline(updated);
  }

  /**
   * 设置缩放级别
   */
  async setZoom(
    scriptId: string,
    userId: string,
    zoomLevel: number,
    centerTime?: number
  ): Promise<VideoTimeline> {
    const timeline = await this.getTimeline(scriptId, userId);
    if (!timeline) {
      throw new Error('Timeline not found');
    }

    // 限制缩放级别
    const clampedZoom = Math.max(0.1, Math.min(10, zoomLevel));

    // 计算新的像素/秒比例
    const basePixelPerSecond = 10;
    const newPixelPerSecond = basePixelPerSecond * clampedZoom;

    // 如果指定了中心时间，调整可见区域
    let visibleStart = timeline.visibleStart;
    let visibleEnd = timeline.visibleEnd;

    if (centerTime !== undefined) {
      const visibleDuration = (timeline.visibleEnd - timeline.visibleStart) / clampedZoom;
      visibleStart = Math.max(0, centerTime - visibleDuration / 2);
      visibleEnd = visibleStart + visibleDuration;
    }

    return this.updateTimeline(scriptId, userId, {
      zoomLevel: clampedZoom,
      pixelPerSecond: newPixelPerSecond,
      visibleStart,
      visibleEnd,
    });
  }

  /**
   * 滚动时间轴到指定时间
   */
  async scrollTo(
    scriptId: string,
    userId: string,
    time: number,
    align: 'start' | 'center' | 'end' = 'center'
  ): Promise<VideoTimeline> {
    const timeline = await this.getTimeline(scriptId, userId);
    if (!timeline) {
      throw new Error('Timeline not found');
    }

    const visibleDuration = timeline.visibleEnd - timeline.visibleStart;
    let visibleStart: number;

    switch (align) {
      case 'start':
        visibleStart = time;
        break;
      case 'center':
        visibleStart = Math.max(0, time - visibleDuration / 2);
        break;
      case 'end':
        visibleStart = Math.max(0, time - visibleDuration);
        break;
    }

    return this.updateTimeline(scriptId, userId, {
      visibleStart,
      visibleEnd: visibleStart + visibleDuration,
    });
  }

  /**
   * 适应全部内容
   */
  async fitToContent(scriptId: string, userId: string): Promise<VideoTimeline> {
    const script = await prisma.videoScript.findFirst({
      where: { id: scriptId, userId },
      include: { shots: true },
    });

    if (!script) {
      throw new Error('Script not found or unauthorized');
    }

    const totalDuration = script.totalDuration || 300;

    // 计算合适的缩放级别以适应内容
    const minDuration = 60; // 最小显示60秒
    const displayDuration = Math.max(totalDuration * 1.1, minDuration);

    return this.updateTimeline(scriptId, userId, {
      zoomLevel: 1,
      pixelPerSecond: 800 / displayDuration, // 假设时间轴宽度为800px
      visibleStart: 0,
      visibleEnd: displayDuration,
    });
  }

  /**
   * 获取时间轴上的分镜位置信息
   */
  async getShotPositions(
    scriptId: string,
    userId: string
  ): Promise<Array<{ shot: VideoShot; x: number; width: number }>> {
    const script = await prisma.videoScript.findFirst({
      where: { id: scriptId, userId },
      include: {
        shots: { orderBy: { shotNumber: 'asc' } },
        timelines: true,
      },
    });

    if (!script || script.timelines.length === 0) {
      return [];
    }

    const timeline = this.mapToVideoTimeline(script.timelines[0]);
    const pixelPerSecond = timeline.pixelPerSecond;

    return script.shots.map(shot => ({
      shot: {
        id: shot.id,
        scriptId: shot.scriptId,
        shotNumber: shot.shotNumber,
        title: shot.title,
        description: shot.description,
        shotType: shot.shotType as any,
        cameraAngle: shot.cameraAngle as any,
        cameraMovement: shot.cameraMovement as any,
        duration: shot.duration,
        startTime: shot.startTime,
        endTime: shot.endTime,
        audioType: shot.audioType as any,
        audioContent: shot.audioContent,
        musicNote: shot.musicNote,
        referenceImages: shot.referenceImages,
        props: shot.props,
        characters: shot.characters,
        location: shot.location,
        notes: shot.notes,
        status: shot.status as any,
        createdAt: shot.createdAt,
        updatedAt: shot.updatedAt,
      },
      x: shot.startTime * pixelPerSecond,
      width: shot.duration * pixelPerSecond,
    }));
  }

  /**
   * 将时间转换为像素位置
   */
  timeToPixel(time: number, pixelPerSecond: number): number {
    return time * pixelPerSecond;
  }

  /**
   * 将像素位置转换为时间
   */
  pixelToTime(pixel: number, pixelPerSecond: number): number {
    return pixel / pixelPerSecond;
  }

  /**
   * 格式化时间为显示字符串
   */
  formatTime(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 100);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(ms).padStart(2, '0')}`;
  }

  /**
   * 格式化时间为 SMPTE 格式 (HH:MM:SS:FF)
   */
  formatSMPTE(seconds: number, fps: number = 30): string {
    const hours = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    const frames = Math.floor((seconds % 1) * fps);
    return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}:${String(frames).padStart(2, '0')}`;
  }

  // ==================== 数据映射方法 ====================

  private mapToVideoTimeline(data: any): VideoTimeline {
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
}

export const timelineService = new TimelineService();
