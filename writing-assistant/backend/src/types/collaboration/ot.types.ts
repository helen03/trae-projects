/**
 * 操作转换(OT)算法类型定义
 * Operational Transformation Types
 */

/**
 * 操作类型枚举
 */
export enum OperationType {
  RETAIN = 'retain',   // 保留字符
  INSERT = 'insert',   // 插入字符
  DELETE = 'delete',   // 删除字符
}

/**
 * 基础操作接口
 */
export interface BaseOperation {
  type: OperationType;
}

/**
 * 保留操作 - 保留指定数量的字符
 */
export interface RetainOperation extends BaseOperation {
  type: OperationType.RETAIN;
  count: number;
}

/**
 * 插入操作 - 在指定位置插入文本
 */
export interface InsertOperation extends BaseOperation {
  type: OperationType.INSERT;
  text: string;
  attributes?: Record<string, any>; // 文本属性（格式、样式等）
}

/**
 * 删除操作 - 删除指定数量的字符
 */
export interface DeleteOperation extends BaseOperation {
  type: OperationType.DELETE;
  count: number;
}

/**
 * 操作联合类型
 */
export type Operation = RetainOperation | InsertOperation | DeleteOperation;

/**
 * 操作组合 - 一系列操作的组合
 */
export interface OperationComposition {
  ops: Operation[];
  metadata?: {
    authorId: string;
    timestamp: number;
    clientId: string;
  };
}

/**
 * 文档版本信息
 */
export interface DocumentVersion {
  version: number;           // 版本号
  operations: Operation[];   // 操作序列
  authorId: string;          // 作者ID
  timestamp: number;         // 时间戳
  clientId: string;          // 客户端ID
}

/**
 * 文档状态
 */
export interface DocumentState {
  id: string;
  content: string;
  version: number;
  revisions: DocumentVersion[];
  createdAt: number;
  updatedAt: number;
}

/**
 * 转换结果
 */
export interface TransformResult {
  operationA: Operation[];  // 转换后的操作A
  operationB: Operation[];  // 转换后的操作B
}

/**
 * 光标位置
 */
export interface CursorPosition {
  index: number;      // 光标在文档中的位置
  length?: number;    // 选区长度（如果有选择）
}

/**
 * 协作者光标信息
 */
export interface CollaboratorCursor {
  userId: string;
  userName: string;
  userColor: string;
  position: CursorPosition;
  lastSeen: number;
}

/**
 * 批注/评论
 */
export interface Annotation {
  id: string;
  documentId: string;
  authorId: string;
  authorName: string;
  authorAvatar?: string;
  content: string;
  range: {
    from: number;
    to: number;
  };
  createdAt: number;
  updatedAt: number;
  resolved: boolean;
  replies: AnnotationReply[];
  mentions: string[]; // 被@的用户ID列表
}

/**
 * 批注回复
 */
export interface AnnotationReply {
  id: string;
  authorId: string;
  authorName: string;
  authorAvatar?: string;
  content: string;
  createdAt: number;
  mentions: string[];
}

/**
 * 协作会话
 */
export interface CollaborationSession {
  documentId: string;
  users: Map<string, CollaboratorInfo>;
  documentState: DocumentState;
  cursors: Map<string, CollaboratorCursor>;
  annotations: Map<string, Annotation>;
  createdAt: number;
  lastActivity: number;
}

/**
 * 协作者信息
 */
export interface CollaboratorInfo {
  userId: string;
  userName: string;
  userEmail: string;
  userAvatar?: string;
  userColor: string;
  role: 'owner' | 'editor' | 'viewer';
  joinedAt: number;
  lastActivity: number;
  socketId?: string;
}

/**
 * WebSocket事件类型
 */
export enum CollaborationEvent {
  // 连接事件
  JOIN_DOCUMENT = 'join_document',
  LEAVE_DOCUMENT = 'leave_document',
  USER_JOINED = 'user_joined',
  USER_LEFT = 'user_left',

  // 操作事件
  OPERATION = 'operation',
  OPERATION_ACK = 'operation_ack',
  OPERATION_ERROR = 'operation_error',

  // 光标事件
  CURSOR_UPDATE = 'cursor_update',
  CURSOR_REMOVE = 'cursor_remove',

  // 批注事件
  ANNOTATION_CREATE = 'annotation_create',
  ANNOTATION_UPDATE = 'annotation_update',
  ANNOTATION_DELETE = 'annotation_delete',
  ANNOTATION_REPLY = 'annotation_reply',
  ANNOTATION_RESOLVE = 'annotation_resolve',

  // 文档事件
  DOCUMENT_SYNC = 'document_sync',
  DOCUMENT_UPDATE = 'document_update',
  DOCUMENT_SAVE = 'document_save',

  // 用户列表事件
  USERS_LIST = 'users_list',
  USER_PRESENCE = 'user_presence',
}

/**
 * WebSocket消息格式
 */
export interface CollaborationMessage<T = any> {
  event: CollaborationEvent;
  data: T;
  timestamp: number;
  clientId: string;
}

/**
 * 操作消息
 */
export interface OperationMessage {
  documentId: string;
  operations: Operation[];
  baseVersion: number;
  clientId: string;
  userId: string;
}

/**
 * 光标更新消息
 */
export interface CursorMessage {
  documentId: string;
  userId: string;
  userName: string;
  userColor: string;
  position: CursorPosition;
}

/**
 * 用户列表更新消息
 */
export interface UsersListMessage {
  documentId: string;
  users: CollaboratorInfo[];
}

/**
 * 批注消息
 */
export interface AnnotationMessage {
  documentId: string;
  annotation: Annotation;
}

/**
 * 文档同步消息
 */
export interface DocumentSyncMessage {
  documentId: string;
  content: string;
  version: number;
  operations: Operation[];
}

/**
 * 冲突解决策略
 */
export enum ConflictResolutionStrategy {
  LAST_WRITE_WINS = 'last_write_wins',
  FIRST_WRITE_WINS = 'first_write_wins',
  MERGE = 'merge',
  MANUAL = 'manual',
}

/**
 * 协作配置
 */
export interface CollaborationConfig {
  maxUsersPerDocument: number;
  operationHistorySize: number;
  cursorUpdateThrottle: number;  // 毫秒
  autoSaveInterval: number;      // 毫秒
  conflictResolution: ConflictResolutionStrategy;
}
