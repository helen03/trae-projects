import { getPrismaClient } from '../models/prisma';
import { CryptoUtils, createLogger } from '../utils';
import { verificationConfig, twilioConfig, smtpConfig } from '../config';
import { 
  VerificationError, 
  VerificationExpiredError, 
  RateLimitError,
  ServiceUnavailableError 
} from '../utils/errors';
import { VerificationCodeRequest, VerificationCodeVerify } from '../types';

const logger = createLogger('VerificationService');
const prisma = getPrismaClient();

/**
 * 验证码服务
 */
export class VerificationService {
  /**
   * 发送验证码
   * @param request 验证码请求
   * @param ipAddress IP地址
   */
  async sendCode(request: VerificationCodeRequest, ipAddress: string): Promise<void> {
    const { identifier, type, purpose } = request;
    
    // 检查发送频率限制
    await this.checkRateLimit(identifier, type, ipAddress);
    
    // 生成验证码
    const code = CryptoUtils.generateNumericCode(verificationConfig.codeLength);
    const codeHash = CryptoUtils.hashSHA256(code);
    
    // 计算过期时间
    const expirationSeconds = type === 'phone' 
      ? verificationConfig.smsCodeExpiration 
      : verificationConfig.emailCodeExpiration;
    const expiresAt = new Date(Date.now() + expirationSeconds * 1000);
    
    // 保存验证码记录
    await prisma.verificationCode.create({
      data: {
        identifier,
        type: type === 'email' ? 'EMAIL' : 'PHONE',
        codeHash,
        purpose: this.mapPurpose(purpose),
        expiresAt,
        ipAddress,
      },
    });
    
    // 发送验证码
    if (type === 'phone') {
      await this.sendSMS(identifier, code);
    } else {
      await this.sendEmail(identifier, code, purpose);
    }
    
    logger.info(`Verification code sent`, { 
      type, 
      identifier: this.maskIdentifier(identifier, type),
      purpose 
    });
  }

  /**
   * 验证验证码
   * @param request 验证请求
   * @returns 是否验证成功
   */
  async verifyCode(request: VerificationCodeVerify): Promise<boolean> {
    const { identifier, code, type, purpose } = request;
    
    // 查找有效的验证码记录
    const record = await prisma.verificationCode.findFirst({
      where: {
        identifier,
        type: type === 'email' ? 'EMAIL' : 'PHONE',
        purpose: this.mapPurpose(purpose),
        verified: false,
        expiresAt: {
          gt: new Date(),
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
    
    if (!record) {
      throw new VerificationExpiredError('验证码不存在或已过期');
    }
    
    // 检查尝试次数
    if (record.attempts >= verificationConfig.maxAttempts) {
      throw new VerificationError('验证码尝试次数过多，请重新获取');
    }
    
    // 验证验证码
    const codeHash = CryptoUtils.hashSHA256(code);
    const isValid = codeHash === record.codeHash;
    
    // 更新尝试次数
    await prisma.verificationCode.update({
      where: { id: record.id },
      data: {
        attempts: { increment: 1 },
        verified: isValid,
        verifiedAt: isValid ? new Date() : undefined,
      },
    });
    
    if (!isValid) {
      const remainingAttempts = verificationConfig.maxAttempts - record.attempts - 1;
      throw new VerificationError(`验证码错误，还剩 ${remainingAttempts} 次尝试机会`);
    }
    
    logger.info(`Verification code verified`, { 
      type, 
      identifier: this.maskIdentifier(identifier, type),
      purpose 
    });
    
    return true;
  }

  /**
   * 检查发送频率限制
   */
  private async checkRateLimit(identifier: string, type: string, ipAddress: string): Promise<void> {
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    
    // 检查同一标识符的发送次数（5分钟内）
    const recentCount = await prisma.verificationCode.count({
      where: {
        identifier,
        createdAt: {
          gte: fiveMinutesAgo,
        },
      },
    });
    
    if (recentCount > 0) {
      throw new RateLimitError(`请等待 ${verificationConfig.resendInterval} 秒后重试`);
    }
    
    // 检查每日发送次数
    const dailyCount = await prisma.verificationCode.count({
      where: {
        identifier,
        createdAt: {
          gte: oneDayAgo,
        },
      },
    });
    
    if (dailyCount >= verificationConfig.maxDailyAttempts) {
      throw new RateLimitError('今日验证码发送次数已达上限，请明日再试');
    }
    
    // 检查同一IP的发送次数
    const ipCount = await prisma.verificationCode.count({
      where: {
        ipAddress,
        createdAt: {
          gte: fiveMinutesAgo,
        },
      },
    });
    
    if (ipCount >= 10) {
      throw new RateLimitError('该IP发送验证码过于频繁，请稍后再试');
    }
  }

  /**
   * 发送短信验证码
   */
  private async sendSMS(phone: string, code: string): Promise<void> {
    if (!twilioConfig.enabled) {
      // 开发环境下直接打印验证码
      if (process.env.NODE_ENV === 'development') {
        logger.info(`[DEV MODE] SMS verification code for ${phone}: ${code}`);
        return;
      }
      throw new ServiceUnavailableError('短信服务未配置');
    }
    
    try {
      // 动态导入Twilio以避免未配置时的错误
      const twilio = await import('twilio');
      const client = twilio.default(twilioConfig.accountSid, twilioConfig.authToken);
      
      await client.messages.create({
        body: `【写作助手】您的验证码是：${code}，${verificationConfig.smsCodeExpiration / 60}分钟内有效。请勿将验证码告知他人。`,
        from: twilioConfig.phoneNumber,
        to: phone,
      });
      
      logger.info(`SMS sent successfully`, { phone: this.maskIdentifier(phone, 'phone') });
    } catch (error) {
      logger.error(`Failed to send SMS`, { error, phone: this.maskIdentifier(phone, 'phone') });
      throw new ServiceUnavailableError('短信发送失败，请稍后重试');
    }
  }

  /**
   * 发送邮件验证码
   */
  private async sendEmail(email: string, code: string, purpose: string): Promise<void> {
    if (!smtpConfig.enabled) {
      // 开发环境下直接打印验证码
      if (process.env.NODE_ENV === 'development') {
        logger.info(`[DEV MODE] Email verification code for ${email}: ${code}`);
        return;
      }
      throw new ServiceUnavailableError('邮件服务未配置');
    }
    
    try {
      // 动态导入nodemailer以避免未配置时的错误
      const nodemailer = await import('nodemailer');
      const transporter = nodemailer.default.createTransport({
        host: smtpConfig.host,
        port: smtpConfig.port,
        secure: smtpConfig.secure,
        auth: {
          user: smtpConfig.user,
          pass: smtpConfig.pass,
        },
      });
      
      const purposeText = this.getPurposeText(purpose);
      
      await transporter.sendMail({
        from: smtpConfig.from,
        to: email,
        subject: `【写作助手】${purposeText}验证码`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #333;">写作助手</h2>
            <p>您好！</p>
            <p>您正在进行<strong>${purposeText}</strong>操作，验证码为：</p>
            <div style="background: #f5f5f5; padding: 20px; text-align: center; font-size: 24px; letter-spacing: 5px; font-weight: bold; color: #333; margin: 20px 0;">
              ${code}
            </div>
            <p>验证码将于 ${verificationConfig.emailCodeExpiration / 60} 分钟后过期，请尽快使用。</p>
            <p style="color: #999; font-size: 12px;">如果这不是您的操作，请忽略此邮件。</p>
            <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
            <p style="color: #999; font-size: 12px;">写作助手团队</p>
          </div>
        `,
      });
      
      logger.info(`Email sent successfully`, { email: this.maskIdentifier(email, 'email') });
    } catch (error) {
      logger.error(`Failed to send email`, { error, email: this.maskIdentifier(email, 'email') });
      throw new ServiceUnavailableError('邮件发送失败，请稍后重试');
    }
  }

  /**
   * 映射用途字符串到枚举
   */
  private mapPurpose(purpose: string): 'LOGIN' | 'REGISTER' | 'RESET_PASSWORD' | 'CHANGE_EMAIL' | 'CHANGE_PHONE' | 'BIND_EMAIL' | 'BIND_PHONE' {
    const purposeMap: Record<string, 'LOGIN' | 'REGISTER' | 'RESET_PASSWORD' | 'CHANGE_EMAIL' | 'CHANGE_PHONE' | 'BIND_EMAIL' | 'BIND_PHONE'> = {
      'login': 'LOGIN',
      'register': 'REGISTER',
      'reset_password': 'RESET_PASSWORD',
      'change_email': 'CHANGE_EMAIL',
      'change_phone': 'CHANGE_PHONE',
      'bind_email': 'BIND_EMAIL',
      'bind_phone': 'BIND_PHONE',
    };
    
    return purposeMap[purpose] || 'LOGIN';
  }

  /**
   * 获取用途中文文本
   */
  private getPurposeText(purpose: string): string {
    const purposeTexts: Record<string, string> = {
      'login': '登录',
      'register': '注册',
      'reset_password': '重置密码',
      'change_email': '修改邮箱',
      'change_phone': '修改手机号',
      'bind_email': '绑定邮箱',
      'bind_phone': '绑定手机号',
    };
    
    return purposeTexts[purpose] || '验证';
  }

  /**
   * 脱敏显示标识符
   */
  private maskIdentifier(identifier: string, type: string): string {
    if (type === 'email') {
      const [local, domain] = identifier.split('@');
      const maskedLocal = local.slice(0, 2) + '***' + local.slice(-1);
      return `${maskedLocal}@${domain}`;
    } else {
      return identifier.slice(0, 3) + '****' + identifier.slice(-4);
    }
  }

  /**
   * 清理过期验证码
   */
  async cleanupExpiredCodes(): Promise<number> {
    const result = await prisma.verificationCode.deleteMany({
      where: {
        expiresAt: {
          lt: new Date(),
        },
      },
    });
    
    logger.info(`Cleaned up ${result.count} expired verification codes`);
    return result.count;
  }
}

export const verificationService = new VerificationService();
export default verificationService;
