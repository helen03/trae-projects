/**
 * 协作系统类型定义
 * 包含OT操作、协作者、会话、评论等核心类型
 */

// ==================== 基础操作类型 ====================

export enum OperationType {
  INSERT = 'insert',
  DELETE = 'delete',
  RETAIN = 'retain',
  REPLACE = 'replace',
  FORMAT = 'format'
}

export interface TextOperation {
  type: OperationType;
  position: number;
  content?: string;
  length?: number;
  attributes?: Record<string, any>;
}

export interface Operation {
  id: string;
  type: OperationType;
  position: number;
  content?: string;
  length?: number;
  attributes?: Record<string, any>;
  revision: number;
  clientId: string;
  timestamp: number;
  documentId: string;
}

// ==================== 协作者类型 ====================

export interface Collaborator {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  color: string;
  cursor?: CursorPosition;
  selection?: TextSelection;
  isActive: boolean;
  joinedAt: Date;
  lastActivityAt: Date;
  permissions: PermissionLevel;
}

export interface CursorPosition {
  line: number;
  column: number;
  offset: number;
}

export interface TextSelection {
  start: CursorPosition;
  end: CursorPosition;
  isBackward: boolean;
}

export enum PermissionLevel {
  OWNER = 'owner',
  EDITOR = 'editor',
  COMMENTER = 'commenter',
  VIEWER = 'viewer'
}

// ==================== 协作会话类型 ====================

export interface CollaborationSession {
  id: string;
  documentId: string;
  documentTitle: string;
  ownerId: string;
  collaborators: Map<string, Collaborator>;
  revision: number;
  operations: Operation[];
  content: string;
  createdAt: Date;
  updatedAt: Date;
  isActive: boolean;
  maxCollaborators: number;
}

export interface SessionState {
  documentId: string;
  revision: number;
  content: string;
  collaborators: Collaborator[];
  pendingOperations: Operation[];
}

// ==================== 评论批注类型 ====================

export enum CommentStatus {
  ACTIVE = 'active',
  RESOLVED = 'resolved',
  DELETED = 'deleted'
}

export interface Comment {
  id: string;
  documentId: string;
  authorId: string;
  authorName: string;
  authorAvatar?: string;
  content: string;
  position: CommentPosition;
  status: CommentStatus;
  parentId?: string; // 回复的评论ID
  replies: Comment[];
  createdAt: Date;
  updatedAt: Date;
  resolvedAt?: Date;
  resolvedBy?: string;
}

export interface CommentPosition {
  startOffset: number;
  endOffset: number;
  startLine: number;
  endLine: number;
  selectedText?: string;
}

export interface Annotation {
  id: string;
  documentId: string;
  type: 'highlight' | 'underline' | 'strikethrough';
  color: string;
  position: CommentPosition;
  createdBy: string;
  createdAt: Date;
  note?: string;
}

// ==================== WebSocket事件类型 ====================

export enum SocketEvent {
  // 连接事件
  CONNECT = 'connect',
  DISCONNECT = 'disconnect',
  JOIN_SESSION = 'join_session',
  LEAVE_SESSION = 'leave_session',
  SESSION_JOINED = 'session_joined',
  SESSION_LEFT = 'session_left',

  // 操作事件
  OPERATION = 'operation',
  OPERATION_ACK = 'operation_ack',
  OPERATION_ERROR = 'operation_error',
  OPERATIONS_BROADCAST = 'operations_broadcast',

  // 光标/选择事件
  CURSOR_MOVE = 'cursor_move',
  SELECTION_CHANGE = 'selection_change',
  CURSOR_BROADCAST = 'cursor_broadcast',

  // 评论事件
  COMMENT_ADD = 'comment_add',
  COMMENT_UPDATE = 'comment_update',
  COMMENT_DELETE = 'comment_delete',
  COMMENT_RESOLVE = 'comment_resolve',
  COMMENT_BROADCAST = 'comment_broadcast',

  // 会话状态事件
  SESSION_STATE = 'session_state',
  COLLABORATORS_UPDATE = 'collaborators_update',
  SYNC_REQUEST = 'sync_request',
  SYNC_RESPONSE = 'sync_response'
}

export interface JoinSessionData {
  documentId: string;
  userId: string;
  userName: string;
  userEmail: string;
  userAvatar?: string;
}

export interface OperationData {
  documentId: string;
  operation: Operation;
}

export interface CursorData {
  documentId: string;
  userId: string;
  cursor: CursorPosition;
  selection?: TextSelection;
}

export interface CommentData {
  documentId: string;
  comment: Comment;
}

// ==================== API响应类型 ====================

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface SessionInfo {
  sessionId: string;
  documentId: string;
  collaborators: Collaborator[];
  revision: number;
}

export interface DocumentVersion {
  revision: number;
  content: string;
  timestamp: Date;
  authorId: string;
  operations: Operation[];
}
