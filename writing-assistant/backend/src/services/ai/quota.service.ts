/**
 * AI调用配额管理服务
 * 限制用户每日/每月调用次数
 */

import Redis from 'ioredis';
import { v4 as uuidv4 } from 'uuid';
import {
  QuotaType,
  QuotaPeriod,
  QuotaUsage,
  QuotaCheckRequest,
  QuotaCheckResult,
  QuotaConsumptionRecord,
  UserQuotaConfig,
  AIServiceError,
} from './types';
import { defaultQuotaConfigs } from './config';
import { redisConfig } from '../../config';
import logger from '../../utils/logger';

/**
 * 配额管理服务
 */
export class QuotaService {
  private redis: Redis;
  private readonly KEY_PREFIX = 'ai:quota:';
  private readonly RECORD_PREFIX = 'ai:quota:record:';

  constructor() {
    // 初始化Redis连接
    this.redis = new Redis(redisConfig.url, {
      password: redisConfig.password || undefined,
      retryStrategy: (times) => Math.min(times * 50, 2000),
    });

    this.redis.on('error', (err) => {
      logger.error('Redis connection error', { error: err });
    });
  }

  /**
   * 检查配额
   */
  async checkQuota(request: QuotaCheckRequest): Promise<QuotaCheckResult> {
    const { userId, type, count = 1 } = request;

    try {
      // 获取用户配额配置
      const userConfig = await this.getUserQuotaConfig(userId);

      // 检查特定类型的配额
      const typeUsage = await this.getQuotaUsage(userId, type, 'daily');
      const typeMonthlyUsage = await this.getQuotaUsage(userId, type, 'monthly');

      // 检查总配额
      const totalDailyUsage = await this.getQuotaUsage(userId, 'total', 'daily');
      const totalMonthlyUsage = await this.getQuotaUsage(userId, 'total', 'monthly');

      const quotaConfig = userConfig.quotas[type];
      const totalQuotaConfig = userConfig.quotas.total;

      // 检查是否超出限制
      if (typeUsage.remaining < count) {
        return {
          allowed: false,
          currentUsage: typeUsage,
          reason: `Daily quota exceeded for ${type}. Remaining: ${typeUsage.remaining}, Requested: ${count}`,
        };
      }

      if (typeMonthlyUsage.remaining < count) {
        return {
          allowed: false,
          currentUsage: typeMonthlyUsage,
          reason: `Monthly quota exceeded for ${type}. Remaining: ${typeMonthlyUsage.remaining}, Requested: ${count}`,
        };
      }

      if (totalDailyUsage.remaining < count) {
        return {
          allowed: false,
          currentUsage: totalDailyUsage,
          reason: `Daily total quota exceeded. Remaining: ${totalDailyUsage.remaining}, Requested: ${count}`,
        };
      }

      if (totalMonthlyUsage.remaining < count) {
        return {
          allowed: false,
          currentUsage: totalMonthlyUsage,
          reason: `Monthly total quota exceeded. Remaining: ${totalMonthlyUsage.remaining}, Requested: ${count}`,
        };
      }

      return {
        allowed: true,
        currentUsage: typeUsage,
      };
    } catch (error) {
      logger.error('Failed to check quota', { error, request });
      throw new AIServiceError('UNKNOWN_ERROR', 'Failed to check quota', error);
    }
  }

  /**
   * 消耗配额
   */
  async consumeQuota(
    userId: string,
    type: QuotaType,
    count: number = 1,
    feature: string,
    metadata?: Record<string, unknown>
  ): Promise<QuotaUsage> {
    try {
      // 先检查配额
      const checkResult = await this.checkQuota({ userId, type, count });
      if (!checkResult.allowed) {
        throw new AIServiceError('QUOTA_EXCEEDED', checkResult.reason || 'Quota exceeded');
      }

      // 消耗特定类型配额
      const typeDailyKey = this.getQuotaKey(userId, type, 'daily');
      const typeMonthlyKey = this.getQuotaKey(userId, type, 'monthly');

      // 消耗总配额
      const totalDailyKey = this.getQuotaKey(userId, 'total', 'daily');
      const totalMonthlyKey = this.getQuotaKey(userId, 'total', 'monthly');

      // 使用Redis事务
      const pipeline = this.redis.pipeline();

      // 增加计数
      pipeline.incrby(typeDailyKey, count);
      pipeline.incrby(typeMonthlyKey, count);
      pipeline.incrby(totalDailyKey, count);
      pipeline.incrby(totalMonthlyKey, count);

      // 设置过期时间
      const dailyTTL = this.getDailyTTL();
      const monthlyTTL = this.getMonthlyTTL();

      pipeline.expire(typeDailyKey, dailyTTL);
      pipeline.expire(totalDailyKey, dailyTTL);
      pipeline.expire(typeMonthlyKey, monthlyTTL);
      pipeline.expire(totalMonthlyKey, monthlyTTL);

      await pipeline.exec();

      // 记录消费日志
      await this.recordConsumption({
        id: uuidv4(),
        userId,
        type,
        count,
        feature,
        timestamp: new Date(),
        metadata,
      });

      // 返回更新后的使用情况
      return this.getQuotaUsage(userId, type, 'daily');
    } catch (error) {
      logger.error('Failed to consume quota', { error, userId, type, count });
      throw error;
    }
  }

  /**
   * 获取配额使用情况
   */
  async getQuotaUsage(
    userId: string,
    type: QuotaType,
    period: QuotaPeriod
  ): Promise<QuotaUsage> {
    const config = await this.getUserQuotaConfig(userId);
    const key = this.getQuotaKey(userId, type, period);

    const used = parseInt((await this.redis.get(key)) || '0', 10);
    const limit = config.quotas[type][period];
    const remaining = Math.max(0, limit - used);
    const resetAt = this.getResetTime(period, config.resetTime);

    return {
      userId,
      type,
      period,
      used,
      limit,
      remaining,
      resetAt,
    };
  }

  /**
   * 获取用户所有配额使用情况
   */
  async getAllQuotaUsage(userId: string): Promise<{
    daily: Record<QuotaType, QuotaUsage>;
    monthly: Record<QuotaType, QuotaUsage>;
  }> {
    const types: QuotaType[] = ['continuation', 'grammar', 'title', 'total'];

    const daily: Record<string, QuotaUsage> = {};
    const monthly: Record<string, QuotaUsage> = {};

    for (const type of types) {
      daily[type] = await this.getQuotaUsage(userId, type, 'daily');
      monthly[type] = await this.getQuotaUsage(userId, type, 'monthly');
    }

    return { daily, monthly } as {
      daily: Record<QuotaType, QuotaUsage>;
      monthly: Record<QuotaType, QuotaUsage>;
    };
  }

  /**
   * 设置用户配额配置
   */
  async setUserQuotaConfig(userId: string, config: Partial<UserQuotaConfig>): Promise<void> {
    const key = `${this.KEY_PREFIX}config:${userId}`;
    const existingConfig = await this.getUserQuotaConfig(userId);
    const newConfig = { ...existingConfig, ...config, userId };

    await this.redis.set(key, JSON.stringify(newConfig));
  }

  /**
   * 获取用户配额配置
   */
  async getUserQuotaConfig(userId: string): Promise<UserQuotaConfig> {
    const key = `${this.KEY_PREFIX}config:${userId}`;
    const configStr = await this.redis.get(key);

    if (configStr) {
      return JSON.parse(configStr);
    }

    // 返回默认配置
    return this.getDefaultQuotaConfig(userId);
  }

  /**
   * 获取默认配额配置
   */
  private getDefaultQuotaConfig(userId: string): UserQuotaConfig {
    // 这里可以从数据库获取用户的实际套餐等级
    // 暂时返回免费版配置
    return {
      ...defaultQuotaConfigs.free,
      userId,
    };
  }

  /**
   * 增加配额（用于管理员操作或购买额外配额）
   */
  async addQuota(
    userId: string,
    type: QuotaType,
    period: QuotaPeriod,
    amount: number
  ): Promise<QuotaUsage> {
    const key = this.getQuotaKey(userId, type, period);
    const current = parseInt((await this.redis.get(key)) || '0', 10);
    const newValue = Math.max(0, current - amount); // 减少已使用数量相当于增加配额

    await this.redis.set(key, newValue.toString());

    return this.getQuotaUsage(userId, type, period);
  }

  /**
   * 重置配额
   */
  async resetQuota(userId: string, type: QuotaType, period: QuotaPeriod): Promise<void> {
    const key = this.getQuotaKey(userId, type, period);
    await this.redis.del(key);
  }

  /**
   * 获取配额使用记录
   */
  async getConsumptionRecords(
    userId: string,
    options: {
      startDate?: Date;
      endDate?: Date;
      type?: QuotaType;
      limit?: number;
      offset?: number;
    } = {}
  ): Promise<QuotaConsumptionRecord[]> {
    const { startDate, endDate, type, limit = 50, offset = 0 } = options;

    // 这里应该从持久化存储中查询
    // 简化实现，从Redis列表中获取最近记录
    const key = `${this.RECORD_PREFIX}${userId}`;
    const records = await this.redis.lrange(key, offset, offset + limit - 1);

    return records
      .map((r) => JSON.parse(r))
      .filter((record: QuotaConsumptionRecord) => {
        if (type && record.type !== type) return false;
        if (startDate && new Date(record.timestamp) < startDate) return false;
        if (endDate && new Date(record.timestamp) > endDate) return false;
        return true;
      });
  }

  /**
   * 记录配额消费
   */
  private async recordConsumption(record: QuotaConsumptionRecord): Promise<void> {
    const key = `${this.RECORD_PREFIX}${record.userId}`;
    const recordStr = JSON.stringify(record);

    // 使用LPUSH添加到列表头部，保持最新的在前面
    await this.redis.lpush(key, recordStr);
    // 只保留最近1000条记录
    await this.redis.ltrim(key, 0, 999);
    // 设置过期时间（90天）
    await this.redis.expire(key, 90 * 24 * 60 * 60);
  }

  /**
   * 获取配额Redis键
   */
  private getQuotaKey(userId: string, type: QuotaType, period: QuotaPeriod): string {
    const date = this.getPeriodDate(period);
    return `${this.KEY_PREFIX}${userId}:${type}:${period}:${date}`;
  }

  /**
   * 获取周期日期标识
   */
  private getPeriodDate(period: QuotaPeriod): string {
    const now = new Date();

    if (period === 'daily') {
      return now.toISOString().split('T')[0]; // YYYY-MM-DD
    } else {
      return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`; // YYYY-MM
    }
  }

  /**
   * 获取每日TTL（到第二天凌晨的秒数）
   */
  private getDailyTTL(): number {
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);

    return Math.floor((tomorrow.getTime() - now.getTime()) / 1000);
  }

  /**
   * 获取每月TTL（到下月1号的秒数）
   */
  private getMonthlyTTL(): number {
    const now = new Date();
    const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);

    return Math.floor((nextMonth.getTime() - now.getTime()) / 1000);
  }

  /**
   * 获取配额重置时间
   */
  private getResetTime(
    period: QuotaPeriod,
    resetConfig: UserQuotaConfig['resetTime']
  ): Date {
    const now = new Date();

    if (period === 'daily') {
      const [hours, minutes] = resetConfig.daily.split(':').map(Number);
      const reset = new Date(now);
      reset.setHours(hours, minutes, 0, 0);

      if (reset <= now) {
        reset.setDate(reset.getDate() + 1);
      }

      return reset;
    } else {
      const reset = new Date(now.getFullYear(), now.getMonth() + 1, resetConfig.monthly);
      reset.setHours(0, 0, 0, 0);
      return reset;
    }
  }

  /**
   * 关闭连接
   */
  async close(): Promise<void> {
    await this.redis.quit();
  }
}

// 导出单例实例
export const quotaService = new QuotaService();
