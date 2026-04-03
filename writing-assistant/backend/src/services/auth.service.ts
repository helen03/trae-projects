import { getPrismaClient } from '../models/prisma';
import { 
  PasswordUtils, 
  createLogger, 
  DeviceUtils,
  CryptoUtils 
} from '../utils';
import { securityConfig } from '../config';
import { 
  LoginCredentials, 
  LoginResult, 
  RegisterRequest,
  DeviceInfo,
  User
} from '../types';
import { 
  AuthenticationError,
  InvalidCredentialsError,
  AccountLockedError,
  AccountSuspendedError,
  ConflictError,
  ValidationError,
  NotFoundError
} from '../utils/errors';
import { verificationService } from './verification.service';
import { tokenService } from './token.service';
import { sessionService } from './session.service';

const logger = createLogger('AuthService');
const prisma = getPrismaClient();

/**
 * 认证服务
 */
export class AuthService {
  /**
   * 邮箱+密码登录
   */
  async loginWithEmailPassword(
    email: string,
    password: string,
    deviceInfo: DeviceInfo,
    ipAddress: string,
    userAgent: string
  ): Promise<LoginResult> {
    // 查找用户
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (!user) {
      await this.recordLoginAttempt(null, email, 'EMAIL_PASSWORD', ipAddress, userAgent, false, 'USER_NOT_FOUND');
      throw new InvalidCredentialsError();
    }

    // 检查账户状态
    this.checkUserStatus(user.status as 'ACTIVE' | 'INACTIVE' | 'SUSPENDED' | 'DELETED');

    // 检查登录锁定
    await this.checkLoginLockout(user.id, ipAddress);

    // 验证密码
    if (!user.passwordHash) {
      await this.recordLoginAttempt(user.id, email, 'EMAIL_PASSWORD', ipAddress, userAgent, false, 'NO_PASSWORD_SET');
      throw new InvalidCredentialsError('该账户未设置密码，请使用验证码登录');
    }

    const isPasswordValid = await PasswordUtils.verify(password, user.passwordHash);

    if (!isPasswordValid) {
      await this.recordLoginAttempt(user.id, email, 'EMAIL_PASSWORD', ipAddress, userAgent, false, 'INVALID_PASSWORD');
      throw new InvalidCredentialsError();
    }

    // 记录成功登录
    await this.recordLoginAttempt(user.id, email, 'EMAIL_PASSWORD', ipAddress, userAgent, true);

    // 创建会话
    const { session, device } = await sessionService.createSession(
      user.id,
      deviceInfo,
      ipAddress,
      userAgent
    );

    // 生成令牌
    const tokens = await tokenService.generateTokenPair(user.id, session.id, device.id);

    // 更新最后登录时间
    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    logger.info(`User logged in with email/password`, { userId: user.id, sessionId: session.id });

    return {
      user: this.mapUser(user),
      tokens,
      session,
      device,
    };
  }

  /**
   * 手机号+验证码登录
   */
  async loginWithPhoneCode(
    phone: string,
    code: string,
    deviceInfo: DeviceInfo,
    ipAddress: string,
    userAgent: string
  ): Promise<LoginResult> {
    // 验证验证码
    await verificationService.verifyCode({
      identifier: phone,
      code,
      type: 'phone',
      purpose: 'login',
    });

    // 查找或创建用户
    let user = await prisma.user.findUnique({
      where: { phone },
    });

    if (!user) {
      // 自动注册新用户
      user = await prisma.user.create({
        data: {
          phone,
          phoneVerified: true,
          nickname: `用户${phone.slice(-4)}`,
        },
      });
      logger.info(`New user registered via phone`, { userId: user.id, phone });
    } else {
      // 检查账户状态
      this.checkUserStatus(user.status as 'ACTIVE' | 'INACTIVE' | 'SUSPENDED' | 'DELETED');
    }

    // 记录成功登录
    await this.recordLoginAttempt(user.id, phone, 'PHONE_CODE', ipAddress, userAgent, true);

    // 创建会话
    const { session, device } = await sessionService.createSession(
      user.id,
      deviceInfo,
      ipAddress,
      userAgent
    );

    // 生成令牌
    const tokens = await tokenService.generateTokenPair(user.id, session.id, device.id);

    // 更新最后登录时间
    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    logger.info(`User logged in with phone code`, { userId: user.id, sessionId: session.id });

    return {
      user: this.mapUser(user),
      tokens,
      session,
      device,
    };
  }

  /**
   * 邮箱+验证码登录
   */
  async loginWithEmailCode(
    email: string,
    code: string,
    deviceInfo: DeviceInfo,
    ipAddress: string,
    userAgent: string
  ): Promise<LoginResult> {
    // 验证验证码
    await verificationService.verifyCode({
      identifier: email,
      code,
      type: 'email',
      purpose: 'login',
    });

    // 查找或创建用户
    let user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (!user) {
      // 自动注册新用户
      user = await prisma.user.create({
        data: {
          email: email.toLowerCase(),
          emailVerified: true,
          nickname: email.split('@')[0],
        },
      });
      logger.info(`New user registered via email`, { userId: user.id, email });
    } else {
      // 检查账户状态
      this.checkUserStatus(user.status as 'ACTIVE' | 'INACTIVE' | 'SUSPENDED' | 'DELETED');
    }

    // 记录成功登录
    await this.recordLoginAttempt(user.id, email, 'EMAIL_CODE', ipAddress, userAgent, true);

    // 创建会话
    const { session, device } = await sessionService.createSession(
      user.id,
      deviceInfo,
      ipAddress,
      userAgent
    );

    // 生成令牌
    const tokens = await tokenService.generateTokenPair(user.id, session.id, device.id);

    // 更新最后登录时间
    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    logger.info(`User logged in with email code`, { userId: user.id, sessionId: session.id });

    return {
      user: this.mapUser(user),
      tokens,
      session,
      device,
    };
  }

  /**
   * 用户注册
   */
  async register(
    data: RegisterRequest,
    deviceInfo: DeviceInfo,
    ipAddress: string,
    userAgent: string
  ): Promise<LoginResult> {
    const { email, phone, password, code, nickname } = data;

    // 验证至少提供一种联系方式
    if (!email && !phone) {
      throw new ValidationError('请提供邮箱或手机号');
    }

    // 验证验证码
    if (email) {
      await verificationService.verifyCode({
        identifier: email,
        code,
        type: 'email',
        purpose: 'register',
      });
    } else if (phone) {
      await verificationService.verifyCode({
        identifier: phone,
        code,
        type: 'phone',
        purpose: 'register',
      });
    }

    // 检查邮箱是否已存在
    if (email) {
      const existingEmail = await prisma.user.findUnique({
        where: { email: email.toLowerCase() },
      });
      if (existingEmail) {
        throw new ConflictError('该邮箱已被注册');
      }
    }

    // 检查手机号是否已存在
    if (phone) {
      const existingPhone = await prisma.user.findUnique({
        where: { phone },
      });
      if (existingPhone) {
        throw new ConflictError('该手机号已被注册');
      }
    }

    // 验证密码强度
    if (password) {
      const strengthCheck = PasswordUtils.validateStrength(password);
      if (!strengthCheck.valid) {
        throw new ValidationError('密码强度不足', strengthCheck.errors);
      }
    }

    // 创建用户
    const user = await prisma.user.create({
      data: {
        email: email ? email.toLowerCase() : null,
        phone: phone || null,
        passwordHash: password ? await PasswordUtils.hash(password) : null,
        emailVerified: !!email,
        phoneVerified: !!phone,
        nickname: nickname || (email ? email.split('@')[0] : `用户${phone?.slice(-4)}`),
      },
    });

    logger.info(`User registered`, { userId: user.id, email, phone });

    // 创建会话
    const { session, device } = await sessionService.createSession(
      user.id,
      deviceInfo,
      ipAddress,
      userAgent
    );

    // 生成令牌
    const tokens = await tokenService.generateTokenPair(user.id, session.id, device.id);

    return {
      user: this.mapUser(user),
      tokens,
      session,
      device,
    };
  }

  /**
   * 登出
   */
  async logout(userId: string, sessionId: string, refreshToken?: string): Promise<void> {
    // 结束会话
    await sessionService.endSession(sessionId);

    // 撤销刷新令牌
    if (refreshToken) {
      await tokenService.revokeRefreshToken(refreshToken, 'USER_LOGOUT');
    }

    logger.info(`User logged out`, { userId, sessionId });
  }

  /**
   * 登出所有设备
   */
  async logoutAllDevices(userId: string, currentSessionId: string, currentRefreshToken?: string): Promise<void> {
    // 结束所有其他会话
    await sessionService.endOtherSessions(userId, currentSessionId);

    // 撤销所有其他刷新令牌
    await tokenService.revokeAllUserTokens(userId, 'LOGOUT_ALL', currentRefreshToken);

    logger.info(`User logged out from all devices`, { userId, currentSessionId });
  }

  /**
   * 修改密码
   */
  async changePassword(
    userId: string,
    oldPassword: string,
    newPassword: string
  ): Promise<void> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundError('用户');
    }

    // 验证旧密码
    if (user.passwordHash) {
      const isValid = await PasswordUtils.verify(oldPassword, user.passwordHash);
      if (!isValid) {
        throw new InvalidCredentialsError('当前密码错误');
      }
    }

    // 验证新密码强度
    const strengthCheck = PasswordUtils.validateStrength(newPassword);
    if (!strengthCheck.valid) {
      throw new ValidationError('新密码强度不足', strengthCheck.errors);
    }

    // 更新密码
    const newPasswordHash = await PasswordUtils.hash(newPassword);
    await prisma.user.update({
      where: { id: userId },
      data: { passwordHash: newPasswordHash },
    });

    // 撤销所有令牌（除当前会话外）
    await tokenService.revokeAllUserTokens(userId, 'PASSWORD_CHANGED');

    logger.info(`Password changed`, { userId });
  }

  /**
   * 重置密码
   */
  async resetPassword(
    identifier: string,
    code: string,
    newPassword: string,
    type: 'email' | 'phone'
  ): Promise<void> {
    // 验证验证码
    await verificationService.verifyCode({
      identifier,
      code,
      type,
      purpose: 'reset_password',
    });

    // 查找用户
    const user = await prisma.user.findUnique({
      where: type === 'email' 
        ? { email: identifier.toLowerCase() }
        : { phone: identifier },
    });

    if (!user) {
      throw new NotFoundError('用户');
    }

    // 验证新密码强度
    const strengthCheck = PasswordUtils.validateStrength(newPassword);
    if (!strengthCheck.valid) {
      throw new ValidationError('密码强度不足', strengthCheck.errors);
    }

    // 更新密码
    const newPasswordHash = await PasswordUtils.hash(newPassword);
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash: newPasswordHash },
    });

    // 撤销所有令牌
    await tokenService.revokeAllUserTokens(user.id, 'PASSWORD_RESET');

    // 结束所有会话
    const sessions = await sessionService.getActiveSessions(user.id);
    for (const session of sessions) {
      await sessionService.endSession(session.id, 'PASSWORD_RESET');
    }

    logger.info(`Password reset`, { userId: user.id });
  }

  /**
   * 获取当前用户信息
   */
  async getCurrentUser(userId: string): Promise<User> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundError('用户');
    }

    return this.mapUser(user);
  }

  /**
   * 更新用户信息
   */
  async updateUser(userId: string, data: { nickname?: string; avatar?: string }): Promise<User> {
    const user = await prisma.user.update({
      where: { id: userId },
      data,
    });

    return this.mapUser(user);
  }

  /**
   * 检查用户状态
   */
  private checkUserStatus(status: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED' | 'DELETED'): void {
    switch (status) {
      case 'SUSPENDED':
        throw new AccountSuspendedError();
      case 'DELETED':
        throw new AuthenticationError('账户已被删除');
      case 'INACTIVE':
        throw new AuthenticationError('账户未激活');
      case 'ACTIVE':
      default:
        return;
    }
  }

  /**
   * 检查登录锁定
   */
  private async checkLoginLockout(userId: string, ipAddress: string): Promise<void> {
    const lockoutDuration = securityConfig.lockoutDuration * 1000;
    const lockoutEnd = new Date(Date.now() - lockoutDuration);

    // 检查失败登录次数
    const failedAttempts = await prisma.loginAttempt.count({
      where: {
        userId,
        success: false,
        createdAt: {
          gte: lockoutEnd,
        },
      },
    });

    if (failedAttempts >= securityConfig.maxLoginAttempts) {
      throw new AccountLockedError(`账户已锁定，请${Math.ceil(securityConfig.lockoutDuration / 60)}分钟后重试`);
    }

    // 检查IP锁定
    const ipFailedAttempts = await prisma.loginAttempt.count({
      where: {
        ipAddress,
        success: false,
        createdAt: {
          gte: lockoutEnd,
        },
      },
    });

    if (ipFailedAttempts >= securityConfig.maxLoginAttempts * 2) {
      throw new AccountLockedError('该IP登录失败次数过多，请稍后再试');
    }
  }

  /**
   * 记录登录尝试
   */
  private async recordLoginAttempt(
    userId: string | null,
    identifier: string,
    method: string,
    ipAddress: string,
    userAgent: string,
    success: boolean,
    failureReason?: string
  ): Promise<void> {
    await prisma.loginAttempt.create({
      data: {
        userId,
        identifier,
        method: method as 'EMAIL_PASSWORD' | 'PHONE_CODE' | 'EMAIL_CODE' | 'OAUTH_GOOGLE' | 'OAUTH_GITHUB' | 'OAUTH_WECHAT' | 'REFRESH_TOKEN',
        ipAddress,
        userAgent,
        success,
        failureReason,
      },
    });
  }

  /**
   * 映射用户数据
   */
  private mapUser(user: {
    id: string;
    email: string | null;
    phone: string | null;
    nickname: string | null;
    avatar: string | null;
    status: string;
    emailVerified: boolean;
    phoneVerified: boolean;
    createdAt: Date;
    updatedAt: Date;
    lastLoginAt: Date | null;
  }): User {
    return {
      id: user.id,
      email: user.email,
      phone: user.phone,
      nickname: user.nickname,
      avatar: user.avatar,
      status: user.status as 'ACTIVE' | 'INACTIVE' | 'SUSPENDED' | 'DELETED',
      emailVerified: user.emailVerified,
      phoneVerified: user.phoneVerified,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      lastLoginAt: user.lastLoginAt,
    };
  }
}

export const authService = new AuthService();
export default authService;
