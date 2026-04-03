// 用户相关类型
export interface User {
  id: string;
  email: string | null;
  phone: string | null;
  nickname: string | null;
  avatar: string | null;
  status: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED' | 'DELETED';
  emailVerified: boolean;
  phoneVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
  lastLoginAt: Date | null;
}

// 设备相关类型
export interface Device {
  id: string;
  userId: string;
  deviceType: 'WEB' | 'MOBILE_IOS' | 'MOBILE_ANDROID' | 'DESKTOP_MAC' | 'DESKTOP_WINDOWS' | 'DESKTOP_LINUX' | 'TABLET' | 'UNKNOWN';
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
}

// 会话相关类型
export interface Session {
  id: string;
  userId: string;
  deviceId: string | null;
  ipAddress: string | null;
  userAgent: string | null;
  location: string | null;
  status: 'ACTIVE' | 'EXPIRED' | 'REVOKED' | 'LOGGED_OUT';
  startedAt: Date;
  lastActiveAt: Date;
  expiresAt: Date;
  endedAt: Date | null;
  endedReason: string | null;
}

// JWT令牌相关类型
export interface TokenPayload {
  userId: string;
  sessionId: string;
  deviceId: string | null;
  type: 'access' | 'refresh';
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresIn: number;
  refreshTokenExpiresIn: number;
}

// 登录相关类型
export interface LoginCredentials {
  email?: string;
  phone?: string;
  password?: string;
  code?: string;
  method: 'email_password' | 'phone_code' | 'email_code';
}

export interface LoginResult {
  user: User;
  tokens: TokenPair;
  session: Session;
  device: Device;
}

// 设备信息类型
export interface DeviceInfo {
  deviceType: string;
  deviceName?: string;
  deviceModel?: string;
  os?: string;
  osVersion?: string;
  browser?: string;
  browserVersion?: string;
  fingerprint?: string;
}

// 请求上下文类型
export interface RequestContext {
  userId: string;
  sessionId: string;
  deviceId: string | null;
  ipAddress: string;
  userAgent: string;
}

// API响应类型
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: unknown;
  };
  meta?: {
    timestamp: string;
    requestId: string;
    pagination?: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  };
}

// 验证码相关类型
export interface VerificationCodeRequest {
  identifier: string;
  type: 'email' | 'phone';
  purpose: 'login' | 'register' | 'reset_password' | 'change_email' | 'change_phone' | 'bind_email' | 'bind_phone';
}

export interface VerificationCodeVerify {
  identifier: string;
  code: string;
  type: 'email' | 'phone';
  purpose: 'login' | 'register' | 'reset_password' | 'change_email' | 'change_phone' | 'bind_email' | 'bind_phone';
}

// 注册相关类型
export interface RegisterRequest {
  email?: string;
  phone?: string;
  password?: string;
  code: string;
  nickname?: string;
}

// 密码重置相关类型
export interface PasswordResetRequest {
  identifier: string;
  code: string;
  newPassword: string;
}

// 会话管理类型
export interface SessionListItem extends Session {
  device?: Device;
}

export interface DeviceListItem extends Device {
  sessionCount?: number;
}

// 安全配置类型
export interface SecuritySettings {
  twoFactorEnabled: boolean;
  loginNotifications: boolean;
  trustedDevicesOnly: boolean;
}

// 日志相关类型
export interface LoginAttemptLog {
  id: string;
  identifier: string;
  method: string;
  ipAddress: string;
  userAgent: string | null;
  success: boolean;
  failureReason: string | null;
  createdAt: Date;
}

// ==================== Express扩展类型 ====================

declare global {
  namespace Express {
    interface Request {
      user?: {
        userId: string;
        sessionId: string;
        deviceId: string | null;
      };
    }
  }
}
