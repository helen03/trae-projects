import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import routes from './routes';
import { serverConfig, corsConfig } from './config';
import { 
  errorHandler, 
  notFoundHandler, 
  generalRateLimit,
  generateRequestId 
} from './middleware';
import { createLogger, disconnectPrisma } from './utils';
import { testConnection } from './models/prisma';

const logger = createLogger('Server');

/**
 * 创建Express应用
 */
function createApp(): express.Application {
  const app = express();

  // 安全中间件
  app.use(helmet());

  // CORS配置
  app.use(cors(corsConfig));

  // 请求日志
  if (serverConfig.isDevelopment) {
    app.use(morgan('dev'));
  } else {
    app.use(morgan('combined'));
  }

  // 限流中间件
  app.use(generalRateLimit);

  // 请求ID中间件
  app.use((req, res, next) => {
    res.locals.requestId = generateRequestId();
    next();
  });

  // 解析JSON请求体
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  // API路由
  app.use(serverConfig.apiPrefix, routes);

  // 404处理
  app.use(notFoundHandler);

  // 错误处理
  app.use(errorHandler);

  return app;
}

/**
 * 启动服务器
 */
async function startServer(): Promise<void> {
  try {
    // 测试数据库连接
    const isDbConnected = await testConnection();
    if (!isDbConnected) {
      logger.error('Failed to connect to database. Exiting...');
      process.exit(1);
    }

    const app = createApp();

    const server = app.listen(serverConfig.port, () => {
      logger.info(`Server started`, {
        port: serverConfig.port,
        env: serverConfig.nodeEnv,
        apiPrefix: serverConfig.apiPrefix,
      });
    });

    // 优雅关闭
    const gracefulShutdown = async (signal: string) => {
      logger.info(`Received ${signal}. Starting graceful shutdown...`);

      server.close(async () => {
        logger.info('HTTP server closed');

        // 关闭数据库连接
        await disconnectPrisma();

        logger.info('Graceful shutdown completed');
        process.exit(0);
      });

      // 强制关闭超时
      setTimeout(() => {
        logger.error('Forced shutdown due to timeout');
        process.exit(1);
      }, 30000);
    };

    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));

    // 未捕获的异常
    process.on('uncaughtException', (error) => {
      logger.error('Uncaught Exception', { error });
      process.exit(1);
    });

    // 未处理的Promise拒绝
    process.on('unhandledRejection', (reason, promise) => {
      logger.error('Unhandled Rejection', { reason, promise });
    });

  } catch (error) {
    logger.error('Failed to start server', { error });
    process.exit(1);
  }
}

// 启动服务器
startServer();

export { createApp };
