/**
 * 协作会话管理器
 * 管理所有活跃的协作会话和协作者
 */

import { CollaborationSession, Collaborator, SessionState, PermissionLevel } from '../../types/collaboration';
import { OTOperation, OperationHistory } from '../../utils/ot';
import { v4 as uuidv4 } from 'uuid';

/**
 * 协作者颜色池
 */
const COLLABORATOR_COLORS = [
  '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7',
  '#DDA0DD', '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E9',
  '#F8B500', '#6C5CE7', '#A29BFE', '#FD79A8', '#FDCB6E'
];

/**
 * 会话管理器
 */
export class SessionManager {
  private sessions: Map<string, CollaborationSession> = new Map();
  private userSessionMap: Map<string, string> = new Map(); // userId -> sessionId
  private operationHistories: Map<string, OperationHistory> = new Map(); // documentId -> history
  private colorIndex: number = 0;

  /**
   * 创建新会话
   */
  createSession(
    documentId: string,
    documentTitle: string,
    ownerId: string,
    initialContent: string = '',
    maxCollaborators: number = 50
  ): CollaborationSession {
    const sessionId = uuidv4();
    const now = new Date();

    const session: CollaborationSession = {
      id: sessionId,
      documentId,
      documentTitle,
      ownerId,
      collaborators: new Map(),
      revision: 0,
      operations: [],
      content: initialContent,
      createdAt: now,
      updatedAt: now,
      isActive: true,
      maxCollaborators
    };

    this.sessions.set(sessionId, session);
    this.operationHistories.set(documentId, new OperationHistory());

    return session;
  }

  /**
   * 获取会话
   */
  getSession(sessionId: string): CollaborationSession | undefined {
    return this.sessions.get(sessionId);
  }

  /**
   * 通过文档ID获取会话
   */
  getSessionByDocumentId(documentId: string): CollaborationSession | undefined {
    for (const session of this.sessions.values()) {
      if (session.documentId === documentId) {
        return session;
      }
    }
    return undefined;
  }

  /**
   * 添加协作者到会话
   */
  addCollaborator(
    sessionId: string,
    userId: string,
    userName: string,
    userEmail: string,
    userAvatar?: string
  ): Collaborator | null {
    const session = this.sessions.get(sessionId);
    if (!session) return null;

    // 检查是否已达到最大协作者数
    if (session.collaborators.size >= session.maxCollaborators) {
      return null;
    }

    // 检查用户是否已在会话中
    if (session.collaborators.has(userId)) {
      const existingCollaborator = session.collaborators.get(userId)!;
      existingCollaborator.isActive = true;
      existingCollaborator.lastActivityAt = new Date();
      return existingCollaborator;
    }

    // 分配权限（第一个加入的是所有者）
    const permissions = session.collaborators.size === 0
      ? PermissionLevel.OWNER
      : PermissionLevel.EDITOR;

    const color = this.getNextColor();
    const now = new Date();

    const collaborator: Collaborator = {
      id: userId,
      name: userName,
      email: userEmail,
      avatar: userAvatar,
      color,
      isActive: true,
      joinedAt: now,
      lastActivityAt: now,
      permissions
    };

    session.collaborators.set(userId, collaborator);
    this.userSessionMap.set(userId, sessionId);

    return collaborator;
  }

  /**
   * 移除协作者
   */
  removeCollaborator(sessionId: string, userId: string): boolean {
    const session = this.sessions.get(sessionId);
    if (!session) return false;

    const collaborator = session.collaborators.get(userId);
    if (!collaborator) return false;

    collaborator.isActive = false;
    collaborator.lastActivityAt = new Date();

    this.userSessionMap.delete(userId);

    return true;
  }

  /**
   * 更新协作者光标位置
   */
  updateCollaboratorCursor(
    sessionId: string,
    userId: string,
    line: number,
    column: number,
    offset: number
  ): boolean {
    const session = this.sessions.get(sessionId);
    if (!session) return false;

    const collaborator = session.collaborators.get(userId);
    if (!collaborator) return false;

    collaborator.cursor = { line, column, offset };
    collaborator.lastActivityAt = new Date();

    return true;
  }

  /**
   * 更新协作者选择范围
   */
  updateCollaboratorSelection(
    sessionId: string,
    userId: string,
    start: { line: number; column: number; offset: number },
    end: { line: number; column: number; offset: number },
    isBackward: boolean = false
  ): boolean {
    const session = this.sessions.get(sessionId);
    if (!session) return false;

    const collaborator = session.collaborators.get(userId);
    if (!collaborator) return false;

    collaborator.selection = {
      start,
      end,
      isBackward
    };
    collaborator.lastActivityAt = new Date();

    return true;
  }

  /**
   * 应用操作到会话
   */
  applyOperation(sessionId: string, operation: OTOperation): boolean {
    const session = this.sessions.get(sessionId);
    if (!session) return false;

    // 应用操作到内容
    session.content = operation.apply(session.content);

    // 更新版本号
    operation.revision = session.revision + 1;
    session.revision = operation.revision;

    // 保存操作
    session.operations.push(operation.toJSON());

    // 更新操作历史
    const history = this.operationHistories.get(session.documentId);
    if (history) {
      history.add(operation);
    }

    session.updatedAt = new Date();

    return true;
  }

  /**
   * 获取会话状态
   */
  getSessionState(sessionId: string): SessionState | null {
    const session = this.sessions.get(sessionId);
    if (!session) return null;

    return {
      documentId: session.documentId,
      revision: session.revision,
      content: session.content,
      collaborators: Array.from(session.collaborators.values()),
      pendingOperations: []
    };
  }

  /**
   * 获取活跃协作者列表
   */
  getActiveCollaborators(sessionId: string): Collaborator[] {
    const session = this.sessions.get(sessionId);
    if (!session) return [];

    return Array.from(session.collaborators.values())
      .filter(c => c.isActive);
  }

  /**
   * 获取用户当前会话
   */
  getUserSession(userId: string): CollaborationSession | undefined {
    const sessionId = this.userSessionMap.get(userId);
    if (!sessionId) return undefined;
    return this.sessions.get(sessionId);
  }

  /**
   * 检查用户是否在会话中
   */
  isUserInSession(sessionId: string, userId: string): boolean {
    const session = this.sessions.get(sessionId);
    if (!session) return false;
    return session.collaborators.has(userId);
  }

  /**
   * 获取用户权限
   */
  getUserPermission(sessionId: string, userId: string): PermissionLevel | null {
    const session = this.sessions.get(sessionId);
    if (!session) return null;

    const collaborator = session.collaborators.get(userId);
    if (!collaborator) return null;

    return collaborator.permissions;
  }

  /**
   * 关闭会话
   */
  closeSession(sessionId: string): boolean {
    const session = this.sessions.get(sessionId);
    if (!session) return false;

    session.isActive = false;

    // 清理用户会话映射
    for (const [userId, sid] of this.userSessionMap.entries()) {
      if (sid === sessionId) {
        this.userSessionMap.delete(userId);
      }
    }

    // 延迟删除会话数据（保留历史）
    setTimeout(() => {
      this.sessions.delete(sessionId);
    }, 24 * 60 * 60 * 1000); // 24小时后删除

    return true;
  }

  /**
   * 获取操作历史
   */
  getOperationHistory(documentId: string): OperationHistory | undefined {
    return this.operationHistories.get(documentId);
  }

  /**
   * 获取从指定版本开始的操作
   */
  getOperationsFromRevision(sessionId: string, revision: number): OTOperation[] {
    const session = this.sessions.get(sessionId);
    if (!session) return [];

    const history = this.operationHistories.get(session.documentId);
    if (!history) return [];

    return history.getOperationsFromRevision(revision);
  }

  /**
   * 清理不活跃的协作者
   */
  cleanupInactiveCollaborators(sessionId: string, maxInactiveTime: number = 5 * 60 * 1000): number {
    const session = this.sessions.get(sessionId);
    if (!session) return 0;

    const now = Date.now();
    let removedCount = 0;

    for (const [userId, collaborator] of session.collaborators.entries()) {
      if (collaborator.isActive &&
          now - collaborator.lastActivityAt.getTime() > maxInactiveTime) {
        collaborator.isActive = false;
        removedCount++;
      }
    }

    return removedCount;
  }

  /**
   * 获取所有活跃会话
   */
  getAllActiveSessions(): CollaborationSession[] {
    return Array.from(this.sessions.values())
      .filter(s => s.isActive);
  }

  /**
   * 获取会话统计信息
   */
  getSessionStats(sessionId: string): {
    totalCollaborators: number;
    activeCollaborators: number;
    totalOperations: number;
    contentLength: number;
    uptime: number;
  } | null {
    const session = this.sessions.get(sessionId);
    if (!session) return null;

    const collaborators = Array.from(session.collaborators.values());
    const activeCollaborators = collaborators.filter(c => c.isActive).length;

    return {
      totalCollaborators: collaborators.length,
      activeCollaborators,
      totalOperations: session.operations.length,
      contentLength: session.content.length,
      uptime: Date.now() - session.createdAt.getTime()
    };
  }

  /**
   * 获取下一个颜色
   */
  private getNextColor(): string {
    const color = COLLABORATOR_COLORS[this.colorIndex % COLLABORATOR_COLORS.length];
    this.colorIndex++;
    return color;
  }
}

// 导出单例实例
export const sessionManager = new SessionManager();
