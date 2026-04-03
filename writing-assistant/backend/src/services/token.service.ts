import jwt from 'jsonwebtoken';
import { getPrismaClient } from '../models/prisma';
import { CryptoUtils, createLogger } from '../utils';
import { jwtConfig } from '../config';
import { TokenPayload, TokenPair } from '../types';
import { 
  TokenExpiredError, 
  InvalidTokenError,
  SessionExpiredError,
  SessionRevokedError
} from '../utils/errors';

const logger = createLogger('TokenService');
const prisma = getPrismaClient();

/**
 * 令牌服务
 */
export class TokenService {
  /**
   * 生成令牌对
   * @param userId 用户ID
   * @param sessionId 会话ID
   * @param deviceId 设备ID
   * @returns 令牌对
   */
  async generateTokenPair(
    userId: string, 
    sessionId: string, 
    deviceId: string | null
  ): Promise<TokenPair> {
    const jti = CryptoUtils.generateTokenId();
    
    // Access Token 载荷
    const accessPayload: TokenPayload = {
      userId,
      sessionId,
      deviceId,
      type: 'access',
    };
    
    // Refresh Token 载荷
    const refreshPayload: TokenPayload = {
      userId,
      sessionId,
      deviceId,
      type: 'refresh',
    };
    
    // 生成 Access Token
    const accessToken = jwt.sign(accessPayload, jwtConfig.secret, {
      expiresIn: jwtConfig.accessExpiration as jwt.SignOptions['expiresIn'],
      jwtid: jti,
    });
    
    // 生成 Refresh Token
    const refreshToken = jwt.sign(refreshPayload, jwtConfig.refreshSecret, {
      expiresIn: jwtConfig.refreshExpiration as jwt.SignOptions['expiresIn'],
      jwtid: CryptoUtils.generateTokenId(),
    });
    
    // 计算过期时间（秒）
    const accessTokenExpiresIn = jwtConfig.accessExpirationSeconds;
    const refreshTokenExpiresIn = jwtConfig.refreshExpirationSeconds;
    
    // 保存 Refresh Token 到数据库
    const refreshTokenHash = CryptoUtils.hashSHA256(refreshToken);
    const expiresAt = new Date(Date.now() + refreshTokenExpiresIn * 1000);
    
    await prisma.refreshToken.create({
      data: {
        userId,
        deviceId,
        tokenHash: refreshTokenHash,
        expiresAt,
      },
    });
    
    logger.debug(`Token pair generated`, { userId, sessionId, deviceId });
    
    return {
      accessToken,
      refreshToken,
      accessTokenExpiresIn,
      refreshTokenExpiresIn,
    };
  }

  /**
   * 验证 Access Token
   * @param token 令牌
   * @returns 令牌载荷
   */
  verifyAccessToken(token: string): TokenPayload {
    try {
      const payload = jwt.verify(token, jwtConfig.secret) as TokenPayload;
      
      if (payload.type !== 'access') {
        throw new InvalidTokenError('令牌类型错误');
      }
      
      return payload;
    } catch (error) {
      if (error instanceof jwt.TokenExpiredError) {
        throw new TokenExpiredError();
      }
      if (error instanceof jwt.JsonWebTokenError) {
        throw new InvalidTokenError();
      }
      throw error;
    }
  }

  /**
   * 验证 Refresh Token
   * @param token 令牌
   * @returns 令牌载荷
   */
  async verifyRefreshToken(token: string): Promise<TokenPayload> {
    try {
      // 验证 JWT 签名
      const payload = jwt.verify(token, jwtConfig.refreshSecret) as TokenPayload;
      
      if (payload.type !== 'refresh') {
        throw new InvalidTokenError('令牌类型错误');
      }
      
      // 检查数据库中的令牌记录
      const tokenHash = CryptoUtils.hashSHA256(token);
      const storedToken = await prisma.refreshToken.findUnique({
        where: { tokenHash },
      });
      
      if (!storedToken) {
        throw new InvalidTokenError('令牌不存在');
      }
      
      if (storedToken.revokedAt) {
        throw new SessionRevokedError();
      }
      
      if (storedToken.expiresAt < new Date()) {
        throw new TokenExpiredError();
      }
      
      return payload;
    } catch (error) {
      if (error instanceof jwt.TokenExpiredError) {
        throw new TokenExpiredError();
      }
      if (error instanceof jwt.JsonWebTokenError) {
        throw new InvalidTokenError();
      }
      throw error;
    }
  }

  /**
   * 刷新令牌对
   * @param refreshToken 刷新令牌
   * @returns 新令牌对
   */
  async refreshTokenPair(refreshToken: string): Promise<TokenPair> {
    // 验证旧 Refresh Token
    const payload = await this.verifyRefreshToken(refreshToken);
    
    // 检查会话状态
    const session = await prisma.session.findUnique({
      where: { id: payload.sessionId },
    });
    
    if (!session) {
      throw new SessionExpiredError('会话不存在');
    }
    
    if (session.status !== 'ACTIVE') {
      if (session.status === 'EXPIRED') {
        throw new SessionExpiredError();
      }
      throw new SessionRevokedError();
    }
    
    // 撤销旧 Refresh Token
    const tokenHash = CryptoUtils.hashSHA256(refreshToken);
    const newToken = await this.generateTokenPair(
      payload.userId,
      payload.sessionId,
      payload.deviceId
    );
    
    // 更新旧令牌状态为已替换
    await prisma.refreshToken.update({
      where: { tokenHash },
      data: {
        revokedAt: new Date(),
        revokedReason: 'REFRESHED',
        replacedBy: CryptoUtils.hashSHA256(newToken.refreshToken),
      },
    });
    
    logger.info(`Token refreshed`, { 
      userId: payload.userId, 
      sessionId: payload.sessionId 
    });
    
    return newToken;
  }

  /**
   * 撤销 Refresh Token
   * @param token 令牌
   * @param reason 撤销原因
   */
  async revokeRefreshToken(token: string, reason: string = 'USER_LOGOUT'): Promise<void> {
    const tokenHash = CryptoUtils.hashSHA256(token);
    
    await prisma.refreshToken.updateMany({
      where: { tokenHash },
      data: {
        revokedAt: new Date(),
        revokedReason: reason,
      },
    });
    
    logger.info(`Refresh token revoked`, { reason });
  }

  /**
   * 撤销用户的所有 Refresh Token
   * @param userId 用户ID
   * @param reason 撤销原因
   * @param excludeToken 排除的令牌（可选）
   */
  async revokeAllUserTokens(
    userId: string, 
    reason: string = 'SECURITY_ACTION',
    excludeToken?: string
  ): Promise<void> {
    const excludeHash = excludeToken ? CryptoUtils.hashSHA256(excludeToken) : undefined;
    
    await prisma.refreshToken.updateMany({
      where: {
        userId,
        revokedAt: null,
        ...(excludeHash && { tokenHash: { not: excludeHash } }),
      },
      data: {
        revokedAt: new Date(),
        revokedReason: reason,
      },
    });
    
    logger.info(`All user tokens revoked`, { userId, reason });
  }

  /**
   * 撤销设备的所有 Refresh Token
   * @param deviceId 设备ID
   * @param reason 撤销原因
   */
  async revokeDeviceTokens(deviceId: string, reason: string = 'DEVICE_REMOVED'): Promise<void> {
    await prisma.refreshToken.updateMany({
      where: {
        deviceId,
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
        revokedReason: reason,
      },
    });
    
    logger.info(`Device tokens revoked`, { deviceId, reason });
  }

  /**
   * 解码令牌（不验证）
   * @param token 令牌
   * @returns 令牌载荷
   */
  decodeToken(token: string): TokenPayload | null {
    try {
      return jwt.decode(token) as TokenPayload;
    } catch {
      return null;
    }
  }

  /**
   * 获取令牌过期时间
   * @param token 令牌
   * @returns 过期时间戳（秒）
   */
  getTokenExpiration(token: string): number | null {
    try {
      const decoded = jwt.decode(token) as { exp?: number };
      return decoded?.exp || null;
    } catch {
      return null;
    }
  }

  /**
   * 检查令牌是否即将过期
   * @param token 令牌
   * @param thresholdSeconds 阈值（秒）
   * @returns 是否即将过期
   */
  isTokenExpiringSoon(token: string, thresholdSeconds: number = 300): boolean {
    const exp = this.getTokenExpiration(token);
    if (!exp) return true;
    
    const now = Math.floor(Date.now() / 1000);
    return exp - now < thresholdSeconds;
  }

  /**
   * 清理过期的 Refresh Token
   */
  async cleanupExpiredTokens(): Promise<number> {
    const result = await prisma.refreshToken.deleteMany({
      where: {
        expiresAt: {
          lt: new Date(),
        },
      },
    });
    
    logger.info(`Cleaned up ${result.count} expired refresh tokens`);
    return result.count;
  }
}

export const tokenService = new TokenService();
export default tokenService;
