/**
 * 影视剧本场景工具 - 类型定义
 * Screenplay Scene Tool - Type Definitions
 */

// ==================== 剧本格式类型 ====================

export enum ElementType {
  SCENE_HEADING = 'SCENE_HEADING',     // 场景标题
  ACTION = 'ACTION',                   // 动作描述
  CHARACTER = 'CHARACTER',             // 角色名
  DIALOGUE = 'DIALOGUE',               // 对白
  PARENTHETICAL = 'PARENTHETICAL',     // 括号说明
  TRANSITION = 'TRANSITION',           // 转场
  SHOT = 'SHOT',                       // 镜头说明
  TEXT = 'TEXT',                       // 普通文本
}

export enum SceneTime {
  DAY = 'DAY',
  NIGHT = 'NIGHT',
  DAWN = 'DAWN',
  DUSK = 'DUSK',
  LATER = 'LATER',
  CONTINUOUS = 'CONTINUOUS',
  MOMENTS_LATER = 'MOMENTS_LATER',
  THE_NEXT_DAY = 'THE_NEXT_DAY',
}

export enum SceneLocation {
  INT = 'INT',         // 内景
  EXT = 'EXT',         // 外景
  INT_EXT = 'INT./EXT.', // 内外景
  EXT_INT = 'EXT./INT.', // 外内景
}

export enum ShootingStatus {
  NOT_STARTED = 'NOT_STARTED',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  CUT = 'CUT',
  RESHOOT = 'RESHOOT',
}

export enum TransitionType {
  CUT_TO = 'CUT TO:',
  FADE_IN = 'FADE IN:',
  FADE_OUT = 'FADE OUT:',
  DISSOLVE_TO = 'DISSOLVE TO:',
  SMASH_CUT_TO = 'SMASH CUT TO:',
  MATCH_CUT_TO = 'MATCH CUT TO:',
  JUMP_CUT_TO = 'JUMP CUT TO:',
  WIPE_TO = 'WIPE TO:',
}

// ==================== 数据模型接口 ====================

export interface ScreenplayElement {
  id: string;
  type: ElementType;
  content: string;
  position: number;
  sceneId?: string;
  characterId?: string;
  metadata?: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

export interface Scene {
  id: string;
  screenplayId: string;
  sceneNumber: number;
  location: SceneLocation;
  setting: string;
  time: SceneTime;
  title?: string;
  description?: string;
  elements: ScreenplayElement[];
  shootingStatus: ShootingStatus;
  estimatedDuration?: number; // 预估时长（秒）
  actualDuration?: number;    // 实际拍摄时长（秒）
  shootDate?: Date;
  notes?: string;
  tags: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface Character {
  id: string;
  screenplayId: string;
  name: string;
  aliases?: string[];
  description?: string;
  age?: number;
  gender?: string;
  voiceType?: string;
  voiceSettings?: VoiceSettings;
  color?: string;
  isMain: boolean;
  appearanceCount: number;
  totalDialogueWords: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface VoiceSettings {
  pitch?: number;
  rate?: number;
  volume?: number;
  voiceURI?: string;
  lang?: string;
}

export interface Screenplay {
  id: string;
  title: string;
  subtitle?: string;
  author: string;
  genre?: string;
  logline?: string;
  synopsis?: string;
  format: ScreenplayFormat;
  language: string;
  scenes: Scene[];
  characters: Character[];
  totalPages?: number;
  targetPages?: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface ScreenplayFormat {
  standard: 'US' | 'UK' | 'CHINA' | 'CUSTOM';
  fontFamily: string;
  fontSize: number;
  lineSpacing: number;
  pageWidth: number;
  pageHeight: number;
  margins: {
    top: number;
    bottom: number;
    left: number;
    right: number;
  };
}

// ==================== 剧本格式校正相关类型 ====================

export interface FormatCorrection {
  element: ScreenplayElement;
  suggestedType: ElementType;
  confidence: number;
  reason: string;
  autoCorrectable: boolean;
}

export interface FormatValidationResult {
  isValid: boolean;
  errors: FormatError[];
  warnings: FormatWarning[];
  corrections: FormatCorrection[];
}

export interface FormatError {
  elementId: string;
  type: 'SCENE_HEADING' | 'CHARACTER' | 'DIALOGUE' | 'ACTION' | 'TRANSITION';
  message: string;
  lineNumber: number;
  suggestion?: string;
}

export interface FormatWarning {
  elementId: string;
  type: string;
  message: string;
  lineNumber: number;
}

// ==================== 场景管理相关类型 ====================

export interface SceneFilter {
  shootingStatus?: ShootingStatus[];
  locations?: SceneLocation[];
  times?: SceneTime[];
  characters?: string[];
  tags?: string[];
  dateRange?: {
    start: Date;
    end: Date;
  };
  searchQuery?: string;
}

export interface SceneSortOptions {
  field: 'sceneNumber' | 'shootDate' | 'estimatedDuration' | 'updatedAt';
  order: 'asc' | 'desc';
}

export interface SceneStatistics {
  totalScenes: number;
  totalDuration: number;
  averageDuration: number;
  statusCounts: Record<ShootingStatus, number>;
  locationCounts: Record<SceneLocation, number>;
  timeCounts: Record<SceneTime, number>;
}

export interface SceneCard {
  id: string;
  sceneNumber: number;
  title: string;
  setting: string;
  time: SceneTime;
  location: SceneLocation;
  shootingStatus: ShootingStatus;
  elementCount: number;
  dialogueCount: number;
  estimatedDuration: number;
  characters: string[];
  tags: string[];
  shootDate?: Date;
  thumbnail?: string;
}

// ==================== 对白优化相关类型 ====================

export interface DialogueAnalysis {
  dialogueId: string;
  characterId: string;
  characterName: string;
  content: string;
  wordCount: number;
  characterCount: number;
  estimatedDuration: number; // 预估朗读时长（秒）
  readabilityScore: number;  // 可读性评分 0-100
  issues: DialogueIssue[];
  suggestions: DialogueSuggestion[];
}

export interface DialogueIssue {
  type: 'TOO_LONG' | 'TOO_SHORT' | 'TOO_FORMAL' | 'REPETITIVE' | 'UNCLEAR' | 'POOR_FLOW';
  severity: 'error' | 'warning' | 'info';
  message: string;
  position: {
    start: number;
    end: number;
  };
}

export interface DialogueSuggestion {
  type: 'SIMPLIFY' | 'SHORTEN' | 'ADD_EMOTION' | 'IMPROVE_FLOW' | 'MORE_NATURAL';
  original: string;
  suggestion: string;
  explanation: string;
  confidence: number;
}

export interface CharacterDialogueStats {
  characterId: string;
  characterName: string;
  totalDialogues: number;
  totalWords: number;
  averageWordsPerDialogue: number;
  longestDialogue: number;
  shortestDialogue: number;
  averageDuration: number;
  vocabulary: string[];
  commonPhrases: string[];
}

// ==================== TTS 相关类型 ====================

export interface TTSOptions {
  voice?: string;
  rate?: number;
  pitch?: number;
  volume?: number;
  lang?: string;
}

export interface TTSResult {
  audioUrl?: string;
  duration?: number;
  error?: string;
}

export interface TTSServiceConfig {
  provider: 'webSpeech' | 'azure' | 'google' | 'elevenlabs';
  apiKey?: string;
  region?: string;
  defaultVoice?: string;
  defaultOptions?: TTSOptions;
}

// ==================== API 请求/响应类型 ====================

export interface CreateScreenplayRequest {
  title: string;
  subtitle?: string;
  author: string;
  genre?: string;
  logline?: string;
  synopsis?: string;
  format?: ScreenplayFormat;
  language?: string;
}

export interface UpdateScreenplayRequest {
  title?: string;
  subtitle?: string;
  author?: string;
  genre?: string;
  logline?: string;
  synopsis?: string;
  format?: ScreenplayFormat;
}

export interface CreateSceneRequest {
  location: SceneLocation;
  setting: string;
  time: SceneTime;
  title?: string;
  description?: string;
  estimatedDuration?: number;
  tags?: string[];
}

export interface UpdateSceneRequest {
  location?: SceneLocation;
  setting?: string;
  time?: SceneTime;
  title?: string;
  description?: string;
  shootingStatus?: ShootingStatus;
  estimatedDuration?: number;
  actualDuration?: number;
  shootDate?: Date;
  notes?: string;
  tags?: string[];
}

export interface CreateElementRequest {
  type: ElementType;
  content: string;
  position?: number;
  characterId?: string;
  metadata?: Record<string, any>;
}

export interface UpdateElementRequest {
  type?: ElementType;
  content?: string;
  position?: number;
  characterId?: string;
  metadata?: Record<string, any>;
}

export interface CreateCharacterRequest {
  name: string;
  aliases?: string[];
  description?: string;
  age?: number;
  gender?: string;
  voiceType?: string;
  color?: string;
  isMain?: boolean;
}

export interface UpdateCharacterRequest {
  name?: string;
  aliases?: string[];
  description?: string;
  age?: number;
  gender?: string;
  voiceType?: string;
  voiceSettings?: VoiceSettings;
  color?: string;
  isMain?: boolean;
}

export interface FormatScreenplayRequest {
  content: string;
  format?: ScreenplayFormat;
  autoCorrect?: boolean;
}

export interface AnalyzeDialogueRequest {
  dialogueId: string;
  checkLength?: boolean;
  checkReadability?: boolean;
  suggestImprovements?: boolean;
}

export interface SpeakDialogueRequest {
  dialogueIds: string[];
  characterVoiceMap?: Record<string, TTSOptions>;
  globalOptions?: TTSOptions;
}

// ==================== 常量定义 ====================

export const DEFAULT_SCREENPLAY_FORMAT: ScreenplayFormat = {
  standard: 'US',
  fontFamily: 'Courier New',
  fontSize: 12,
  lineSpacing: 1.5,
  pageWidth: 210,  // A4 width in mm
  pageHeight: 297, // A4 height in mm
  margins: {
    top: 25.4,
    bottom: 25.4,
    left: 38.1,
    right: 25.4,
  },
};

export const SCENE_HEADING_PATTERN = /^(INT|EXT|INT\.\/EXT\.|EXT\.\/INT\.)[.\s]+(.+?)(?:\s*-\s*(DAY|NIGHT|DAWN|DUSK|LATER|CONTINUOUS|MOMENTS LATER|THE NEXT DAY))?$/i;

export const TRANSITION_PATTERN = /^(FADE (?:IN|OUT)|CUT TO|DISSOLVE TO|SMASH CUT TO|MATCH CUT TO|JUMP CUT TO|WIPE TO)[:.]?$/i;

export const CHARACTER_PATTERN = /^[A-Z][A-Z0-9\s]*(?:\s*\([^)]+\))?$/;

export const PARENTHETICAL_PATTERN = /^\([^)]+\)$/;

export const DIALOGUE_MAX_LENGTH = 300; // 最大字数建议
export const DIALOGUE_OPTIMAL_LENGTH = 150; // 最佳字数

export const ELEMENT_TYPE_LABELS: Record<ElementType, string> = {
  [ElementType.SCENE_HEADING]: '场景标题',
  [ElementType.ACTION]: '动作描述',
  [ElementType.CHARACTER]: '角色名',
  [ElementType.DIALOGUE]: '对白',
  [ElementType.PARENTHETICAL]: '括号说明',
  [ElementType.TRANSITION]: '转场',
  [ElementType.SHOT]: '镜头说明',
  [ElementType.TEXT]: '文本',
};

export const SHOOTING_STATUS_LABELS: Record<ShootingStatus, string> = {
  [ShootingStatus.NOT_STARTED]: '未开始',
  [ShootingStatus.IN_PROGRESS]: '拍摄中',
  [ShootingStatus.COMPLETED]: '已完成',
  [ShootingStatus.CUT]: '已删减',
  [ShootingStatus.RESHOOT]: '需重拍',
};

export const SCENE_LOCATION_LABELS: Record<SceneLocation, string> = {
  [SceneLocation.INT]: '内景',
  [SceneLocation.EXT]: '外景',
  [SceneLocation.INT_EXT]: '内外景',
  [SceneLocation.EXT_INT]: '外内景',
};

export const SCENE_TIME_LABELS: Record<SceneTime, string> = {
  [SceneTime.DAY]: '日',
  [SceneTime.NIGHT]: '夜',
  [SceneTime.DAWN]: '黎明',
  [SceneTime.DUSK]: '黄昏',
  [SceneTime.LATER]: '稍后',
  [SceneTime.CONTINUOUS]: '连续',
  [SceneTime.MOMENTS_LATER]: '片刻后',
  [SceneTime.THE_NEXT_DAY]: '次日',
};
