const admin = require('firebase-admin');
const { DeviceToken, User } = require('../models');
const { logger } = require('./logger');

class PushNotificationService {
  constructor() {
    this.initialized = false;
  }

  init() {
    try {
      if (process.env.FIREBASE_PROJECT_ID) {
        admin.initializeApp({
          credential: admin.credential.cert({
            projectId: process.env.FIREBASE_PROJECT_ID,
            clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
            privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n')
          })
        });
        this.initialized = true;
        logger.info('Firebase initialized');
      }
    } catch (error) {
      logger.error('Firebase init failed', { error: error.message });
    }
  }

  async registerDevice(userId, deviceToken, platform, deviceInfo = {}) {
    try {
      const [token, created] = await DeviceToken.findOrCreate({
        where: { user_id: userId, device_token: deviceToken },
        defaults: {
          user_id: userId,
          device_token: deviceToken,
          platform,
          device_id: deviceInfo.deviceId,
          device_name: deviceInfo.deviceName,
          last_used_at: new Date()
        }
      });

      if (!created) {
        await token.update({
          platform,
          device_id: deviceInfo.deviceId,
          device_name: deviceInfo.deviceName,
          is_active: true,
          last_used_at: new Date()
        });
      }

      logger.info('Device registered', { userId, platform });
      return token;
    } catch (error) {
      logger.error('Register device failed', { error: error.message });
      throw error;
    }
  }

  async unregisterDevice(userId, deviceToken) {
    try {
      await DeviceToken.update(
        { is_active: false },
        { where: { user_id: userId, device_token: deviceToken } }
      );
      logger.info('Device unregistered', { userId });
    } catch (error) {
      logger.error('Unregister device failed', { error: error.message });
    }
  }

  async sendToUser(userId, notification) {
    try {
      const tokens = await DeviceToken.findAll({
        where: { user_id: userId, is_active: true }
      });

      if (tokens.length === 0) {
        logger.warn('No active devices for user', { userId });
        return { success: false, message: 'No active devices' };
      }

      const deviceTokens = tokens.map(t => t.device_token);
      return await this.sendToDevice(deviceTokens, notification);
    } catch (error) {
      logger.error('Send to user failed', { error: error.message });
      throw error;
    }
  }

  async sendToDevice(deviceTokens, notification) {
    if (!this.initialized) {
      logger.warn('Firebase not initialized, push skipped');
      return { success: false, message: 'Firebase not initialized' };
    }

    try {
      const message = {
        notification: {
          title: notification.title,
          body: notification.body
        },
        data: notification.data || {},
        tokens: Array.isArray(deviceTokens) ? deviceTokens : [deviceTokens]
      };

      const response = await admin.messaging().sendMulticast(message);

      logger.info('Push sent', { 
        successCount: response.successCount, 
        failureCount: response.failureCount 
      });

      if (response.failureCount > 0) {
        const failedTokens = [];
        response.responses.forEach((resp, idx) => {
          if (!resp.success) {
            failedTokens.push(deviceTokens[idx]);
            logger.error('Push failed for token', { 
              token: deviceTokens[idx], 
              error: resp.error 
            });
          }
        });

        await DeviceToken.update(
          { is_active: false },
          { where: { device_token: failedTokens } }
        );
      }

      return {
        success: true,
        successCount: response.successCount,
        failureCount: response.failureCount
      };
    } catch (error) {
      logger.error('Send to device failed', { error: error.message });
      throw error;
    }
  }

  async sendToTopic(topic, notification) {
    if (!this.initialized) {
      return { success: false, message: 'Firebase not initialized' };
    }

    try {
      const message = {
        notification: {
          title: notification.title,
          body: notification.body
        },
        data: notification.data || {},
        topic
      };

      const response = await admin.messaging().send(message);
      logger.info('Topic push sent', { topic, messageId: response });
      return { success: true, messageId: response };
    } catch (error) {
      logger.error('Send to topic failed', { error: error.message });
      throw error;
    }
  }

  async subscribeToTopic(userId, topic) {
    if (!this.initialized) {
      return { success: false };
    }

    try {
      const tokens = await DeviceToken.findAll({
        where: { user_id: userId, is_active: true }
      });

      for (const token of tokens) {
        await admin.messaging().subscribeToTopic(token.device_token, topic);
      }

      logger.info('Subscribed to topic', { userId, topic });
      return { success: true };
    } catch (error) {
      logger.error('Subscribe to topic failed', { error: error.message });
      throw error;
    }
  }

  async sendCheckinReminder(userId, goalTitle) {
    return this.sendToUser(userId, {
      title: '打卡提醒',
      body: `「${goalTitle}」今天还没打卡，快去完成吧！`,
      data: { type: 'checkin_reminder' }
    });
  }

  async sendGoalCompleted(userId, goalTitle, refundAmount) {
    return this.sendToUser(userId, {
      title: '🎉 恭喜完成目标！',
      body: `你已完成「${goalTitle}」，押金 ${refundAmount} 元已退还！`,
      data: { type: 'goal_completed' }
    });
  }

  async sendGoalFailed(userId, goalTitle, forfeitAmount) {
    return this.sendToUser(userId, {
      title: '目标失败',
      body: `很遗憾，「${goalTitle}」未能完成，押金 ${forfeitAmount} 元已扣除。`,
      data: { type: 'goal_failed' }
    });
  }

  async sendNewFollower(userId, followerName) {
    return this.sendToUser(userId, {
      title: '新粉丝',
      body: `${followerName} 关注了你`,
      data: { type: 'new_follower' }
    });
  }

  async sendNewMessage(userId, senderName, messagePreview) {
    return this.sendToUser(userId, {
      title: senderName,
      body: messagePreview.substring(0, 50),
      data: { type: 'new_message' }
    });
  }
}

const pushNotificationService = new PushNotificationService();

module.exports = {
  pushNotificationService,
  initPushNotification: () => pushNotificationService.init()
};
