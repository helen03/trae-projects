/**
 * 评论与批注服务
 * 管理文档评论、批注和回复
 */

import { Comment, CommentStatus, CommentPosition, Annotation, SocketEvent } from '../../types/collaboration';
import { sessionManager } from './SessionManager';
import { socketService } from './SocketService';
import { v4 as uuidv4 } from 'uuid';
import { logger } from '../../utils/logger';

/**
 * 评论服务类
 */
export class CommentService {
  private comments: Map<string, Comment> = new Map(); // commentId -> Comment
  private documentComments: Map<string, Set<string>> = new Map(); // documentId -> Set<commentId>
  private annotations: Map<string, Annotation> = new Map(); // annotationId -> Annotation
  private documentAnnotations: Map<string, Set<string>> = new Map(); // documentId -> Set<annotationId>

  /**
   * 创建评论
   */
  createComment(
    documentId: string,
    authorId: string,
    authorName: string,
    authorAvatar: string | undefined,
    content: string,
    position: CommentPosition,
    parentId?: string
  ): Comment {
    const commentId = uuidv4();
    const now = new Date();

    const comment: Comment = {
      id: commentId,
      documentId,
      authorId,
      authorName,
      authorAvatar,
      content,
      position,
      status: CommentStatus.ACTIVE,
      parentId,
      replies: [],
      createdAt: now,
      updatedAt: now
    };

    // 保存评论
    this.comments.set(commentId, comment);

    // 添加到文档评论列表
    if (!this.documentComments.has(documentId)) {
      this.documentComments.set(documentId, new Set());
    }
    this.documentComments.get(documentId)!.add(commentId);

    // 如果是回复，添加到父评论的回复列表
    if (parentId) {
      const parentComment = this.comments.get(parentId);
      if (parentComment) {
        parentComment.replies.push(comment);
        parentComment.updatedAt = now;
      }
    }

    // 广播评论创建事件
    this.broadcastCommentEvent(documentId, SocketEvent.COMMENT_ADD, {
      comment,
      isReply: !!parentId
    });

    logger.info(`Comment created: ${commentId} by ${authorName}`);

    return comment;
  }

  /**
   * 更新评论
   */
  updateComment(
    commentId: string,
    userId: string,
    updates: { content?: string; status?: CommentStatus }
  ): Comment | null {
    const comment = this.comments.get(commentId);
    if (!comment) return null;

    // 检查权限（只有作者可以更新）
    if (comment.authorId !== userId) {
      logger.warn(`User ${userId} attempted to update comment ${commentId} without permission`);
      return null;
    }

    // 检查评论状态
    if (comment.status === CommentStatus.DELETED) {
      return null;
    }

    const now = new Date();

    if (updates.content !== undefined) {
      comment.content = updates.content;
    }

    if (updates.status !== undefined) {
      comment.status = updates.status;
    }

    comment.updatedAt = now;

    // 广播评论更新事件
    this.broadcastCommentEvent(comment.documentId, SocketEvent.COMMENT_UPDATE, { comment });

    logger.info(`Comment updated: ${commentId}`);

    return comment;
  }

  /**
   * 删除评论
   */
  deleteComment(commentId: string, userId: string): boolean {
    const comment = this.comments.get(commentId);
    if (!comment) return false;

    // 检查权限（只有作者可以删除）
    if (comment.authorId !== userId) {
      // 检查是否是文档所有者
      const session = sessionManager.getSessionByDocumentId(comment.documentId);
      if (!session || session.ownerId !== userId) {
        logger.warn(`User ${userId} attempted to delete comment ${commentId} without permission`);
        return false;
      }
    }

    comment.status = CommentStatus.DELETED;
    comment.updatedAt = new Date();

    // 广播评论删除事件
    this.broadcastCommentEvent(comment.documentId, SocketEvent.COMMENT_DELETE, {
      commentId,
      deletedBy: userId
    });

    logger.info(`Comment deleted: ${commentId}`);

    return true;
  }

  /**
   * 解决评论
   */
  resolveComment(commentId: string, userId: string, userName: string): Comment | null {
    const comment = this.comments.get(commentId);
    if (!comment) return null;

    // 检查评论状态
    if (comment.status !== CommentStatus.ACTIVE) {
      return null;
    }

    const now = new Date();
    comment.status = CommentStatus.RESOLVED;
    comment.resolvedAt = now;
    comment.resolvedBy = userId;
    comment.updatedAt = now;

    // 广播评论解决事件
    this.broadcastCommentEvent(comment.documentId, SocketEvent.COMMENT_RESOLVE, {
      comment,
      resolvedBy: userName
    });

    logger.info(`Comment resolved: ${commentId} by ${userName}`);

    return comment;
  }

  /**
   * 重新打开已解决的评论
   */
  reopenComment(commentId: string, userId: string): Comment | null {
    const comment = this.comments.get(commentId);
    if (!comment) return null;

    // 检查评论状态
    if (comment.status !== CommentStatus.RESOLVED) {
      return null;
    }

    comment.status = CommentStatus.ACTIVE;
    comment.resolvedAt = undefined;
    comment.resolvedBy = undefined;
    comment.updatedAt = new Date();

    // 广播评论更新事件
    this.broadcastCommentEvent(comment.documentId, SocketEvent.COMMENT_UPDATE, { comment });

    logger.info(`Comment reopened: ${commentId}`);

    return comment;
  }

  /**
   * 获取评论
   */
  getComment(commentId: string): Comment | undefined {
    return this.comments.get(commentId);
  }

  /**
   * 获取文档的所有评论
   */
  getDocumentComments(
    documentId: string,
    options: {
      includeResolved?: boolean;
      includeDeleted?: boolean;
      parentId?: string | null;
    } = {}
  ): Comment[] {
    const { includeResolved = false, includeDeleted = false, parentId = null } = options;

    const commentIds = this.documentComments.get(documentId);
    if (!commentIds) return [];

    const comments: Comment[] = [];

    for (const commentId of commentIds) {
      const comment = this.comments.get(commentId);
      if (!comment) continue;

      // 过滤状态
      if (comment.status === CommentStatus.DELETED && !includeDeleted) continue;
      if (comment.status === CommentStatus.RESOLVED && !includeResolved) continue;

      // 过滤父评论ID
      if (parentId !== undefined && comment.parentId !== parentId) continue;

      comments.push(comment);
    }

    // 按创建时间排序
    return comments.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  }

  /**
   * 获取评论线程（包含所有回复）
   */
  getCommentThread(commentId: string): Comment | null {
    const comment = this.comments.get(commentId);
    if (!comment) return null;

    // 如果是回复，获取父评论
    if (comment.parentId) {
      return this.comments.get(comment.parentId) || null;
    }

    return comment;
  }

  /**
   * 创建批注
   */
  createAnnotation(
    documentId: string,
    type: 'highlight' | 'underline' | 'strikethrough',
    color: string,
    position: CommentPosition,
    createdBy: string,
    note?: string
  ): Annotation {
    const annotationId = uuidv4();

    const annotation: Annotation = {
      id: annotationId,
      documentId,
      type,
      color,
      position,
      createdBy,
      createdAt: new Date(),
      note
    };

    // 保存批注
    this.annotations.set(annotationId, annotation);

    // 添加到文档批注列表
    if (!this.documentAnnotations.has(documentId)) {
      this.documentAnnotations.set(documentId, new Set());
    }
    this.documentAnnotations.get(documentId)!.add(annotationId);

    logger.info(`Annotation created: ${annotationId}`);

    return annotation;
  }

  /**
   * 删除批注
   */
  deleteAnnotation(annotationId: string, userId: string): boolean {
    const annotation = this.annotations.get(annotationId);
    if (!annotation) return false;

    // 检查权限
    if (annotation.createdBy !== userId) {
      const session = sessionManager.getSessionByDocumentId(annotation.documentId);
      if (!session || session.ownerId !== userId) {
        return false;
      }
    }

    // 从文档批注列表中移除
    const documentAnnotations = this.documentAnnotations.get(annotation.documentId);
    if (documentAnnotations) {
      documentAnnotations.delete(annotationId);
    }

    // 删除批注
    this.annotations.delete(annotationId);

    logger.info(`Annotation deleted: ${annotationId}`);

    return true;
  }

  /**
   * 获取批注
   */
  getAnnotation(annotationId: string): Annotation | undefined {
    return this.annotations.get(annotationId);
  }

  /**
   * 获取文档的所有批注
   */
  getDocumentAnnotations(documentId: string): Annotation[] {
    const annotationIds = this.documentAnnotations.get(documentId);
    if (!annotationIds) return [];

    const annotations: Annotation[] = [];

    for (const annotationId of annotationIds) {
      const annotation = this.annotations.get(annotationId);
      if (annotation) {
        annotations.push(annotation);
      }
    }

    // 按创建时间排序
    return annotations.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  }

  /**
   * 获取指定位置的评论
   */
  getCommentsAtPosition(
    documentId: string,
    offset: number,
    options: {
      includeResolved?: boolean;
      includeDeleted?: boolean;
    } = {}
  ): Comment[] {
    const comments = this.getDocumentComments(documentId, options);

    return comments.filter(comment =>
      offset >= comment.position.startOffset && offset <= comment.position.endOffset
    );
  }

  /**
   * 调整评论位置（当文本发生变化时）
   */
  adjustCommentPositions(documentId: string, position: number, delta: number): void {
    const commentIds = this.documentComments.get(documentId);
    if (!commentIds) return;

    for (const commentId of commentIds) {
      const comment = this.comments.get(commentId);
      if (!comment || comment.status === CommentStatus.DELETED) continue;

      // 调整起始位置
      if (comment.position.startOffset >= position) {
        comment.position.startOffset += delta;
      }

      // 调整结束位置
      if (comment.position.endOffset >= position) {
        comment.position.endOffset += delta;
      }

      // 确保位置有效
      if (comment.position.startOffset < 0) comment.position.startOffset = 0;
      if (comment.position.endOffset < comment.position.startOffset) {
        comment.position.endOffset = comment.position.startOffset;
      }
    }
  }

  /**
   * 获取评论统计
   */
  getCommentStats(documentId: string): {
    total: number;
    active: number;
    resolved: number;
    deleted: number;
  } {
    const comments = this.getDocumentComments(documentId, {
      includeResolved: true,
      includeDeleted: true
    });

    return {
      total: comments.length,
      active: comments.filter(c => c.status === CommentStatus.ACTIVE).length,
      resolved: comments.filter(c => c.status === CommentStatus.RESOLVED).length,
      deleted: comments.filter(c => c.status === CommentStatus.DELETED).length
    };
  }

  /**
   * 导出评论为指定格式
   */
  exportComments(documentId: string, format: 'json' | 'markdown' = 'json'): string {
    const comments = this.getDocumentComments(documentId, {
      includeResolved: true,
      includeDeleted: false
    });

    if (format === 'markdown') {
      return this.exportAsMarkdown(comments);
    }

    return JSON.stringify(comments, null, 2);
  }

  /**
   * 广播评论事件
   */
  private broadcastCommentEvent(documentId: string, event: string, data: any): void {
    socketService.broadcastToDocument(documentId, event, data);
  }

  /**
   * 导出为 Markdown 格式
   */
  private exportAsMarkdown(comments: Comment[]): string {
    const lines: string[] = ['# 文档评论\n'];

    for (const comment of comments) {
      const status = comment.status === CommentStatus.RESOLVED ? '✓' : '○';
      lines.push(`## ${status} ${comment.authorName} - ${comment.createdAt.toLocaleString()}`);
      lines.push(`> 位置: 第 ${comment.position.startLine} 行 - 第 ${comment.position.endLine} 行`);
      if (comment.position.selectedText) {
        lines.push(`> 引用: "${comment.position.selectedText.substring(0, 100)}..."`);
      }
      lines.push('');
      lines.push(comment.content);
      lines.push('');

      // 添加回复
      if (comment.replies.length > 0) {
        lines.push('### 回复');
        for (const reply of comment.replies) {
          if (reply.status !== CommentStatus.DELETED) {
            lines.push(`- **${reply.authorName}**: ${reply.content}`);
          }
        }
        lines.push('');
      }

      lines.push('---\n');
    }

    return lines.join('\n');
  }
}

// 导出单例实例
export const commentService = new CommentService();
