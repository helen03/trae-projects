const { Notification, User } = require('../models');
const { logger } = require('./logger');

class PushService {
  constructor() {
    this.subscribers = new Map();
  }

  subscribe(userId, connection) {
    if (!this.subscribers.has(userId)) {
      this.subscribers.set(userId, new Set());
    }
    this.subscribers.get(userId).add(connection);
    logger.info('User subscribed to push', { userId });
  }

  unsubscribe(userId, connection) {
    if (this.subscribers.has(userId)) {
      this.subscribers.get(userId).delete(connection);
      if (this.subscribers.get(userId).size === 0) {
        this.subscribers.delete(userId);
      }
    }
    logger.info('User unsubscribed from push', { userId });
  }

  async pushToUser(userId, notification) {
    const connections = this.subscribers.get(userId);
    if (connections && connections.size > 0) {
      const message = JSON.stringify({
        type: 'notification',
        data: notification
      });

      connections.forEach(conn => {
        try {
          if (conn.readyState === 1) {
            conn.send(message);
          }
        } catch (error) {
          logger.error('Push to connection failed', { error: error.message });
        }
      });

      logger.info('Push notification sent', { userId, connections: connections.size });
      return true;
    }
    return false;
  }

  async pushToAll(notification) {
    let count = 0;
    this.subscribers.forEach((connections, userId) => {
      connections.forEach(conn => {
        try {
          if (conn.readyState === 1) {
            conn.send(JSON.stringify({
              type: 'broadcast',
              data: notification
            }));
            count++;
          }
        } catch (error) {
          logger.error('Broadcast failed', { error: error.message });
        }
      });
    });
    logger.info('Broadcast sent', { count });
    return count;
  }

  getOnlineCount() {
    return this.subscribers.size;
  }

  isOnline(userId) {
    return this.subscribers.has(userId);
  }
}

const pushService = new PushService();

async function scheduleCheckinReminders() {
  const { Goal, User } = require('../models');
  const { Op } = require('sequelize');

  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const activeGoals = await Goal.findAll({
      where: {
        status: 'active',
        end_date: { [Op.gte]: today }
      },
      include: [{ model: User, attributes: ['id', 'nickname'] }]
    });

    for (const goal of activeGoals) {
      const checkinExists = await require('../models').Checkin.findOne({
        where: {
          goal_id: goal.id,
          checkin_date: today
        }
      });

      if (!checkinExists) {
        const { createNotification } = require('../routes/notifications');
        await createNotification(
          goal.user_id,
          'checkin',
          '打卡提醒',
          `「${goal.title}」今天还没打卡，快去完成吧！`,
          { goalId: goal.id }
        );

        pushService.pushToUser(goal.user_id, {
          title: '打卡提醒',
          content: `「${goal.title}」今天还没打卡`,
          type: 'checkin'
        });
      }
    }

    logger.info('Checkin reminders sent', { count: activeGoals.length });
  } catch (error) {
    logger.error('Schedule checkin reminders failed', { error: error.message });
  }
}

async function scheduleGoalExpirationCheck() {
  const { Goal, User } = require('../models');
  const { Op } = require('sequelize');

  try {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(23, 59, 59, 999);

    const expiringGoals = await Goal.findAll({
      where: {
        status: 'active',
        end_date: {
          [Op.lte]: tomorrow
        }
      },
      include: [{ model: User, attributes: ['id', 'nickname'] }]
    });

    for (const goal of expiringGoals) {
      const { createNotification } = require('../routes/notifications');
      await createNotification(
        goal.user_id,
        'goal',
        '目标即将到期',
        `「${goal.title}」即将到期，请确保完成所有打卡！`,
        { goalId: goal.id }
      );

      pushService.pushToUser(goal.user_id, {
        title: '目标即将到期',
        content: `「${goal.title}」即将到期`,
        type: 'goal'
      });
    }

    logger.info('Goal expiration check done', { count: expiringGoals.length });
  } catch (error) {
    logger.error('Goal expiration check failed', { error: error.message });
  }
}

module.exports = {
  pushService,
  scheduleCheckinReminders,
  scheduleGoalExpirationCheck
};
