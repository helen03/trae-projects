import crypto from 'crypto';
import bcrypt from 'bcrypt';

/**
 * 加密工具类
 */
export class CryptoUtils {
  /**
   * 生成随机字符串
   * @param length 长度
   * @returns 随机字符串
   */
  static generateRandomString(length: number = 32): string {
    return crypto.randomBytes(length).toString('hex').slice(0, length);
  }

  /**
   * 生成随机数字验证码
   * @param length 长度
   * @returns 随机数字字符串
   */
  static generateNumericCode(length: number = 6): string {
    const min = Math.pow(10, length - 1);
    const max = Math.pow(10, length) - 1;
    return Math.floor(Math.random() * (max - min + 1) + min).toString();
  }

  /**
   * 生成UUID
   * @returns UUID字符串
   */
  static generateUUID(): string {
    return crypto.randomUUID();
  }

  /**
   * 哈希字符串（SHA-256）
   * @param data 原始数据
   * @returns 哈希值
   */
  static hashSHA256(data: string): string {
    return crypto.createHash('sha256').update(data).digest('hex');
  }

  /**
   * 使用bcrypt哈希
   * @param data 原始数据
   * @param rounds 轮数
   * @returns 哈希值
   */
  static async hashBcrypt(data: string, rounds: number = 10): Promise<string> {
    const salt = await bcrypt.genSalt(rounds);
    return bcrypt.hash(data, salt);
  }

  /**
   * 验证bcrypt哈希
   * @param data 原始数据
   * @param hash 哈希值
   * @returns 是否匹配
   */
  static async verifyBcrypt(data: string, hash: string): Promise<boolean> {
    return bcrypt.compare(data, hash);
  }

  /**
   * 生成设备指纹
   * @param userAgent 用户代理
   * @param ipAddress IP地址
   * @returns 设备指纹
   */
  static generateDeviceFingerprint(userAgent: string, ipAddress: string): string {
    const data = `${userAgent}:${ipAddress}`;
    return this.hashSHA256(data).slice(0, 32);
  }

  /**
   * 生成JWT ID
   * @returns JWT ID
   */
  static generateTokenId(): string {
    return crypto.randomBytes(16).toString('hex');
  }

  /**
   * 生成安全随机令牌
   * @returns 安全令牌
   */
  static generateSecureToken(): string {
    return crypto.randomBytes(32).toString('base64url');
  }

  /**
   * 加密敏感数据（AES-256-GCM）
   * @param data 原始数据
   * @param key 密钥
   * @returns 加密后的数据
   */
  static encrypt(data: string, key: string): { encrypted: string; iv: string; tag: string } {
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv('aes-256-gcm', Buffer.from(key, 'hex'), iv);
    
    let encrypted = cipher.update(data, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    
    const tag = cipher.getAuthTag();
    
    return {
      encrypted,
      iv: iv.toString('hex'),
      tag: tag.toString('hex'),
    };
  }

  /**
   * 解密敏感数据
   * @param encrypted 加密数据
   * @param key 密钥
   * @param iv 初始化向量
   * @param tag 认证标签
   * @returns 解密后的数据
   */
  static decrypt(encrypted: string, key: string, iv: string, tag: string): string {
    const decipher = crypto.createDecipheriv(
      'aes-256-gcm',
      Buffer.from(key, 'hex'),
      Buffer.from(iv, 'hex')
    );
    
    decipher.setAuthTag(Buffer.from(tag, 'hex'));
    
    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    
    return decrypted;
  }
}

export default CryptoUtils;
