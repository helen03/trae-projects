import { Request, Response } from 'express';
import { authService, verificationService, tokenService } from '../services';
import { DeviceUtils, sendSuccess, createLogger } from '../utils';
import { DeviceInfo } from '../types';

const logger = createLogger('AuthController');

/**
 * 获取客户端IP
 */
function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string') {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || 'unknown';
}

/**
 * 获取设备信息
 */
function getDeviceInfo(req: Request): DeviceInfo {
  const userAgent = req.headers['user-agent'] || '';
  const deviceInfo = DeviceUtils.parseUserAgent(userAgent);
  
  return {
    ...deviceInfo,
    fingerprint: req.body.deviceFingerprint || req.headers['x-device-fingerprint'] as string,
  };
}

/**
 * 认证控制器
 */
export class AuthController {
  /**
   * 用户登录
   */
  async login(req: Request, res: Response): Promise<void> {
    const { method, email, phone, password, code } = req.body;
    const ipAddress = getClientIp(req);
    const userAgent = req.headers['user-agent'] || '';
    const deviceInfo = getDeviceInfo(req);

    let result;

    switch (method) {
      case 'email_password':
        result = await authService.loginWithEmailPassword(
          email,
          password,
          deviceInfo,
          ipAddress,
          userAgent
        );
        break;

      case 'phone_code':
        result = await authService.loginWithPhoneCode(
          phone,
          code,
          deviceInfo,
          ipAddress,
          userAgent
        );
        break;

      case 'email_code':
        result = await authService.loginWithEmailCode(
          email,
          code,
          deviceInfo,
          ipAddress,
          userAgent
        );
        break;

      default:
        throw new Error('无效的登录方式');
    }

    sendSuccess(res, {
      user: result.user,
      tokens: result.tokens,
      session: result.session,
      device: result.device,
    });
  }

  /**
   * 用户注册
   */
  async register(req: Request, res: Response): Promise<void> {
    const { email, phone, password, code, nickname } = req.body;
    const ipAddress = getClientIp(req);
    const userAgent = req.headers['user-agent'] || '';
    const deviceInfo = getDeviceInfo(req);

    const result = await authService.register(
      { email, phone, password, code, nickname },
      deviceInfo,
      ipAddress,
      userAgent
    );

    sendSuccess(res, {
      user: result.user,
      tokens: result.tokens,
      session: result.session,
      device: result.device,
    }, 201);
  }

  /**
   * 发送验证码
   */
  async sendVerificationCode(req: Request, res: Response): Promise<void> {
    const { identifier, type, purpose } = req.body;
    const ipAddress = getClientIp(req);

    await verificationService.sendCode(
      { identifier, type, purpose },
      ipAddress
    );

    sendSuccess(res, {
      message: '验证码已发送',
      expiresIn: type === 'phone' ? 300 : 600, // 5分钟或10分钟
    });
  }

  /**
   * 验证验证码
   */
  async verifyCode(req: Request, res: Response): Promise<void> {
    const { identifier, code, type, purpose } = req.body;

    const isValid = await verificationService.verifyCode({
      identifier,
      code,
      type,
      purpose,
    });

    sendSuccess(res, { valid: isValid });
  }

  /**
   * 刷新令牌
   */
  async refreshToken(req: Request, res: Response): Promise<void> {
    const { refreshToken } = req.body;

    const tokens = await tokenService.refreshTokenPair(refreshToken);

    sendSuccess(res, { tokens });
  }

  /**
   * 用户登出
   */
  async logout(req: Request, res: Response): Promise<void> {
    const { refreshToken } = req.body;
    const { userId, sessionId } = req.context!;

    await authService.logout(userId, sessionId, refreshToken);

    sendSuccess(res, { message: '登出成功' });
  }

  /**
   * 登出所有设备
   */
  async logoutAllDevices(req: Request, res: Response): Promise<void> {
    const { refreshToken } = req.body;
    const { userId, sessionId } = req.context!;

    await authService.logoutAllDevices(userId, sessionId, refreshToken);

    sendSuccess(res, { message: '已从所有设备登出' });
  }

  /**
   * 获取当前用户信息
   */
  async getCurrentUser(req: Request, res: Response): Promise<void> {
    const { userId } = req.context!;

    const user = await authService.getCurrentUser(userId);

    sendSuccess(res, { user });
  }

  /**
   * 更新用户信息
   */
  async updateUser(req: Request, res: Response): Promise<void> {
    const { userId } = req.context!;
    const { nickname, avatar } = req.body;

    const user = await authService.updateUser(userId, { nickname, avatar });

    sendSuccess(res, { user });
  }

  /**
   * 修改密码
   */
  async changePassword(req: Request, res: Response): Promise<void> {
    const { userId } = req.context!;
    const { oldPassword, newPassword } = req.body;

    await authService.changePassword(userId, oldPassword, newPassword);

    sendSuccess(res, { message: '密码修改成功' });
  }

  /**
   * 重置密码
   */
  async resetPassword(req: Request, res: Response): Promise<void> {
    const { identifier, code, newPassword, type } = req.body;

    await authService.resetPassword(identifier, code, newPassword, type);

    sendSuccess(res, { message: '密码重置成功' });
  }
}

export const authController = new AuthController();
export default authController;
