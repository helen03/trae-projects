const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const { sequelize, Notification, User } = require('../models');
const { logger } = require('../utils/logger');

router.get('/', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const { page = 1, limit = 20, type, is_read } = req.query;

    const where = { user_id: userId };
    if (type) where.type = type;
    if (is_read !== undefined) where.is_read = is_read === 'true';

    const offset = (parseInt(page) - 1) * parseInt(limit);

    const { count, rows } = await Notification.findAndCountAll({
      where,
      order: [['created_at', 'DESC']],
      limit: parseInt(limit),
      offset
    });

    res.json({
      success: true,
      data: {
        list: rows,
        pagination: {
          total: count,
          page: parseInt(page),
          limit: parseInt(limit),
          pages: Math.ceil(count / parseInt(limit))
        }
      }
    });
  } catch (error) {
    logger.error('Get notifications failed', { error: error.message });
    res.status(500).json({ success: false, message: '获取通知失败' });
  }
});

router.get('/unread-count', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;

    const count = await Notification.count({
      where: { user_id: userId, is_read: false }
    });

    res.json({ success: true, data: { count } });
  } catch (error) {
    logger.error('Get unread count failed', { error: error.message });
    res.status(500).json({ success: false, message: '获取未读数失败' });
  }
});

router.put('/:id/read', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const notification = await Notification.findOne({
      where: { id, user_id: userId }
    });

    if (!notification) {
      return res.status(404).json({ success: false, message: '通知不存在' });
    }

    await notification.update({
      is_read: true,
      read_at: new Date()
    });

    res.json({ success: true, message: '标记已读' });
  } catch (error) {
    logger.error('Mark notification read failed', { error: error.message });
    res.status(500).json({ success: false, message: '操作失败' });
  }
});

router.put('/read-all', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;

    await Notification.update(
      { is_read: true, read_at: new Date() },
      { where: { user_id: userId, is_read: false } }
    );

    res.json({ success: true, message: '全部已读' });
  } catch (error) {
    logger.error('Mark all read failed', { error: error.message });
    res.status(500).json({ success: false, message: '操作失败' });
  }
});

router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const notification = await Notification.findOne({
      where: { id, user_id: userId }
    });

    if (!notification) {
      return res.status(404).json({ success: false, message: '通知不存在' });
    }

    await notification.destroy();

    res.json({ success: true, message: '删除成功' });
  } catch (error) {
    logger.error('Delete notification failed', { error: error.message });
    res.status(500).json({ success: false, message: '删除失败' });
  }
});

router.delete('/clear-all', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;

    await Notification.destroy({
      where: { user_id: userId }
    });

    res.json({ success: true, message: '清空成功' });
  } catch (error) {
    logger.error('Clear notifications failed', { error: error.message });
    res.status(500).json({ success: false, message: '清空失败' });
  }
});

async function createNotification(userId, type, title, content, data = {}) {
  try {
    const notification = await Notification.create({
      user_id: userId,
      type,
      title,
      content,
      data
    });

    logger.info('Notification created', { userId, type, title });

    return notification;
  } catch (error) {
    logger.error('Create notification failed', { error: error.message });
    throw error;
  }
}

async function notifyGoalReminder(userId, goalId, goalTitle) {
  return createNotification(
    userId,
    'goal',
    '目标提醒',
    `别忘了今天完成「${goalTitle}」的打卡哦！`,
    { goalId }
  );
}

async function notifyGoalCompleted(userId, goalId, goalTitle, refundAmount) {
  return createNotification(
    userId,
    'goal',
    '🎉 恭喜完成目标！',
    `你已完成「${goalTitle}」，押金 ${refundAmount} 元已退还！`,
    { goalId, refundAmount }
  );
}

async function notifyGoalFailed(userId, goalId, goalTitle, forfeitAmount) {
  return createNotification(
    userId,
    'goal',
    '目标失败',
    `很遗憾，「${goalTitle}」未能完成，押金 ${forfeitAmount} 元已扣除。`,
    { goalId, forfeitAmount }
  );
}

async function notifyNewFollower(userId, followerId, followerName) {
  return createNotification(
    userId,
    'social',
    '新粉丝',
    `${followerName} 关注了你`,
    { followerId }
  );
}

async function notifyPostLiked(userId, postId, likerName) {
  return createNotification(
    userId,
    'social',
    '收到点赞',
    `${likerName} 赞了你的动态`,
    { postId }
  );
}

async function notifyPostCommented(userId, postId, commenterName, commentContent) {
  return createNotification(
    userId,
    'social',
    '收到评论',
    `${commenterName} 评论了你的动态：${commentContent}`,
    { postId }
  );
}

async function notifyCheckinReminder(userId, goalId, goalTitle) {
  return createNotification(
    userId,
    'checkin',
    '打卡提醒',
    `「${goalTitle}」今天还没打卡，快去完成吧！`,
    { goalId }
  );
}

module.exports = router;
module.exports.createNotification = createNotification;
module.exports.notifyGoalReminder = notifyGoalReminder;
module.exports.notifyGoalCompleted = notifyGoalCompleted;
module.exports.notifyGoalFailed = notifyGoalFailed;
module.exports.notifyNewFollower = notifyNewFollower;
module.exports.notifyPostLiked = notifyPostLiked;
module.exports.notifyPostCommented = notifyPostCommented;
module.exports.notifyCheckinReminder = notifyCheckinReminder;
