import { PrismaClient } from '@prisma/client';
import { createLogger } from '../utils/logger';

const logger = createLogger('PrismaClient');

// 全局Prisma实例
let prisma: PrismaClient;

// Prisma客户端配置
const prismaClientOptions = {
  log: [
    { level: 'query', emit: 'event' as const },
    { level: 'error', emit: 'event' as const },
    { level: 'info', emit: 'event' as const },
    { level: 'warn', emit: 'event' as const },
  ],
};

/**
 * 获取Prisma客户端实例
 */
export function getPrismaClient(): PrismaClient {
  if (!prisma) {
    prisma = new PrismaClient(prismaClientOptions);
    
    // 监听查询日志
    prisma.$on('query', (e: { query: string; params: string; duration: number }) => {
      logger.debug('Prisma Query', { 
        query: e.query, 
        params: e.params, 
        duration: `${e.duration}ms` 
      });
    });
    
    // 监听错误日志
    prisma.$on('error', (e: { message: string }) => {
      logger.error('Prisma Error', { message: e.message });
    });
    
    // 监听信息日志
    prisma.$on('info', (e: { message: string }) => {
      logger.info('Prisma Info', { message: e.message });
    });
    
    // 监听警告日志
    prisma.$on('warn', (e: { message: string }) => {
      logger.warn('Prisma Warning', { message: e.message });
    });
  }
  
  return prisma;
}

/**
 * 关闭Prisma连接
 */
export async function disconnectPrisma(): Promise<void> {
  if (prisma) {
    await prisma.$disconnect();
    logger.info('Prisma disconnected');
  }
}

/**
 * 测试数据库连接
 */
export async function testConnection(): Promise<boolean> {
  try {
    const client = getPrismaClient();
    await client.$queryRaw`SELECT 1`;
    logger.info('Database connection successful');
    return true;
  } catch (error) {
    logger.error('Database connection failed', { error });
    return false;
  }
}

// 导出Prisma实例
export { prisma };
export default getPrismaClient;
