import bcrypt from 'bcrypt';
import { passwordConfig } from '../config';
import { createLogger } from './logger';

const logger = createLogger('PasswordUtils');

/**
 * 密码工具类
 */
export class PasswordUtils {
  /**
   * 哈希密码
   * @param password 原始密码
   * @returns 哈希后的密码
   */
  static async hash(password: string): Promise<string> {
    try {
      const salt = await bcrypt.genSalt(passwordConfig.bcryptRounds);
      const hash = await bcrypt.hash(password, salt);
      return hash;
    } catch (error) {
      logger.error('Failed to hash password', { error });
      throw new Error('Password hashing failed');
    }
  }

  /**
   * 验证密码
   * @param password 原始密码
   * @param hash 哈希后的密码
   * @returns 是否匹配
   */
  static async verify(password: string, hash: string): Promise<boolean> {
    try {
      return await bcrypt.compare(password, hash);
    } catch (error) {
      logger.error('Failed to verify password', { error });
      return false;
    }
  }

  /**
   * 验证密码强度
   * @param password 密码
   * @returns 验证结果
   */
  static validateStrength(password: string): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    // 检查长度
    if (password.length < passwordConfig.minLength) {
      errors.push(`密码长度至少为 ${passwordConfig.minLength} 个字符`);
    }
    if (password.length > passwordConfig.maxLength) {
      errors.push(`密码长度不能超过 ${passwordConfig.maxLength} 个字符`);
    }

    // 检查大写字母
    if (passwordConfig.requireUppercase && !/[A-Z]/.test(password)) {
      errors.push('密码必须包含至少一个大写字母');
    }

    // 检查小写字母
    if (passwordConfig.requireLowercase && !/[a-z]/.test(password)) {
      errors.push('密码必须包含至少一个小写字母');
    }

    // 检查数字
    if (passwordConfig.requireNumbers && !/\d/.test(password)) {
      errors.push('密码必须包含至少一个数字');
    }

    // 检查特殊字符
    if (passwordConfig.requireSpecialChars && !/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
      errors.push('密码必须包含至少一个特殊字符');
    }

    // 检查常见弱密码
    const commonPasswords = ['password', '123456', 'qwerty', 'admin', 'letmein'];
    if (commonPasswords.includes(password.toLowerCase())) {
      errors.push('密码过于简单，请使用更复杂的密码');
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * 生成随机密码
   * @param length 密码长度
   * @returns 随机密码
   */
  static generateRandom(length: number = 16): string {
    const uppercase = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const lowercase = 'abcdefghijklmnopqrstuvwxyz';
    const numbers = '0123456789';
    const special = '!@#$%^&*';

    let password = '';
    
    // 确保包含每种类型的字符
    password += uppercase[Math.floor(Math.random() * uppercase.length)];
    password += lowercase[Math.floor(Math.random() * lowercase.length)];
    password += numbers[Math.floor(Math.random() * numbers.length)];
    password += special[Math.floor(Math.random() * special.length)];

    // 填充剩余长度
    const allChars = uppercase + lowercase + numbers + special;
    for (let i = password.length; i < length; i++) {
      password += allChars[Math.floor(Math.random() * allChars.length)];
    }

    // 打乱顺序
    return password.split('').sort(() => Math.random() - 0.5).join('');
  }
}

export default PasswordUtils;
