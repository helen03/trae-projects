/**
 * 视频脚本服务类型定义
 */

// ==================== 基础类型 ====================

export type VideoScriptStatus = 'DRAFT' | 'PLANNING' | 'SHOOTING' | 'EDITING' | 'COMPLETED' | 'ARCHIVED';

export type VideoType = 'VLOG' | 'TUTORIAL' | 'REVIEW' | 'INTERVIEW' | 'SHORT_FILM' | 'COMMERCIAL' | 'DOCUMENTARY' | 'LIVE' | 'OTHER';

export type ShotType = 'EXTREME_CLOSE_UP' | 'CLOSE_UP' | 'MEDIUM_CLOSE_UP' | 'MEDIUM' | 'MEDIUM_LONG' | 'LONG' | 'EXTREME_LONG' | 'OVER_SHOULDER' | 'POINT_OF_VIEW' | 'AERIAL' | 'INSERT';

export type CameraAngle = 'EYE_LEVEL' | 'LOW_ANGLE' | 'HIGH_ANGLE' | 'DUTCH_ANGLE' | 'OVERHEAD' | 'BIRDS_EYE' | 'WORMS_EYE';

export type CameraMovement = 'STATIC' | 'PAN' | 'TILT' | 'DOLLY' | 'TRUCK' | 'CRANE' | 'HANDHELD' | 'STEADICAM' | 'GIMBAL' | 'DRONE';

export type AudioType = 'VOICEOVER' | 'DIALOGUE' | 'MUSIC' | 'SOUND_EFFECT' | 'SILENCE' | 'AMBIENT';

export type ShotStatus = 'PENDING' | 'PLANNED' | 'SHOOTING' | 'COMPLETED' | 'RETAKE' | 'CUT';

// ==================== 视频脚本 ====================

export interface VideoScript {
  id: string;
  userId: string;
  title: string;
  description?: string;
  coverImage?: string;
  status: VideoScriptStatus;
  videoType: VideoType;
  targetDuration?: number;
  aspectRatio: string;
  resolution?: string;
  totalDuration: number;
  shotCount: number;
  createdAt: Date;
  updatedAt: Date;
  completedAt?: Date;
  shots?: VideoShot[];
  timeline?: VideoTimeline;
  voiceoverScript?: VoiceoverScript;
}

export interface CreateVideoScriptInput {
  title: string;
  description?: string;
  coverImage?: string;
  videoType: VideoType;
  targetDuration?: number;
  aspectRatio?: string;
  resolution?: string;
}

export interface UpdateVideoScriptInput {
  title?: string;
  description?: string;
  coverImage?: string;
  status?: VideoScriptStatus;
  videoType?: VideoType;
  targetDuration?: number;
  aspectRatio?: string;
  resolution?: string;
}

// ==================== 视频分镜 ====================

export interface VideoShot {
  id: string;
  scriptId: string;
  shotNumber: number;
  title?: string;
  description: string;
  shotType: ShotType;
  cameraAngle?: CameraAngle;
  cameraMovement?: CameraMovement;
  duration: number;
  startTime: number;
  endTime: number;
  audioType: AudioType;
  audioContent?: string;
  musicNote?: string;
  referenceImages: string[];
  props: string[];
  characters: string[];
  location?: string;
  notes?: string;
  status: ShotStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateVideoShotInput {
  title?: string;
  description: string;
  shotType?: ShotType;
  cameraAngle?: CameraAngle;
  cameraMovement?: CameraMovement;
  duration?: number;
  audioType?: AudioType;
  audioContent?: string;
  musicNote?: string;
  referenceImages?: string[];
  props?: string[];
  characters?: string[];
  location?: string;
  notes?: string;
}

export interface UpdateVideoShotInput {
  title?: string;
  description?: string;
  shotType?: ShotType;
  cameraAngle?: CameraAngle;
  cameraMovement?: CameraMovement;
  duration?: number;
  audioType?: AudioType;
  audioContent?: string;
  musicNote?: string;
  referenceImages?: string[];
  props?: string[];
  characters?: string[];
  location?: string;
  notes?: string;
  status?: ShotStatus;
}

export interface ReorderShotsInput {
  shotIds: string[];
}

// ==================== 时间轴 ====================

export interface TimelineTrack {
  id: string;
  name: string;
  type: 'video' | 'audio' | 'effect' | 'subtitle';
  visible: boolean;
  locked: boolean;
  items: TimelineItem[];
}

export interface TimelineItem {
  id: string;
  shotId?: string;
  type: 'shot' | 'audio' | 'transition' | 'effect';
  startTime: number;
  duration: number;
  trackId: string;
  data?: Record<string, any>;
}

export interface TimelineMarker {
  id: string;
  time: number;
  label?: string;
  color?: string;
  type: 'chapter' | 'note' | 'keyframe';
}

export interface VideoTimeline {
  id: string;
  scriptId: string;
  zoomLevel: number;
  pixelPerSecond: number;
  visibleStart: number;
  visibleEnd: number;
  tracks: TimelineTrack[];
  markers?: TimelineMarker[];
  updatedAt: Date;
}

export interface UpdateTimelineInput {
  zoomLevel?: number;
  pixelPerSecond?: number;
  visibleStart?: number;
  visibleEnd?: number;
  tracks?: TimelineTrack[];
  markers?: TimelineMarker[];
}

// ==================== 口播稿 ====================

export interface VoiceoverSegment {
  id: string;
  shotId: string;
  shotNumber: number;
  content: string;
  wordCount: number;
  estimatedDuration: number;
  pauseBefore: number; // 停顿时间（秒）
  pauseAfter: number;
  speed: 'slow' | 'normal' | 'fast';
}

export interface VoiceoverScript {
  id: string;
  scriptId: string;
  content: string;
  wordCount: number;
  estimatedDuration: number;
  wordsPerMinute: number;
  segments: VoiceoverSegment[];
  teleprompterFormat?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface GenerateVoiceoverInput {
  wordsPerMinute?: number;
  includePauseHints?: boolean;
  style?: 'formal' | 'casual' | 'energetic' | 'calm';
}

export interface UpdateVoiceoverInput {
  content?: string;
  wordsPerMinute?: number;
  segments?: VoiceoverSegment[];
}

// ==================== 节奏分析 ====================

export interface RhythmAnalysis {
  totalDuration: number;
  shotCount: number;
  averageShotDuration: number;
  shortestShot: { shotNumber: number; duration: number };
  longestShot: { shotNumber: number; duration: number };
  pacingScore: number; // 0-100
  pacingDistribution: {
    fast: number; // < 2秒
    normal: number; // 2-5秒
    slow: number; // > 5秒
  };
  rhythmPattern: {
    timeRange: [number, number];
    intensity: 'high' | 'medium' | 'low';
    description: string;
  }[];
  suggestions: string[];
}

// ==================== 镜头类型标签 ====================

export const SHOT_TYPE_LABELS: Record<ShotType, { label: string; description: string; icon: string }> = {
  EXTREME_CLOSE_UP: { label: '大特写', description: '强调细节，如眼睛、手指等', icon: '🔍' },
  CLOSE_UP: { label: '特写', description: '突出人物表情或物体细节', icon: '👤' },
  MEDIUM_CLOSE_UP: { label: '中特写', description: '胸部以上，适合对话场景', icon: '🗣️' },
  MEDIUM: { label: '中景', description: '腰部以上，最常用的镜头', icon: '🧍' },
  MEDIUM_LONG: { label: '中全景', description: '膝盖以上，展示肢体语言', icon: '🚶' },
  LONG: { label: '全景', description: '完整人物或场景', icon: '🏞️' },
  EXTREME_LONG: { label: '大远景', description: '展示环境氛围', icon: '🌄' },
  OVER_SHOULDER: { label: '过肩镜头', description: '对话场景常用', icon: '👥' },
  POINT_OF_VIEW: { label: '主观视角', description: '角色视角', icon: '👁️' },
  AERIAL: { label: '航拍', description: '空中俯瞰视角', icon: '🚁' },
  INSERT: { label: '插入镜头', description: '补充细节镜头', icon: '📎' },
};

export const CAMERA_ANGLE_LABELS: Record<CameraAngle, { label: string; description: string }> = {
  EYE_LEVEL: { label: '平视', description: '最自然的视角' },
  LOW_ANGLE: { label: '仰视', description: '强调威严、力量感' },
  HIGH_ANGLE: { label: '俯视', description: '表现弱势、渺小感' },
  DUTCH_ANGLE: { label: '倾斜', description: '营造紧张、不安氛围' },
  OVERHEAD: { label: '顶视', description: '正上方俯瞰' },
  BIRDS_EYE: { label: '鸟瞰', description: '高空斜角拍摄' },
  WORMS_EYE: { label: '虫视', description: '极低角度仰拍' },
};

export const CAMERA_MOVEMENT_LABELS: Record<CameraMovement, { label: string; description: string }> = {
  STATIC: { label: '固定', description: '镜头位置不动' },
  PAN: { label: '摇镜头', description: '水平旋转' },
  TILT: { label: '俯仰', description: '垂直旋转' },
  DOLLY: { label: '推拉', description: '前后移动' },
  TRUCK: { label: '横移', description: '左右移动' },
  CRANE: { label: '升降', description: '上下移动' },
  HANDHELD: { label: '手持', description: '手持拍摄，有抖动感' },
  STEADICAM: { label: '斯坦尼康', description: '稳定器拍摄' },
  GIMBAL: { label: '云台', description: '电子稳定器' },
  DRONE: { label: '无人机', description: '无人机航拍' },
};

export const AUDIO_TYPE_LABELS: Record<AudioType, { label: string; description: string; color: string }> = {
  VOICEOVER: { label: '旁白', description: '解说配音', color: '#3b82f6' },
  DIALOGUE: { label: '对白', description: '人物对话', color: '#10b981' },
  MUSIC: { label: '音乐', description: '背景音乐', color: '#8b5cf6' },
  SOUND_EFFECT: { label: '音效', description: '特效声音', color: '#f59e0b' },
  SILENCE: { label: '静音', description: '无声段落', color: '#6b7280' },
  AMBIENT: { label: '环境音', description: '环境背景声', color: '#06b6d4' },
};

export const SHOT_STATUS_LABELS: Record<ShotStatus, { label: string; color: string }> = {
  PENDING: { label: '待拍摄', color: '#6b7280' },
  PLANNED: { label: '已规划', color: '#3b82f6' },
  SHOOTING: { label: '拍摄中', color: '#f59e0b' },
  COMPLETED: { label: '已完成', color: '#10b981' },
  RETAKE: { label: '需重拍', color: '#ef4444' },
  CUT: { label: '已删减', color: '#9ca3af' },
};

// ==================== 视频类型标签 ====================

export const VIDEO_TYPE_LABELS: Record<VideoType, { label: string; description: string; icon: string }> = {
  VLOG: { label: 'Vlog', description: '日常记录视频', icon: '📹' },
  TUTORIAL: { label: '教程', description: '教学指导视频', icon: '📚' },
  REVIEW: { label: '评测', description: '产品评测视频', icon: '⭐' },
  INTERVIEW: { label: '访谈', description: '采访对话视频', icon: '🎤' },
  SHORT_FILM: { label: '短片', description: '剧情短片', icon: '🎬' },
  COMMERCIAL: { label: '广告', description: '商业广告', icon: '📢' },
  DOCUMENTARY: { label: '纪录片', description: '纪实影片', icon: '🎞️' },
  LIVE: { label: '直播', description: '直播内容', icon: '🔴' },
  OTHER: { label: '其他', description: '其他类型', icon: '📝' },
};

// ==================== API 响应类型 ====================

export interface VideoScriptListItem {
  id: string;
  title: string;
  description?: string;
  coverImage?: string;
  status: VideoScriptStatus;
  videoType: VideoType;
  targetDuration?: number;
  totalDuration: number;
  shotCount: number;
  updatedAt: Date;
}

export interface VideoScriptDetail extends VideoScript {
  shots: VideoShot[];
  timeline?: VideoTimeline;
  voiceoverScript?: VoiceoverScript;
}

export interface ShotWithTimeline extends VideoShot {
  timelinePosition?: {
    x: number;
    width: number;
  };
}

// ==================== 口播稿生成选项 ====================

export interface VoiceoverGenerationOptions {
  style: 'formal' | 'casual' | 'energetic' | 'calm';
  includePauseHints: boolean;
  wordsPerMinute: number;
  addTransitionPhrases: boolean;
  formatForTeleprompter: boolean;
}

// ==================== 时长统计 ====================

export interface DurationStats {
  totalDuration: number;
  totalShots: number;
  completedShots: number;
  remainingShots: number;
  estimatedShootingTime: number; // 预估拍摄时间（分钟）
  estimatedEditingTime: number; // 预估剪辑时间（分钟）
  byShotType: Record<ShotType, { count: number; duration: number }>;
  byStatus: Record<ShotStatus, { count: number; duration: number }>;
}
