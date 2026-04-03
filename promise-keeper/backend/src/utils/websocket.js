const WebSocket = require('ws');
const jwt = require('jsonwebtoken');
const { ChatMessage, ChatRoom, ChatMember, User } = require('../models');
const { logger } = require('./logger');
const { pushService } = require('./pushService');

let wss = null;

function initWebSocket(server) {
  wss = new WebSocket.Server({ server, path: '/ws' });

  wss.on('connection', async (ws, req) => {
    let userId = null;

    try {
      const url = new URL(req.url, `http://${req.headers.host}`);
      const token = url.searchParams.get('token');

      if (!token) {
        ws.close(4001, 'Token required');
        return;
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
      userId = decoded.userId;

      ws.userId = userId;
      ws.isAlive = true;

      pushService.subscribe(userId, ws);

      logger.info('WebSocket connected', { userId });

      ws.on('message', async (data) => {
        try {
          const message = JSON.parse(data);
          await handleMessage(ws, message);
        } catch (error) {
          logger.error('Handle message failed', { error: error.message });
          ws.send(JSON.stringify({ type: 'error', message: '处理消息失败' }));
        }
      });

      ws.on('pong', () => {
        ws.isAlive = true;
      });

      ws.on('close', () => {
        if (userId) {
          pushService.unsubscribe(userId, ws);
          logger.info('WebSocket disconnected', { userId });
        }
      });

      ws.send(JSON.stringify({ type: 'connected', message: '连接成功' }));
    } catch (error) {
      logger.error('WebSocket auth failed', { error: error.message });
      ws.close(4002, 'Authentication failed');
    }
  });

  const heartbeat = setInterval(() => {
    wss.clients.forEach((ws) => {
      if (ws.isAlive === false) {
        return ws.terminate();
      }
      ws.isAlive = false;
      ws.ping();
    });
  }, 30000);

  wss.on('close', () => {
    clearInterval(heartbeat);
  });

  logger.info('WebSocket server initialized');

  return wss;
}

async function handleMessage(ws, message) {
  const { type, data } = message;
  const userId = ws.userId;

  switch (type) {
    case 'chat':
      await handleChatMessage(ws, userId, data);
      break;

    case 'typing':
      await handleTyping(ws, userId, data);
      break;

    case 'read':
      await handleRead(ws, userId, data);
      break;

    case 'ping':
      ws.send(JSON.stringify({ type: 'pong' }));
      break;

    default:
      ws.send(JSON.stringify({ type: 'error', message: '未知消息类型' }));
  }
}

async function handleChatMessage(ws, senderId, data) {
  const { roomId, content, msgType = 'text' } = data;

  if (!roomId || !content) {
    return ws.send(JSON.stringify({ type: 'error', message: '参数错误' }));
  }

  const member = await ChatMember.findOne({
    where: { room_id: roomId, user_id: senderId }
  });

  if (!member) {
    return ws.send(JSON.stringify({ type: 'error', message: '无权发送消息' }));
  }

  const chatMessage = await ChatMessage.create({
    room_id: roomId,
    sender_id: senderId,
    content,
    type: msgType
  });

  await ChatRoom.update(
    {
      last_message: content.substring(0, 100),
      last_message_time: new Date()
    },
    { where: { id: roomId } }
  );

  const messageWithUser = await ChatMessage.findByPk(chatMessage.id, {
    include: [{
      model: User,
      attributes: ['id', 'nickname', 'avatar']
    }]
  });

  const roomMembers = await ChatMember.findAll({
    where: { room_id: roomId }
  });

  const broadcastData = {
    type: 'chat',
    data: {
      roomId,
      message: messageWithUser
    }
  };

  roomMembers.forEach(m => {
    pushService.pushToUser(m.user_id, broadcastData);
  });

  await ChatMember.increment(
    { unread_count: 1 },
    { where: { room_id: roomId, user_id: { [require('sequelize').Op.ne]: senderId } } }
  );
}

async function handleTyping(ws, userId, data) {
  const { roomId, isTyping } = data;

  const roomMembers = await ChatMember.findAll({
    where: { room_id: roomId }
  });

  const user = await User.findByPk(userId, { attributes: ['id', 'nickname'] });

  roomMembers.forEach(m => {
    if (m.user_id !== userId) {
      pushService.pushToUser(m.user_id, {
        type: 'typing',
        data: {
          roomId,
          userId,
          userName: user?.nickname,
          isTyping
        }
      });
    }
  });
}

async function handleRead(ws, userId, data) {
  const { roomId } = data;

  await ChatMember.update(
    { last_read_at: new Date(), unread_count: 0 },
    { where: { room_id: roomId, user_id: userId } }
  );

  ws.send(JSON.stringify({ type: 'read', data: { roomId } }));
}

function broadcastToRoom(roomId, message) {
  wss?.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(JSON.stringify(message));
    }
  });
}

function getOnlineUsers() {
  const users = new Set();
  wss?.clients.forEach((ws) => {
    if (ws.userId) {
      users.add(ws.userId);
    }
  });
  return Array.from(users);
}

module.exports = {
  initWebSocket,
  broadcastToRoom,
  getOnlineUsers
};
