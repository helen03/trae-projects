import { getPrismaClient } from '../models/prisma';
import { DeviceUtils, createLogger, CryptoUtils } from '../utils';
import { securityConfig } from '../config';
import { DeviceInfo, Session, Device } from '../types';
import { 
  SessionExpiredError, 
  SessionRevokedError,
  DeviceLimitExceededError,
  NotFoundError
} from '../utils/errors';
import { DeviceType, SessionStatus } from '@prisma/client';

const logger = createLogger('SessionService');
const prisma = getPrismaClient();

/**
 * 会话服务
 */
export class SessionService {
  /**
   * 创建会话
   * @param userId 用户ID
   * @param deviceInfo 设备信息
   * @param ipAddress IP地址
   * @param userAgent 用户代理
   * @returns 会话和设备信息
   */
  async createSession(
    userId: string,
    deviceInfo: DeviceInfo,
    ipAddress: string,
    userAgent: string
  ): Promise<{ session: Session; device: Device }> {
    // 查找或创建设备
    let device = await this.findOrCreateDevice(userId, deviceInfo, ipAddress, userAgent);
    
    // 检查设备限制
    await this.checkDeviceLimit(userId, device.id);
    
    // 计算会话过期时间
    const expiresAt = new Date(Date.now() + securityConfig.sessionTimeout * 1000);
    
    // 创建会话
    const session = await prisma.session.create({
      data: {
        userId,
        deviceId: device.id,
        ipAddress,
        userAgent,
        status: 'ACTIVE',
        expiresAt,
      },
    });
    
    // 更新设备最后登录信息
    await prisma.device.update({
      where: { id: device.id },
      data: {
        lastLoginAt: new Date(),
        lastIpAddress: ipAddress,
        isCurrent: true,
      },
    });
    
    // 将其他设备标记为非当前设备
    await prisma.device.updateMany({
      where: {
        userId,
        id: { not: device.id },
        isCurrent: true,
      },
      data: { isCurrent: false },
    });
    
    logger.info(`Session created`, { userId, sessionId: session.id, deviceId: device.id });
    
    return {
      session: this.mapSession(session),
      device: this.mapDevice(device),
    };
  }

  /**
   * 查找或创建设备
   */
  private async findOrCreateDevice(
    userId: string,
    deviceInfo: DeviceInfo,
    ipAddress: string,
    userAgent: string
  ): Promise<Device> {
    // 生成设备指纹
    const fingerprint = deviceInfo.fingerprint || 
      CryptoUtils.generateDeviceFingerprint(userAgent, ipAddress);
    
    // 查找现有设备
    let device = await prisma.device.findFirst({
      where: {
        userId,
        fingerprint,
      },
    });
    
    if (device) {
      // 更新设备信息
      device = await prisma.device.update({
        where: { id: device.id },
        data: {
          deviceName: deviceInfo.deviceName || DeviceUtils.generateDeviceName(deviceInfo),
          deviceModel: deviceInfo.deviceModel,
          os: deviceInfo.os,
          osVersion: deviceInfo.osVersion,
          browser: deviceInfo.browser,
          browserVersion: deviceInfo.browserVersion,
          lastIpAddress: ipAddress,
          lastLoginAt: new Date(),
        },
      });
    } else {
      // 创建新设备
      device = await prisma.device.create({
        data: {
          userId,
          deviceType: deviceInfo.deviceType as DeviceType || 'UNKNOWN',
          deviceName: deviceInfo.deviceName || DeviceUtils.generateDeviceName(deviceInfo),
          deviceModel: deviceInfo.deviceModel,
          os: deviceInfo.os,
          osVersion: deviceInfo.osVersion,
          browser: deviceInfo.browser,
          browserVersion: deviceInfo.browserVersion,
          fingerprint,
          lastIpAddress: ipAddress,
        },
      });
      
      logger.info(`New device registered`, { userId, deviceId: device.id });
    }
    
    return this.mapDevice(device);
  }

  /**
   * 检查设备数量限制
   */
  private async checkDeviceLimit(userId: string, currentDeviceId: string): Promise<void> {
    const deviceCount = await prisma.device.count({
      where: {
        userId,
        id: { not: currentDeviceId },
      },
    });
    
    if (deviceCount >= securityConfig.maxDevicesPerUser) {
      // 删除最旧的非信任设备
      const oldestDevice = await prisma.device.findFirst({
        where: {
          userId,
          isTrusted: false,
          id: { not: currentDeviceId },
        },
        orderBy: { lastLoginAt: 'asc' },
      });
      
      if (oldestDevice) {
        await this.removeDevice(userId, oldestDevice.id);
        logger.info(`Oldest device removed due to limit`, { userId, deviceId: oldestDevice.id });
      } else {
        throw new DeviceLimitExceededError();
      }
    }
  }

  /**
   * 获取会话信息
   */
  async getSession(sessionId: string): Promise<Session | null> {
    const session = await prisma.session.findUnique({
      where: { id: sessionId },
    });
    
    if (!session) return null;
    
    return this.mapSession(session);
  }

  /**
   * 验证会话状态
   */
  async validateSession(sessionId: string): Promise<Session> {
    const session = await this.getSession(sessionId);
    
    if (!session) {
      throw new SessionExpiredError('会话不存在');
    }
    
    if (session.status === 'EXPIRED' || session.expiresAt < new Date()) {
      throw new SessionExpiredError();
    }
    
    if (session.status === 'REVOKED') {
      throw new SessionRevokedError();
    }
    
    if (session.status === 'LOGGED_OUT') {
      throw new SessionRevokedError('会话已登出');
    }
    
    return session;
  }

  /**
   * 更新会话活动时间
   */
  async updateSessionActivity(sessionId: string): Promise<void> {
    await prisma.session.update({
      where: { id: sessionId },
      data: { lastActiveAt: new Date() },
    });
  }

  /**
   * 结束会话
   */
  async endSession(sessionId: string, reason: string = 'USER_LOGOUT'): Promise<void> {
    await prisma.session.update({
      where: { id: sessionId },
      data: {
        status: 'LOGGED_OUT',
        endedAt: new Date(),
        endedReason: reason,
      },
    });
    
    logger.info(`Session ended`, { sessionId, reason });
  }

  /**
   * 撤销会话
   */
  async revokeSession(sessionId: string, reason: string = 'SECURITY_ACTION'): Promise<void> {
    await prisma.session.update({
      where: { id: sessionId },
      data: {
        status: 'REVOKED',
        endedAt: new Date(),
        endedReason: reason,
      },
    });
    
    logger.info(`Session revoked`, { sessionId, reason });
  }

  /**
   * 获取用户的所有会话
   */
  async getUserSessions(userId: string): Promise<Session[]> {
    const sessions = await prisma.session.findMany({
      where: { userId },
      include: { device: true },
      orderBy: { lastActiveAt: 'desc' },
    });
    
    return sessions.map(s => this.mapSession(s));
  }

  /**
   * 获取用户的活跃会话
   */
  async getActiveSessions(userId: string): Promise<Session[]> {
    const sessions = await prisma.session.findMany({
      where: {
        userId,
        status: 'ACTIVE',
        expiresAt: {
          gt: new Date(),
        },
      },
      include: { device: true },
      orderBy: { lastActiveAt: 'desc' },
    });
    
    return sessions.map(s => this.mapSession(s));
  }

  /**
   * 结束用户的所有其他会话
   */
  async endOtherSessions(userId: string, currentSessionId: string): Promise<void> {
    await prisma.session.updateMany({
      where: {
        userId,
        id: { not: currentSessionId },
        status: 'ACTIVE',
      },
      data: {
        status: 'LOGGED_OUT',
        endedAt: new Date(),
        endedReason: 'LOGOUT_ALL',
      },
    });
    
    logger.info(`All other sessions ended`, { userId, currentSessionId });
  }

  /**
   * 获取用户的所有设备
   */
  async getUserDevices(userId: string): Promise<Device[]> {
    const devices = await prisma.device.findMany({
      where: { userId },
      orderBy: { lastLoginAt: 'desc' },
    });
    
    return devices.map(d => this.mapDevice(d));
  }

  /**
   * 获取设备信息
   */
  async getDevice(deviceId: string): Promise<Device | null> {
    const device = await prisma.device.findUnique({
      where: { id: deviceId },
    });
    
    if (!device) return null;
    
    return this.mapDevice(device);
  }

  /**
   * 更新设备信息
   */
  async updateDevice(
    userId: string, 
    deviceId: string, 
    data: { deviceName?: string; pushToken?: string }
  ): Promise<Device> {
    const device = await prisma.device.findFirst({
      where: { id: deviceId, userId },
    });
    
    if (!device) {
      throw new NotFoundError('设备');
    }
    
    const updated = await prisma.device.update({
      where: { id: deviceId },
      data,
    });
    
    return this.mapDevice(updated);
  }

  /**
   * 设置设备信任状态
   */
  async setDeviceTrust(userId: string, deviceId: string, isTrusted: boolean): Promise<Device> {
    const device = await prisma.device.findFirst({
      where: { id: deviceId, userId },
    });
    
    if (!device) {
      throw new NotFoundError('设备');
    }
    
    const updated = await prisma.device.update({
      where: { id: deviceId },
      data: { isTrusted },
    });
    
    logger.info(`Device trust status updated`, { deviceId, isTrusted });
    
    return this.mapDevice(updated);
  }

  /**
   * 移除设备
   */
  async removeDevice(userId: string, deviceId: string): Promise<void> {
    const device = await prisma.device.findFirst({
      where: { id: deviceId, userId },
    });
    
    if (!device) {
      throw new NotFoundError('设备');
    }
    
    // 结束该设备的所有会话
    await prisma.session.updateMany({
      where: {
        deviceId,
        status: 'ACTIVE',
      },
      data: {
        status: 'REVOKED',
        endedAt: new Date(),
        endedReason: 'DEVICE_REMOVED',
      },
    });
    
    // 删除设备
    await prisma.device.delete({
      where: { id: deviceId },
    });
    
    logger.info(`Device removed`, { userId, deviceId });
  }

  /**
   * 清理过期会话
   */
  async cleanupExpiredSessions(): Promise<number> {
    const result = await prisma.session.updateMany({
      where: {
        status: 'ACTIVE',
        expiresAt: {
          lt: new Date(),
        },
      },
      data: {
        status: 'EXPIRED',
        endedAt: new Date(),
        endedReason: 'EXPIRED',
      },
    });
    
    logger.info(`Cleaned up ${result.count} expired sessions`);
    return result.count;
  }

  /**
   * 映射会话数据
   */
  private mapSession(session: {
    id: string;
    userId: string;
    deviceId: string | null;
    ipAddress: string | null;
    userAgent: string | null;
    location: string | null;
    status: SessionStatus;
    startedAt: Date;
    lastActiveAt: Date;
    expiresAt: Date;
    endedAt: Date | null;
    endedReason: string | null;
  }): Session {
    return {
      id: session.id,
      userId: session.userId,
      deviceId: session.deviceId,
      ipAddress: session.ipAddress,
      userAgent: session.userAgent,
      location: session.location,
      status: session.status as 'ACTIVE' | 'EXPIRED' | 'REVOKED' | 'LOGGED_OUT',
      startedAt: session.startedAt,
      lastActiveAt: session.lastActiveAt,
      expiresAt: session.expiresAt,
      endedAt: session.endedAt,
      endedReason: session.endedReason,
    };
  }

  /**
   * 映射设备数据
   */
  private mapDevice(device: {
    id: string;
    userId: string;
    deviceType: DeviceType;
    deviceName: string | null;
    deviceModel: string | null;
    os: string | null;
    osVersion: string | null;
    browser: string | null;
    browserVersion: string | null;
    fingerprint: string | null;
    pushToken: string | null;
    isTrusted: boolean;
    isCurrent: boolean;
    firstLoginAt: Date;
    lastLoginAt: Date;
    lastIpAddress: string | null;
  }): Device {
    return {
      id: device.id,
      userId: device.userId,
      deviceType: device.deviceType as 'WEB' | 'MOBILE_IOS' | 'MOBILE_ANDROID' | 'DESKTOP_MAC' | 'DESKTOP_WINDOWS' | 'DESKTOP_LINUX' | 'TABLET' | 'UNKNOWN',
      deviceName: device.deviceName,
      deviceModel: device.deviceModel,
      os: device.os,
      osVersion: device.osVersion,
      browser: device.browser,
      browserVersion: device.browserVersion,
      fingerprint: device.fingerprint,
      pushToken: device.pushToken,
      isTrusted: device.isTrusted,
      isCurrent: device.isCurrent,
      firstLoginAt: device.firstLoginAt,
      lastLoginAt: device.lastLoginAt,
      lastIpAddress: device.lastIpAddress,
    };
  }
}

export const sessionService = new SessionService();
export default sessionService;
