require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');
const http = require('http');
const { sequelize, Goal, Checkin, Transaction, User, Achievement, Post, Comment, Like, Follow, Topic, Notification, ChatRoom, ChatMessage, ChatMember, DeviceToken } = require('./models');
const { logger, requestLogger, errorLogger } = require('./utils/logger');
const { initWebSocket } = require('./utils/websocket');
const { initPushNotification } = require('./utils/pushNotification');
const authRoutes = require('./routes/auth');
const goalsRoutes = require('./routes/goals');
const checkinsRoutes = require('./routes/checkins');
const achievementsRoutes = require('./routes/achievements');
const llmRoutes = require('./routes/llm');
const postsRoutes = require('./routes/posts');
const commentsRoutes = require('./routes/comments');
const likesRoutes = require('./routes/likes');
const followsRoutes = require('./routes/follows');
const topicsRoutes = require('./routes/topics');
const uploadRoutes = require('./routes/upload');
const statsRoutes = require('./routes/stats');
const notificationsRoutes = require('./routes/notifications');
const chatRoutes = require('./routes/chat');
const oauthRoutes = require('./routes/oauth');
const aiRoutes = require('./routes/ai');
const { apiLimiter, smsLimiter, authLimiter } = require('./middleware/rateLimit');

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 3000;

app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(requestLogger);

app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

app.use('/api', apiLimiter);
app.use('/api/auth/send-code', smsLimiter);
app.use('/api/auth/login', authLimiter);

app.use('/api/auth', authRoutes);
app.use('/api/goals', goalsRoutes);
app.use('/api/checkins', checkinsRoutes);
app.use('/api/achievements', achievementsRoutes);
app.use('/api/llm', llmRoutes);
app.use('/api/posts', postsRoutes);
app.use('/api/comments', commentsRoutes);
app.use('/api/likes', likesRoutes);
app.use('/api/follows', followsRoutes);
app.use('/api/topics', topicsRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/notifications', notificationsRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/oauth', oauthRoutes);
app.use('/api/ai', aiRoutes);

app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  });
});

app.use((req, res) => {
  logger.warn('Route not found', { url: req.originalUrl });
  res.status(404).json({
    code: 404,
    message: '接口不存在'
  });
});

app.use(errorLogger);

app.use((err, req, res, next) => {
  logger.error('Unhandled error', { 
    message: err.message, 
    stack: err.stack,
    url: req.originalUrl 
  });
  
  const status = err.status || 500;
  const message = process.env.NODE_ENV === 'production' 
    ? '服务器内部错误' 
    : err.message;
  
  res.status(status).json({
    code: status,
    message,
    ...(process.env.NODE_ENV !== 'production' && { stack: err.stack })
  });
});

const initDatabase = async () => {
  try {
    await sequelize.sync({ alter: true });
    logger.info('Database synchronized');
  } catch (error) {
    logger.error('Database sync failed', { error: error.message });
    process.exit(1);
  }
};

const startServer = async () => {
  try {
    await initDatabase();
    
    initWebSocket(server);
    
    server.listen(PORT, () => {
      logger.info(`Server started`, { port: PORT, env: process.env.NODE_ENV || 'development' });
    });
  } catch (error) {
    logger.error('Server start failed', { error: error.message });
    process.exit(1);
  }
};

startServer();

module.exports = { app, server };
