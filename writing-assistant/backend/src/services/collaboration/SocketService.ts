/**
 * WebSocket 服务 - Socket.io 实现
 * 处理实时协作通信
 */

import { Server as SocketIOServer, Socket } from 'socket.io';
import { Server as HTTPServer } from 'http';
import { createAdapter } from '@socket.io/redis-adapter';
import { createClient } from 'redis';
import {
  SocketEvent,
  JoinSessionData,
  OperationData,
  CursorData,
  Collaborator,
  PermissionLevel
} from '../../types/collaboration';
import { sessionManager } from './SessionManager';
import { OTOperation, OTTransformationEngine } from '../../utils/ot';
import { logger } from '../../utils/logger';

/**
 * Socket.io 服务配置选项
 */
interface SocketServiceOptions {
  redisUrl?: string;
  corsOrigin?: string | string[];
  pingTimeout?: number;
  pingInterval?: number;
}

/**
 * Socket 服务类
 */
export class SocketService {
  private io: SocketIOServer | null = null;
  private options: SocketServiceOptions;
  private userSocketMap: Map<string, string> = new Map(); // userId -> socketId

  constructor(options: SocketServiceOptions = {}) {
    this.options = {
      corsOrigin: '*',
      pingTimeout: 60000,
      pingInterval: 25000,
      ...options
    };
  }

  /**
   * 初始化 Socket.io 服务
   */
  async initialize(httpServer: HTTPServer): Promise<void> {
    this.io = new SocketIOServer(httpServer, {
      cors: {
        origin: this.options.corsOrigin,
        methods: ['GET', 'POST'],
        credentials: true
      },
      pingTimeout: this.options.pingTimeout,
      pingInterval: this.options.pingInterval,
      transports: ['websocket', 'polling']
    });

    // 配置 Redis 适配器（如果提供了 Redis URL）
    if (this.options.redisUrl) {
      await this.setupRedisAdapter();
    }

    // 设置事件处理器
    this.setupEventHandlers();

    logger.info('Socket.io service initialized');
  }

  /**
   * 设置 Redis 适配器（支持多服务器部署）
   */
  private async setupRedisAdapter(): Promise<void> {
    try {
      const pubClient = createClient({ url: this.options.redisUrl });
      const subClient = pubClient.duplicate();

      await Promise.all([pubClient.connect(), subClient.connect()]);

      this.io!.adapter(createAdapter(pubClient, subClient));
      logger.info('Redis adapter configured for Socket.io');
    } catch (error) {
      logger.error('Failed to setup Redis adapter:', error);
      throw error;
    }
  }

  /**
   * 设置事件处理器
   */
  private setupEventHandlers(): void {
    this.io!.on('connection', (socket: Socket) => {
      logger.info(`Client connected: ${socket.id}`);

      // 连接事件
      this.handleConnection(socket);

      // 会话事件
      socket.on(SocketEvent.JOIN_SESSION, (data: JoinSessionData) => {
        this.handleJoinSession(socket, data);
      });

      socket.on(SocketEvent.LEAVE_SESSION, (data: { documentId: string }) => {
        this.handleLeaveSession(socket, data);
      });

      // 操作事件
      socket.on(SocketEvent.OPERATION, (data: OperationData) => {
        this.handleOperation(socket, data);
      });

      // 光标事件
      socket.on(SocketEvent.CURSOR_MOVE, (data: CursorData) => {
        this.handleCursorMove(socket, data);
      });

      socket.on(SocketEvent.SELECTION_CHANGE, (data: CursorData) => {
        this.handleSelectionChange(socket, data);
      });

      // 同步事件
      socket.on(SocketEvent.SYNC_REQUEST, (data: { documentId: string; revision: number }) => {
        this.handleSyncRequest(socket, data);
      });

      // 断开连接事件
      socket.on('disconnect', (reason) => {
        this.handleDisconnect(socket, reason);
      });
    });
  }

  /**
   * 处理连接
   */
  private handleConnection(socket: Socket): void {
    // 发送连接确认
    socket.emit('connected', {
      socketId: socket.id,
      timestamp: Date.now()
    });
  }

  /**
   * 处理加入会话
   */
  private async handleJoinSession(socket: Socket, data: JoinSessionData): Promise<void> {
    try {
      const { documentId, userId, userName, userEmail, userAvatar } = data;

      // 查找或创建会话
      let session = sessionManager.getSessionByDocumentId(documentId);
      if (!session) {
        session = sessionManager.createSession(
          documentId,
          'Untitled Document',
          userId
        );
      }

      // 添加协作者
      const collaborator = sessionManager.addCollaborator(
        session.id,
        userId,
        userName,
        userEmail,
        userAvatar
      );

      if (!collaborator) {
        socket.emit(SocketEvent.OPERATION_ERROR, {
          error: 'Failed to join session',
          message: 'Session is full or user already exists'
        });
        return;
      }

      // 将用户加入文档房间
      socket.join(documentId);
      this.userSocketMap.set(userId, socket.id);

      // 获取会话状态
      const sessionState = sessionManager.getSessionState(session.id);

      // 发送会话加入确认
      socket.emit(SocketEvent.SESSION_JOINED, {
        sessionId: session.id,
        documentId,
        collaborator,
        sessionState,
        collaborators: sessionManager.getActiveCollaborators(session.id)
      });

      // 广播新协作者加入
      socket.to(documentId).emit(SocketEvent.COLLABORATORS_UPDATE, {
        type: 'join',
        collaborator,
        collaborators: sessionManager.getActiveCollaborators(session.id)
      });

      logger.info(`User ${userName} (${userId}) joined session ${session.id}`);
    } catch (error) {
      logger.error('Error joining session:', error);
      socket.emit(SocketEvent.OPERATION_ERROR, {
        error: 'Failed to join session',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  /**
   * 处理离开会话
   */
  private handleLeaveSession(socket: Socket, data: { documentId: string }): Promise<void> {
    const { documentId } = data;
    const userId = this.getUserIdFromSocket(socket);

    if (!userId) {
      socket.emit(SocketEvent.OPERATION_ERROR, {
        error: 'Not authenticated',
        message: 'User ID not found'
      });
      return Promise.resolve();
    }

    const session = sessionManager.getSessionByDocumentId(documentId);
    if (!session) {
      return Promise.resolve();
    }

    // 移除协作者
    sessionManager.removeCollaborator(session.id, userId);

    // 离开房间
    socket.leave(documentId);
    this.userSocketMap.delete(userId);

    // 广播协作者离开
    this.io!.to(documentId).emit(SocketEvent.COLLABORATORS_UPDATE, {
      type: 'leave',
      userId,
      collaborators: sessionManager.getActiveCollaborators(session.id)
    });

    logger.info(`User ${userId} left session ${session.id}`);
    return Promise.resolve();
  }

  /**
   * 处理操作
   */
  private async handleOperation(socket: Socket, data: OperationData): Promise<void> {
    try {
      const { documentId, operation } = data;
      const userId = this.getUserIdFromSocket(socket);

      if (!userId) {
        socket.emit(SocketEvent.OPERATION_ERROR, {
          error: 'Not authenticated',
          message: 'User ID not found'
        });
        return;
      }

      const session = sessionManager.getSessionByDocumentId(documentId);
      if (!session) {
        socket.emit(SocketEvent.OPERATION_ERROR, {
          error: 'Session not found',
          message: `No session found for document ${documentId}`
        });
        return;
      }

      // 检查权限
      const permission = sessionManager.getUserPermission(session.id, userId);
      if (!permission || permission === PermissionLevel.VIEWER) {
        socket.emit(SocketEvent.OPERATION_ERROR, {
          error: 'Permission denied',
          message: 'You do not have permission to edit this document'
        });
        return;
      }

      // 转换操作
      const otOperation = OTOperation.fromJSON(operation);

      // 获取从操作版本到当前版本的所有历史操作
      const historyOps = sessionManager.getOperationsFromRevision(
        session.id,
        operation.revision
      );

      // 转换操作以处理并发冲突
      const transformedOp = OTTransformationEngine.transformAgainstHistory(
        otOperation,
        historyOps
      );

      // 应用操作
      const success = sessionManager.applyOperation(session.id, transformedOp);

      if (!success) {
        socket.emit(SocketEvent.OPERATION_ERROR, {
          error: 'Failed to apply operation',
          message: 'Operation could not be applied'
        });
        return;
      }

      // 发送确认
      socket.emit(SocketEvent.OPERATION_ACK, {
        operationId: operation.id,
        revision: transformedOp.revision
      });

      // 广播操作给其他客户端
      socket.to(documentId).emit(SocketEvent.OPERATIONS_BROADCAST, {
        operation: transformedOp.toJSON(),
        userId
      });

      logger.debug(`Operation applied: ${operation.id} by ${userId}`);
    } catch (error) {
      logger.error('Error handling operation:', error);
      socket.emit(SocketEvent.OPERATION_ERROR, {
        error: 'Operation failed',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  /**
   * 处理光标移动
   */
  private handleCursorMove(socket: Socket, data: CursorData): void {
    const { documentId, cursor } = data;
    const userId = this.getUserIdFromSocket(socket);

    if (!userId) return;

    const session = sessionManager.getSessionByDocumentId(documentId);
    if (!session) return;

    // 更新协作者光标位置
    sessionManager.updateCollaboratorCursor(
      session.id,
      userId,
      cursor.line,
      cursor.column,
      cursor.offset
    );

    // 广播光标位置
    socket.to(documentId).emit(SocketEvent.CURSOR_BROADCAST, {
      userId,
      cursor,
      color: session.collaborators.get(userId)?.color
    });
  }

  /**
   * 处理选择范围变化
   */
  private handleSelectionChange(socket: Socket, data: CursorData): void {
    const { documentId, selection } = data;
    const userId = this.getUserIdFromSocket(socket);

    if (!userId || !selection) return;

    const session = sessionManager.getSessionByDocumentId(documentId);
    if (!session) return;

    // 更新协作者选择范围
    sessionManager.updateCollaboratorSelection(
      session.id,
      userId,
      selection.start,
      selection.end,
      selection.isBackward
    );

    // 广播选择范围
    socket.to(documentId).emit(SocketEvent.CURSOR_BROADCAST, {
      userId,
      cursor: data.cursor,
      selection,
      color: session.collaborators.get(userId)?.color
    });
  }

  /**
   * 处理同步请求
   */
  private handleSyncRequest(
    socket: Socket,
    data: { documentId: string; revision: number }
  ): void {
    const { documentId, revision } = data;
    const userId = this.getUserIdFromSocket(socket);

    if (!userId) {
      socket.emit(SocketEvent.OPERATION_ERROR, {
        error: 'Not authenticated',
        message: 'User ID not found'
      });
      return;
    }

    const session = sessionManager.getSessionByDocumentId(documentId);
    if (!session) {
      socket.emit(SocketEvent.OPERATION_ERROR, {
        error: 'Session not found',
        message: `No session found for document ${documentId}`
      });
      return;
    }

    // 获取从请求版本到当前版本的所有操作
    const operations = sessionManager.getOperationsFromRevision(session.id, revision);

    // 发送同步响应
    socket.emit(SocketEvent.SYNC_RESPONSE, {
      documentId,
      currentRevision: session.revision,
      content: session.content,
      operations: operations.map(op => op.toJSON())
    });
  }

  /**
   * 处理断开连接
   */
  private handleDisconnect(socket: Socket, reason: string): void {
    const userId = this.getUserIdFromSocket(socket);

    if (userId) {
      const session = sessionManager.getUserSession(userId);
      if (session) {
        // 移除协作者
        sessionManager.removeCollaborator(session.id, userId);

        // 广播协作者离开
        this.io!.to(session.documentId).emit(SocketEvent.COLLABORATORS_UPDATE, {
          type: 'leave',
          userId,
          collaborators: sessionManager.getActiveCollaborators(session.id)
        });

        logger.info(`User ${userId} disconnected from session ${session.id}: ${reason}`);
      }

      this.userSocketMap.delete(userId);
    }

    logger.info(`Client disconnected: ${socket.id}, reason: ${reason}`);
  }

  /**
   * 从 socket 获取用户ID
   */
  private getUserIdFromSocket(socket: Socket): string | undefined {
    for (const [userId, socketId] of this.userSocketMap.entries()) {
      if (socketId === socket.id) {
        return userId;
      }
    }
    return undefined;
  }

  /**
   * 广播消息到文档
   */
  broadcastToDocument(documentId: string, event: string, data: any): void {
    if (this.io) {
      this.io.to(documentId).emit(event, data);
    }
  }

  /**
   * 发送消息给特定用户
   */
  sendToUser(userId: string, event: string, data: any): void {
    const socketId = this.userSocketMap.get(userId);
    if (socketId && this.io) {
      this.io.to(socketId).emit(event, data);
    }
  }

  /**
   * 获取连接的客户端数量
   */
  getConnectedClientsCount(): number {
    return this.io ? this.io.engine.clientsCount : 0;
  }

  /**
   * 关闭服务
   */
  async close(): Promise<void> {
    if (this.io) {
      await new Promise<void>((resolve) => {
        this.io!.close(() => {
          resolve();
        });
      });
      this.io = null;
      logger.info('Socket.io service closed');
    }
  }
}

// 导出单例实例
export const socketService = new SocketService();
