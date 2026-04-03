const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const { sequelize, ChatRoom, ChatMessage, ChatMember, User } = require('../models');
const { logger } = require('../utils/logger');

router.get('/rooms', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;

    const members = await ChatMember.findAll({
      where: { user_id: userId },
      include: [{
        model: ChatRoom,
        include: [{
          model: ChatMember,
          include: [{
            model: User,
            attributes: ['id', 'nickname', 'avatar']
          }]
        }]
      }]
    });

    const rooms = members.map(m => {
      const room = m.ChatRoom;
      const otherMembers = room.ChatMembers.filter(
        cm => cm.user_id !== userId
      );

      let displayName = room.name;
      let displayAvatar = room.avatar;

      if (room.type === 'private' && otherMembers.length > 0) {
        displayName = otherMembers[0].User?.nickname || '未知用户';
        displayAvatar = otherMembers[0].User?.avatar;
      }

      return {
        id: room.id,
        type: room.type,
        name: displayName,
        avatar: displayAvatar,
        lastMessage: room.last_message,
        lastMessageTime: room.last_message_time,
        unreadCount: m.unread_count
      };
    });

    rooms.sort((a, b) => 
      new Date(b.lastMessageTime || 0) - new Date(a.lastMessageTime || 0)
    );

    res.json({ success: true, data: rooms });
  } catch (error) {
    logger.error('Get chat rooms failed', { error: error.message });
    res.status(500).json({ success: false, message: '获取聊天列表失败' });
  }
});

router.post('/rooms/private', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const { targetUserId } = req.body;

    if (!targetUserId || targetUserId === userId) {
      return res.status(400).json({ success: false, message: '无效的用户' });
    }

    const existingRoom = await ChatRoom.findOne({
      where: { type: 'private' },
      include: [{
        model: ChatMember,
        where: { user_id: [userId, targetUserId] },
        required: true
      }]
    });

    if (existingRoom) {
      const members = await ChatMember.findAll({
        where: { room_id: existingRoom.id }
      });
      
      if (members.length === 2) {
        return res.json({ success: true, data: { roomId: existingRoom.id } });
      }
    }

    const room = await ChatRoom.create({
      type: 'private',
      created_by: userId
    });

    await ChatMember.bulkCreate([
      { room_id: room.id, user_id: userId },
      { room_id: room.id, user_id: targetUserId }
    ]);

    logger.info('Private chat room created', { roomId: room.id, users: [userId, targetUserId] });

    res.json({ success: true, data: { roomId: room.id } });
  } catch (error) {
    logger.error('Create private room failed', { error: error.message });
    res.status(500).json({ success: false, message: '创建聊天失败' });
  }
});

router.post('/rooms/group', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const { name, memberIds = [] } = req.body;

    if (!name) {
      return res.status(400).json({ success: false, message: '群名称不能为空' });
    }

    const room = await ChatRoom.create({
      type: 'group',
      name,
      created_by: userId
    });

    const members = [userId, ...memberIds.filter(id => id !== userId)];
    await ChatMember.bulkCreate(
      members.map(id => ({ room_id: room.id, user_id: id }))
    );

    logger.info('Group chat room created', { roomId: room.id, name, members });

    res.json({ success: true, data: { roomId: room.id } });
  } catch (error) {
    logger.error('Create group room failed', { error: error.message });
    res.status(500).json({ success: false, message: '创建群聊失败' });
  }
});

router.get('/rooms/:id/messages', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const { page = 1, limit = 50 } = req.query;

    const member = await ChatMember.findOne({
      where: { room_id: id, user_id: userId }
    });

    if (!member) {
      return res.status(403).json({ success: false, message: '无权访问此聊天' });
    }

    const offset = (parseInt(page) - 1) * parseInt(limit);

    const { count, rows } = await ChatMessage.findAndCountAll({
      where: { room_id: id },
      include: [{
        model: User,
        attributes: ['id', 'nickname', 'avatar']
      }],
      order: [['created_at', 'DESC']],
      limit: parseInt(limit),
      offset
    });

    await member.update({
      last_read_at: new Date(),
      unread_count: 0
    });

    res.json({
      success: true,
      data: {
        list: rows.reverse(),
        pagination: {
          total: count,
          page: parseInt(page),
          limit: parseInt(limit)
        }
      }
    });
  } catch (error) {
    logger.error('Get messages failed', { error: error.message });
    res.status(500).json({ success: false, message: '获取消息失败' });
  }
});

router.post('/rooms/:id/messages', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const { content, type = 'text' } = req.body;

    if (!content) {
      return res.status(400).json({ success: false, message: '消息内容不能为空' });
    }

    const member = await ChatMember.findOne({
      where: { room_id: id, user_id: userId }
    });

    if (!member) {
      return res.status(403).json({ success: false, message: '无权发送消息' });
    }

    const message = await ChatMessage.create({
      room_id: id,
      sender_id: userId,
      content,
      type
    });

    await ChatRoom.update(
      {
        last_message: content.substring(0, 100),
        last_message_time: new Date()
      },
      { where: { id } }
    );

    await ChatMember.increment(
      { unread_count: 1 },
      { where: { room_id: id, user_id: { [sequelize.Op.ne]: userId } } }
    );

    const messageWithUser = await ChatMessage.findByPk(message.id, {
      include: [{
        model: User,
        attributes: ['id', 'nickname', 'avatar']
      }]
    });

    logger.info('Message sent', { roomId: id, senderId: userId });

    res.json({ success: true, data: messageWithUser });
  } catch (error) {
    logger.error('Send message failed', { error: error.message });
    res.status(500).json({ success: false, message: '发送消息失败' });
  }
});

router.put('/rooms/:id/read', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    await ChatMember.update(
      { last_read_at: new Date(), unread_count: 0 },
      { where: { room_id: id, user_id: userId } }
    );

    res.json({ success: true, message: '已标记已读' });
  } catch (error) {
    logger.error('Mark read failed', { error: error.message });
    res.status(500).json({ success: false, message: '操作失败' });
  }
});

router.get('/unread', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;

    const result = await ChatMember.sum('unread_count', {
      where: { user_id: userId }
    });

    res.json({ success: true, data: { count: result || 0 } });
  } catch (error) {
    logger.error('Get unread count failed', { error: error.message });
    res.status(500).json({ success: false, message: '获取失败' });
  }
});

module.exports = router;
