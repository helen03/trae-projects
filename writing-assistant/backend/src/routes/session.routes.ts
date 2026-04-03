import { Router } from 'express';
import { sessionController } from '../controllers';
import {
  authMiddleware,
  asyncHandler,
} from '../middleware';

const router = Router();

/**
 * @route   GET /api/v1/sessions
 * @desc    获取当前用户的所有会话
 * @access  Private
 */
router.get(
  '/',
  authMiddleware,
  asyncHandler(sessionController.getUserSessions.bind(sessionController))
);

/**
 * @route   GET /api/v1/sessions/active
 * @desc    获取当前用户的活跃会话
 * @access  Private
 */
router.get(
  '/active',
  authMiddleware,
  asyncHandler(sessionController.getActiveSessions.bind(sessionController))
);

/**
 * @route   GET /api/v1/sessions/current
 * @desc    获取当前会话信息
 * @access  Private
 */
router.get(
  '/current',
  authMiddleware,
  asyncHandler(sessionController.getCurrentSession.bind(sessionController))
);

/**
 * @route   DELETE /api/v1/sessions/:sessionId
 * @desc    结束指定会话
 * @access  Private
 */
router.delete(
  '/:sessionId',
  authMiddleware,
  asyncHandler(sessionController.endSession.bind(sessionController))
);

/**
 * @route   DELETE /api/v1/sessions
 * @desc    结束所有其他会话
 * @access  Private
 */
router.delete(
  '/',
  authMiddleware,
  asyncHandler(sessionController.endOtherSessions.bind(sessionController))
);

export default router;
