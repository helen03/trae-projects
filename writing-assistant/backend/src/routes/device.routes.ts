import { Router } from 'express';
import { deviceController } from '../controllers';
import {
  authMiddleware,
  asyncHandler,
  updateDeviceValidation,
  handleValidationErrors,
} from '../middleware';

const router = Router();

/**
 * @route   GET /api/v1/devices
 * @desc    获取用户的所有设备
 * @access  Private
 */
router.get(
  '/',
  authMiddleware,
  asyncHandler(deviceController.getUserDevices.bind(deviceController))
);

/**
 * @route   GET /api/v1/devices/current
 * @desc    获取当前设备信息
 * @access  Private
 */
router.get(
  '/current',
  authMiddleware,
  asyncHandler(deviceController.getCurrentDevice.bind(deviceController))
);

/**
 * @route   PATCH /api/v1/devices/:deviceId
 * @desc    更新设备信息
 * @access  Private
 */
router.patch(
  '/:deviceId',
  authMiddleware,
  updateDeviceValidation,
  handleValidationErrors,
  asyncHandler(deviceController.updateDevice.bind(deviceController))
);

/**
 * @route   POST /api/v1/devices/:deviceId/trust
 * @desc    设置设备信任状态
 * @access  Private
 */
router.post(
  '/:deviceId/trust',
  authMiddleware,
  asyncHandler(deviceController.setDeviceTrust.bind(deviceController))
);

/**
 * @route   DELETE /api/v1/devices/:deviceId
 * @desc    移除设备
 * @access  Private
 */
router.delete(
  '/:deviceId',
  authMiddleware,
  asyncHandler(deviceController.removeDevice.bind(deviceController))
);

export default router;
