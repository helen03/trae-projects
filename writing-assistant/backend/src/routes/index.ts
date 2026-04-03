import { Router } from 'express';
import { serverConfig } from '../config';
import authRoutes from './auth.routes';
import sessionRoutes from './session.routes';
import deviceRoutes from './device.routes';
import aiRoutes from './ai.routes';
import novelRoutes from './novel.routes';
import documentRoutes from './document.routes';
import versionRoutes from './version.routes';
import articleRoutes from './article.routes';
import scriptRoutes from './script.routes';
import templateMarketRoutes from './template-market.routes';

const router = Router();

const apiPrefix = serverConfig.apiPrefix;

// 认证相关路由
router.use('/auth', authRoutes);

// 会话管理路由
router.use('/sessions', sessionRoutes);

// 设备管理路由
router.use('/devices', deviceRoutes);

// AI服务路由
router.use('/ai', aiRoutes);

// 小说创作场景路由
router.use('/novel', novelRoutes);

// 文档管理路由
router.use('/documents', documentRoutes);

// 版本控制路由
router.use('/versions', versionRoutes);

// 公众号文章场景路由
router.use('/articles', articleRoutes);

// 视频脚本场景路由
router.use('/scripts', scriptRoutes);

// 模板市场路由
router.use('/template-market', templateMarketRoutes);

// 健康检查
router.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'writing-assistant-auth',
    version: '1.0.0',
  });
});

export default router;
