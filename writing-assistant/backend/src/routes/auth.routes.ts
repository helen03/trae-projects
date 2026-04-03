import { Router } from 'express';
import { authController } from '../controllers';
import {
  authMiddleware,
  refreshTokenMiddleware,
  asyncHandler,
  loginRateLimit,
  verificationRateLimit,
  loginValidation,
  registerValidation,
  sendCodeValidation,
  verifyCodeValidation,
  refreshTokenValidation,
  changePasswordValidation,
  resetPasswordValidation,
  updateUserValidation,
  handleValidationErrors,
} from '../middleware';

const router = Router();

/**
 * @route   POST /api/v1/auth/login
 * @desc    用户登录
 * @access  Public
 */
router.post(
  '/login',
  loginRateLimit,
  loginValidation,
  handleValidationErrors,
  asyncHandler(authController.login.bind(authController))
);

/**
 * @route   POST /api/v1/auth/register
 * @desc    用户注册
 * @access  Public
 */
router.post(
  '/register',
  registerValidation,
  handleValidationErrors,
  asyncHandler(authController.register.bind(authController))
);

/**
 * @route   POST /api/v1/auth/verification/send
 * @desc    发送验证码
 * @access  Public
 */
router.post(
  '/verification/send',
  verificationRateLimit,
  sendCodeValidation,
  handleValidationErrors,
  asyncHandler(authController.sendVerificationCode.bind(authController))
);

/**
 * @route   POST /api/v1/auth/verification/verify
 * @desc    验证验证码
 * @access  Public
 */
router.post(
  '/verification/verify',
  verifyCodeValidation,
  handleValidationErrors,
  asyncHandler(authController.verifyCode.bind(authController))
);

/**
 * @route   POST /api/v1/auth/refresh
 * @desc    刷新访问令牌
 * @access  Public
 */
router.post(
  '/refresh',
  refreshTokenValidation,
  handleValidationErrors,
  refreshTokenMiddleware,
  asyncHandler(authController.refreshToken.bind(authController))
);

/**
 * @route   POST /api/v1/auth/logout
 * @desc    用户登出
 * @access  Private
 */
router.post(
  '/logout',
  authMiddleware,
  asyncHandler(authController.logout.bind(authController))
);

/**
 * @route   POST /api/v1/auth/logout-all
 * @desc    从所有设备登出
 * @access  Private
 */
router.post(
  '/logout-all',
  authMiddleware,
  asyncHandler(authController.logoutAllDevices.bind(authController))
);

/**
 * @route   GET /api/v1/auth/me
 * @desc    获取当前用户信息
 * @access  Private
 */
router.get(
  '/me',
  authMiddleware,
  asyncHandler(authController.getCurrentUser.bind(authController))
);

/**
 * @route   PATCH /api/v1/auth/me
 * @desc    更新当前用户信息
 * @access  Private
 */
router.patch(
  '/me',
  authMiddleware,
  updateUserValidation,
  handleValidationErrors,
  asyncHandler(authController.updateUser.bind(authController))
);

/**
 * @route   POST /api/v1/auth/change-password
 * @desc    修改密码
 * @access  Private
 */
router.post(
  '/change-password',
  authMiddleware,
  changePasswordValidation,
  handleValidationErrors,
  asyncHandler(authController.changePassword.bind(authController))
);

/**
 * @route   POST /api/v1/auth/reset-password
 * @desc    重置密码
 * @access  Public
 */
router.post(
  '/reset-password',
  resetPasswordValidation,
  handleValidationErrors,
  asyncHandler(authController.resetPassword.bind(authController))
);

export default router;
