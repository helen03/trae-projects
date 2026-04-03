const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const { sequelize, User, Goal, Checkin, Transaction, Post, Follow } = require('../models');
const { logger } = require('../utils/logger');

router.get('/overview', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;

    const [goals, checkins, transactions] = await Promise.all([
      Goal.findAll({
        where: { user_id: userId },
        attributes: ['status', 'target_days', 'completed_days']
      }),
      Checkin.count({ where: { user_id: userId } }),
      Transaction.findAll({
        where: { user_id: userId },
        attributes: ['type', 'amount', 'status']
      })
    ]);

    const stats = {
      goals: {
        total: goals.length,
        active: goals.filter(g => g.status === 'active').length,
        completed: goals.filter(g => g.status === 'completed').length,
        failed: goals.filter(g => g.status === 'failed').length
      },
      checkins: {
        total: checkins
      },
      finance: {
        totalDeposit: transactions
          .filter(t => t.type === 'deposit')
          .reduce((sum, t) => sum + t.amount, 0),
        totalRefund: transactions
          .filter(t => t.type === 'refund')
          .reduce((sum, t) => sum + t.amount, 0),
        totalForfeit: transactions
          .filter(t => t.type === 'forfeit')
          .reduce((sum, t) => sum + t.amount, 0)
      }
    };

    res.json({ success: true, data: stats });
  } catch (error) {
    logger.error('Get overview stats failed', { error: error.message });
    res.status(500).json({ success: false, message: '获取统计失败' });
  }
});

router.get('/goals/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const goal = await Goal.findOne({
      where: { id, user_id: userId },
      include: [{
        model: Checkin,
        attributes: ['id', 'checkin_date', 'status', 'content']
      }]
    });

    if (!goal) {
      return res.status(404).json({ success: false, message: '目标不存在' });
    }

    const checkins = goal.Checkins || [];
    const totalDays = goal.target_days;
    const completedDays = checkins.filter(c => c.status === 'success').length;
    const failedDays = checkins.filter(c => c.status === 'failed').length;
    const pendingDays = totalDays - checkins.length;

    const progress = totalDays > 0 ? Math.round((completedDays / totalDays) * 100) : 0;

    const streaks = calculateStreaks(checkins.map(c => ({
      date: c.checkin_date,
      status: c.status
    })));

    const stats = {
      goal: {
        id: goal.id,
        title: goal.title,
        status: goal.status,
        targetDays: totalDays,
        completedDays,
        failedDays,
        pendingDays,
        progress
      },
      streaks: {
        current: streaks.current,
        longest: streaks.longest
      },
      checkins: checkins.map(c => ({
        id: c.id,
        date: c.checkin_date,
        status: c.status,
        content: c.content
      }))
    };

    res.json({ success: true, data: stats });
  } catch (error) {
    logger.error('Get goal stats failed', { error: error.message });
    res.status(500).json({ success: false, message: '获取统计失败' });
  }
});

router.get('/trend', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const { days = 30 } = req.query;

    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(days));

    const checkins = await Checkin.findAll({
      where: {
        user_id: userId,
        checkin_date: {
          [sequelize.Op.between]: [startDate, endDate]
        }
      },
      attributes: ['checkin_date', 'status'],
      order: [['checkin_date', 'ASC']]
    });

    const dailyStats = {};
    for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
      const dateStr = d.toISOString().split('T')[0];
      dailyStats[dateStr] = { date: dateStr, total: 0, success: 0, failed: 0 };
    }

    checkins.forEach(c => {
      const dateStr = c.checkin_date.toISOString().split('T')[0];
      if (dailyStats[dateStr]) {
        dailyStats[dateStr].total++;
        if (c.status === 'success') {
          dailyStats[dateStr].success++;
        } else if (c.status === 'failed') {
          dailyStats[dateStr].failed++;
        }
      }
    });

    const trend = Object.values(dailyStats);

    res.json({ success: true, data: { trend, days: parseInt(days) } });
  } catch (error) {
    logger.error('Get trend stats failed', { error: error.message });
    res.status(500).json({ success: false, message: '获取趋势失败' });
  }
});

router.get('/leaderboard', async (req, res) => {
  try {
    const { type = 'checkins', limit = 10 } = req.query;

    let leaderboard = [];

    if (type === 'checkins') {
      const result = await Checkin.findAll({
        attributes: [
          'user_id',
          [sequelize.fn('COUNT', sequelize.col('id')), 'count']
        ],
        where: { status: 'success' },
        group: ['user_id'],
        order: [[sequelize.literal('count'), 'DESC']],
        limit: parseInt(limit),
        include: [{
          model: User,
          attributes: ['id', 'nickname', 'avatar']
        }]
      });

      leaderboard = result.map((r, index) => ({
        rank: index + 1,
        user: r.User,
        count: parseInt(r.dataValues.count)
      }));
    } else if (type === 'goals') {
      const result = await Goal.findAll({
        attributes: [
          'user_id',
          [sequelize.fn('COUNT', sequelize.col('id')), 'count']
        ],
        where: { status: 'completed' },
        group: ['user_id'],
        order: [[sequelize.literal('count'), 'DESC']],
        limit: parseInt(limit),
        include: [{
          model: User,
          attributes: ['id', 'nickname', 'avatar']
        }]
      });

      leaderboard = result.map((r, index) => ({
        rank: index + 1,
        user: r.User,
        count: parseInt(r.dataValues.count)
      }));
    } else if (type === 'streak') {
      const users = await User.findAll({
        attributes: ['id', 'nickname', 'avatar', 'current_streak'],
        order: [['current_streak', 'DESC']],
        limit: parseInt(limit)
      });

      leaderboard = users.map((u, index) => ({
        rank: index + 1,
        user: { id: u.id, nickname: u.nickname, avatar: u.avatar },
        count: u.current_streak
      }));
    }

    res.json({ success: true, data: leaderboard });
  } catch (error) {
    logger.error('Get leaderboard failed', { error: error.message });
    res.status(500).json({ success: false, message: '获取排行榜失败' });
  }
});

router.get('/platform', async (req, res) => {
  try {
    const [totalUsers, totalGoals, totalCheckins, totalPosts] = await Promise.all([
      User.count(),
      Goal.count(),
      Checkin.count(),
      Post.count()
    ]);

    const activeUsersToday = await User.count({
      where: {
        last_login: {
          [sequelize.Op.gte]: new Date(new Date().setHours(0, 0, 0, 0))
        }
      }
    });

    const goalsCompletedToday = await Goal.count({
      where: {
        status: 'completed',
        updated_at: {
          [sequelize.Op.gte]: new Date(new Date().setHours(0, 0, 0, 0))
        }
      }
    });

    const checkinsToday = await Checkin.count({
      where: {
        checkin_date: {
          [sequelize.Op.gte]: new Date(new Date().setHours(0, 0, 0, 0))
        }
      }
    });

    const stats = {
      users: {
        total: totalUsers,
        activeToday: activeUsersToday
      },
      goals: {
        total: totalGoals,
        completedToday: goalsCompletedToday
      },
      checkins: {
        total: totalCheckins,
        today: checkinsToday
      },
      posts: {
        total: totalPosts
      }
    };

    res.json({ success: true, data: stats });
  } catch (error) {
    logger.error('Get platform stats failed', { error: error.message });
    res.status(500).json({ success: false, message: '获取平台统计失败' });
  }
});

function calculateStreaks(checkins) {
  if (!checkins || checkins.length === 0) {
    return { current: 0, longest: 0 };
  }

  const sortedCheckins = checkins
    .filter(c => c.status === 'success')
    .sort((a, b) => new Date(a.date) - new Date(b.date));

  if (sortedCheckins.length === 0) {
    return { current: 0, longest: 0 };
  }

  let currentStreak = 0;
  let longestStreak = 0;
  let tempStreak = 1;

  for (let i = 1; i < sortedCheckins.length; i++) {
    const prevDate = new Date(sortedCheckins[i - 1].date);
    const currDate = new Date(sortedCheckins[i].date);
    const diffDays = Math.floor((currDate - prevDate) / (1000 * 60 * 60 * 24));

    if (diffDays === 1) {
      tempStreak++;
    } else {
      longestStreak = Math.max(longestStreak, tempStreak);
      tempStreak = 1;
    }
  }

  longestStreak = Math.max(longestStreak, tempStreak);

  const lastCheckin = new Date(sortedCheckins[sortedCheckins.length - 1].date);
  const today = new Date();
  const daysSinceLastCheckin = Math.floor((today - lastCheckin) / (1000 * 60 * 60 * 24));

  if (daysSinceLastCheckin <= 1) {
    currentStreak = tempStreak;
  }

  return { current: currentStreak, longest: longestStreak };
}

module.exports = router;
