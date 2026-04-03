/**
 * 评论与批注 API 路由
 */

import { Router, Request, Response } from 'express';
import { commentService } from '../../services/collaboration/CommentService';
import { authenticateToken } from '../../middleware/auth';
import { ApiResponse, Comment, CommentStatus } from '../../types/collaboration';

const router = Router();

/**
 * 获取文档的所有评论
 * GET /api/collaboration/documents/:documentId/comments
 */
router.get(
  '/documents/:documentId/comments',
  authenticateToken,
  (req: Request, res: Response) => {
    try {
      const { documentId } = req.params;
      const { includeResolved, includeDeleted, parentId } = req.query;

      const comments = commentService.getDocumentComments(documentId, {
        includeResolved: includeResolved === 'true',
        includeDeleted: includeDeleted === 'true',
        parentId: parentId === 'null' ? null : (parentId as string | undefined)
      });

      const response: ApiResponse<Comment[]> = {
        success: true,
        data: comments
      };

      res.json(response);
    } catch (error) {
      const response: ApiResponse<null> = {
        success: false,
        error: 'Failed to get comments',
        message: error instanceof Error ? error.message : 'Unknown error'
      };
      res.status(500).json(response);
    }
  }
);

/**
 * 创建评论
 * POST /api/collaboration/documents/:documentId/comments
 */
router.post(
  '/documents/:documentId/comments',
  authenticateToken,
  (req: Request, res: Response) => {
    try {
      const { documentId } = req.params;
      const { content, position, parentId } = req.body;
      const userId = req.user?.id;
      const userName = req.user?.name || 'Anonymous';
      const userAvatar = req.user?.avatar;

      if (!content || !position) {
        const response: ApiResponse<null> = {
          success: false,
          error: 'Missing required fields',
          message: 'Content and position are required'
        };
        res.status(400).json(response);
        return;
      }

      const comment = commentService.createComment(
        documentId,
        userId,
        userName,
        userAvatar,
        content,
        position,
        parentId
      );

      const response: ApiResponse<Comment> = {
        success: true,
        data: comment
      };

      res.status(201).json(response);
    } catch (error) {
      const response: ApiResponse<null> = {
        success: false,
        error: 'Failed to create comment',
        message: error instanceof Error ? error.message : 'Unknown error'
      };
      res.status(500).json(response);
    }
  }
);

/**
 * 更新评论
 * PUT /api/collaboration/comments/:commentId
 */
router.put(
  '/comments/:commentId',
  authenticateToken,
  (req: Request, res: Response) => {
    try {
      const { commentId } = req.params;
      const { content, status } = req.body;
      const userId = req.user?.id;

      const updates: { content?: string; status?: CommentStatus } = {};
      if (content !== undefined) updates.content = content;
      if (status !== undefined) updates.status = status as CommentStatus;

      const comment = commentService.updateComment(commentId, userId, updates);

      if (!comment) {
        const response: ApiResponse<null> = {
          success: false,
          error: 'Comment not found or permission denied',
          message: 'Failed to update comment'
        };
        res.status(404).json(response);
        return;
      }

      const response: ApiResponse<Comment> = {
        success: true,
        data: comment
      };

      res.json(response);
    } catch (error) {
      const response: ApiResponse<null> = {
        success: false,
        error: 'Failed to update comment',
        message: error instanceof Error ? error.message : 'Unknown error'
      };
      res.status(500).json(response);
    }
  }
);

/**
 * 删除评论
 * DELETE /api/collaboration/comments/:commentId
 */
router.delete(
  '/comments/:commentId',
  authenticateToken,
  (req: Request, res: Response) => {
    try {
      const { commentId } = req.params;
      const userId = req.user?.id;

      const success = commentService.deleteComment(commentId, userId);

      if (!success) {
        const response: ApiResponse<null> = {
          success: false,
          error: 'Comment not found or permission denied',
          message: 'Failed to delete comment'
        };
        res.status(404).json(response);
        return;
      }

      const response: ApiResponse<{ message: string }> = {
        success: true,
        data: { message: 'Comment deleted successfully' }
      };

      res.json(response);
    } catch (error) {
      const response: ApiResponse<null> = {
        success: false,
        error: 'Failed to delete comment',
        message: error instanceof Error ? error.message : 'Unknown error'
      };
      res.status(500).json(response);
    }
  }
);

/**
 * 解决评论
 * POST /api/collaboration/comments/:commentId/resolve
 */
router.post(
  '/comments/:commentId/resolve',
  authenticateToken,
  (req: Request, res: Response) => {
    try {
      const { commentId } = req.params;
      const userId = req.user?.id;
      const userName = req.user?.name || 'Anonymous';

      const comment = commentService.resolveComment(commentId, userId, userName);

      if (!comment) {
        const response: ApiResponse<null> = {
          success: false,
          error: 'Comment not found or already resolved',
          message: 'Failed to resolve comment'
        };
        res.status(404).json(response);
        return;
      }

      const response: ApiResponse<Comment> = {
        success: true,
        data: comment
      };

      res.json(response);
    } catch (error) {
      const response: ApiResponse<null> = {
        success: false,
        error: 'Failed to resolve comment',
        message: error instanceof Error ? error.message : 'Unknown error'
      };
      res.status(500).json(response);
    }
  }
);

/**
 * 重新打开评论
 * POST /api/collaboration/comments/:commentId/reopen
 */
router.post(
  '/comments/:commentId/reopen',
  authenticateToken,
  (req: Request, res: Response) => {
    try {
      const { commentId } = req.params;
      const userId = req.user?.id;

      const comment = commentService.reopenComment(commentId, userId);

      if (!comment) {
        const response: ApiResponse<null> = {
          success: false,
          error: 'Comment not found or not resolved',
          message: 'Failed to reopen comment'
        };
        res.status(404).json(response);
        return;
      }

      const response: ApiResponse<Comment> = {
        success: true,
        data: comment
      };

      res.json(response);
    } catch (error) {
      const response: ApiResponse<null> = {
        success: false,
        error: 'Failed to reopen comment',
        message: error instanceof Error ? error.message : 'Unknown error'
      };
      res.status(500).json(response);
    }
  }
);

/**
 * 获取评论统计
 * GET /api/collaboration/documents/:documentId/comments/stats
 */
router.get(
  '/documents/:documentId/comments/stats',
  authenticateToken,
  (req: Request, res: Response) => {
    try {
      const { documentId } = req.params;

      const stats = commentService.getCommentStats(documentId);

      const response: ApiResponse<typeof stats> = {
        success: true,
        data: stats
      };

      res.json(response);
    } catch (error) {
      const response: ApiResponse<null> = {
        success: false,
        error: 'Failed to get comment stats',
        message: error instanceof Error ? error.message : 'Unknown error'
      };
      res.status(500).json(response);
    }
  }
);

/**
 * 导出评论
 * GET /api/collaboration/documents/:documentId/comments/export
 */
router.get(
  '/documents/:documentId/comments/export',
  authenticateToken,
  (req: Request, res: Response) => {
    try {
      const { documentId } = req.params;
      const { format = 'json' } = req.query;

      const exportData = commentService.exportComments(
        documentId,
        format as 'json' | 'markdown'
      );

      if (format === 'markdown') {
        res.setHeader('Content-Type', 'text/markdown');
        res.setHeader(
          'Content-Disposition',
          `attachment; filename="comments-${documentId}.md"`
        );
      } else {
        res.setHeader('Content-Type', 'application/json');
        res.setHeader(
          'Content-Disposition',
          `attachment; filename="comments-${documentId}.json"`
        );
      }

      res.send(exportData);
    } catch (error) {
      const response: ApiResponse<null> = {
        success: false,
        error: 'Failed to export comments',
        message: error instanceof Error ? error.message : 'Unknown error'
      };
      res.status(500).json(response);
    }
  }
);

/**
 * 获取批注
 * GET /api/collaboration/documents/:documentId/annotations
 */
router.get(
  '/documents/:documentId/annotations',
  authenticateToken,
  (req: Request, res: Response) => {
    try {
      const { documentId } = req.params;

      const annotations = commentService.getDocumentAnnotations(documentId);

      const response: ApiResponse<typeof annotations> = {
        success: true,
        data: annotations
      };

      res.json(response);
    } catch (error) {
      const response: ApiResponse<null> = {
        success: false,
        error: 'Failed to get annotations',
        message: error instanceof Error ? error.message : 'Unknown error'
      };
      res.status(500).json(response);
    }
  }
);

/**
 * 创建批注
 * POST /api/collaboration/documents/:documentId/annotations
 */
router.post(
  '/documents/:documentId/annotations',
  authenticateToken,
  (req: Request, res: Response) => {
    try {
      const { documentId } = req.params;
      const { type, color, position, note } = req.body;
      const userId = req.user?.id;

      if (!type || !color || !position) {
        const response: ApiResponse<null> = {
          success: false,
          error: 'Missing required fields',
          message: 'Type, color, and position are required'
        };
        res.status(400).json(response);
        return;
      }

      const annotation = commentService.createAnnotation(
        documentId,
        type,
        color,
        position,
        userId,
        note
      );

      const response: ApiResponse<typeof annotation> = {
        success: true,
        data: annotation
      };

      res.status(201).json(response);
    } catch (error) {
      const response: ApiResponse<null> = {
        success: false,
        error: 'Failed to create annotation',
        message: error instanceof Error ? error.message : 'Unknown error'
      };
      res.status(500).json(response);
    }
  }
);

/**
 * 删除批注
 * DELETE /api/collaboration/annotations/:annotationId
 */
router.delete(
  '/annotations/:annotationId',
  authenticateToken,
  (req: Request, res: Response) => {
    try {
      const { annotationId } = req.params;
      const userId = req.user?.id;

      const success = commentService.deleteAnnotation(annotationId, userId);

      if (!success) {
        const response: ApiResponse<null> = {
          success: false,
          error: 'Annotation not found or permission denied',
          message: 'Failed to delete annotation'
        };
        res.status(404).json(response);
        return;
      }

      const response: ApiResponse<{ message: string }> = {
        success: true,
        data: { message: 'Annotation deleted successfully' }
      };

      res.json(response);
    } catch (error) {
      const response: ApiResponse<null> = {
        success: false,
        error: 'Failed to delete annotation',
        message: error instanceof Error ? error.message : 'Unknown error'
      };
      res.status(500).json(response);
    }
  }
);

export default router;
