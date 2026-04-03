import winston from 'winston';
import path from 'path';
import { logConfig, serverConfig } from '../config';

// 定义日志级别颜色
const colors = {
  error: 'red',
  warn: 'yellow',
  info: 'green',
  http: 'magenta',
  debug: 'white',
};

winston.addColors(colors);

// 自定义日志格式
const consoleFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.colorize({ all: true }),
  winston.format.printf(
    (info) => `${info.timestamp} [${info.level}]: ${info.message}${info.metadata ? ` ${JSON.stringify(info.metadata)}` : ''}`
  )
);

const fileFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.json()
);

// 创建日志目录
const logDir = path.dirname(logConfig.file);

// 创建logger实例
const logger = winston.createLogger({
  level: logConfig.level,
  defaultMeta: { service: 'writing-assistant' },
  transports: [
    // 错误日志文件
    new winston.transports.File({
      filename: path.join(logDir, 'error.log'),
      level: 'error',
      format: fileFormat,
    }),
    // 所有日志文件
    new winston.transports.File({
      filename: logConfig.file,
      format: fileFormat,
    }),
  ],
  // 未捕获的异常处理
  exceptionHandlers: [
    new winston.transports.File({ filename: path.join(logDir, 'exceptions.log') }),
  ],
  // 未处理的Promise拒绝
  rejectionHandlers: [
    new winston.transports.File({ filename: path.join(logDir, 'rejections.log') }),
  ],
});

// 开发环境下添加控制台输出
if (serverConfig.isDevelopment) {
  logger.add(new winston.transports.Console({
    format: consoleFormat,
  }));
}

// 辅助函数：创建带上下文的日志
export function createLogger(context: string) {
  return {
    error: (message: string, metadata?: Record<string, unknown>) => {
      logger.error(`[${context}] ${message}`, { metadata });
    },
    warn: (message: string, metadata?: Record<string, unknown>) => {
      logger.warn(`[${context}] ${message}`, { metadata });
    },
    info: (message: string, metadata?: Record<string, unknown>) => {
      logger.info(`[${context}] ${message}`, { metadata });
    },
    http: (message: string, metadata?: Record<string, unknown>) => {
      logger.http(`[${context}] ${message}`, { metadata });
    },
    debug: (message: string, metadata?: Record<string, unknown>) => {
      logger.debug(`[${context}] ${message}`, { metadata });
    },
  };
}

export default logger;
