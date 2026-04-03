import { Request, Response } from 'express';
import { sessionService, tokenService } from '../services';
import { sendSuccess, DeviceUtils } from '../utils';

/**
 * 设备控制器
 */
export class DeviceController {
  /**
   * 获取用户的所有设备
   */
  async getUserDevices(req: Request, res: Response): Promise<void> {
    const { userId } = req.context!;

    const devices = await sessionService.getUserDevices(userId);

    // 添加设备类型标签
    const devicesWithLabels = devices.map(device => ({
      ...device,
      deviceTypeLabel: DeviceUtils.getDeviceTypeLabel(device.deviceType),
    }));

    sendSuccess(res, { devices: devicesWithLabels });
  }

  /**
   * 获取当前设备信息
   */
  async getCurrentDevice(req: Request, res: Response): Promise<void> {
    const { deviceId } = req.context!;

    if (!deviceId) {
      throw new Error('当前会话没有关联设备');
    }

    const device = await sessionService.getDevice(deviceId);

    if (!device) {
      throw new Error('设备不存在');
    }

    sendSuccess(res, {
      device: {
        ...device,
        deviceTypeLabel: DeviceUtils.getDeviceTypeLabel(device.deviceType),
      },
    });
  }

  /**
   * 更新设备信息
   */
  async updateDevice(req: Request, res: Response): Promise<void> {
    const { userId } = req.context!;
    const { deviceId } = req.params;
    const { deviceName, pushToken } = req.body;

    const device = await sessionService.updateDevice(userId, deviceId, {
      deviceName,
      pushToken,
    });

    sendSuccess(res, {
      device: {
        ...device,
        deviceTypeLabel: DeviceUtils.getDeviceTypeLabel(device.deviceType),
      },
    });
  }

  /**
   * 设置设备信任状态
   */
  async setDeviceTrust(req: Request, res: Response): Promise<void> {
    const { userId } = req.context!;
    const { deviceId } = req.params;
    const { isTrusted } = req.body;

    const device = await sessionService.setDeviceTrust(userId, deviceId, isTrusted);

    sendSuccess(res, {
      message: isTrusted ? '设备已标记为信任' : '设备已取消信任',
      device: {
        ...device,
        deviceTypeLabel: DeviceUtils.getDeviceTypeLabel(device.deviceType),
      },
    });
  }

  /**
   * 移除设备
   */
  async removeDevice(req: Request, res: Response): Promise<void> {
    const { userId } = req.context!;
    const { deviceId } = req.params;

    // 撤销该设备的所有令牌
    await tokenService.revokeDeviceTokens(deviceId, 'DEVICE_REMOVED');

    // 移除设备
    await sessionService.removeDevice(userId, deviceId);

    sendSuccess(res, { message: '设备已移除' });
  }
}

export const deviceController = new DeviceController();
export default deviceController;
