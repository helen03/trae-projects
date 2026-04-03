const express = require('express');
const router = express.Router();
const { Checkin, Goal, User, Achievement, Transaction } = require('../models');
const { authMiddleware } = require('../middleware/auth');
const { Op } = require('sequelize');
const llmService = require('../services/llm');

router.use(authMiddleware);

router.post('/', async (req, res) => {
  try {
    const { goalId, content, imageUrls, verifyMethod } = req.body;
    const userId = req.user.id;

    if (!goalId) {
      return res.status(400).json({
        code: 400,
        message: '请选择目标'
      });
    }

    const goal = await Goal.findOne({
      where: { id: goalId, user_id: userId }
    });

    if (!goal) {
      return res.status(404).json({
        code: 404,
        message: '目标不存在'
      });
    }

    if (goal.status !== 'active') {
      return res.status(400).json({
        code: 400,
        message: '该目标当前不能打卡'
      });
    }

    const today = new Date().toISOString().split('T')[0];
    
    const existingCheckin = await Checkin.findOne({
      where: {
        goal_id: goalId,
        checkin_date: today
      }
    });

    if (existingCheckin) {
      return res.status(400).json({
        code: 400,
        message: '今日已打卡'
      });
    }

    const checkin = await Checkin.create({
      goal_id: goalId,
      user_id: userId,
      checkin_date: today,
      checkin_time: new Date(),
      content: content || '',
      image_urls: imageUrls || [],
      verify_method: verifyMethod || 'manual',
      status: 'approved',
      approved_at: new Date()
    });

    await goal.increment('completed_days');
    await goal.increment('completed_count');

    const updatedGoal = await Goal.findByPk(goalId);
    
    if (updatedGoal.completed_days >= updatedGoal.period_days) {
      await updatedGoal.update({ status: 'completed' });
      
      await Transaction.update(
        { status: 'success', success_at: new Date() },
        { where: { goal_id: goalId, type: 'deposit' } }
      );

      await Achievement.create({
        user_id: userId,
        goal_id: goalId,
        badge_type: 'goal_complete',
        badge_name: '目标达成',
        badge_icon: '🏆'
      });
    }

    let encourage = '';
    try {
      encourage = await llmService.generateCheckinEncourage(
        updatedGoal.title,
        content,
        updatedGoal.completed_days
      );
    } catch (e) {
      console.error('生成鼓励语失败:', e);
    }

    res.json({
      code: 0,
      message: '打卡成功',
      data: {
        id: checkin.id,
        goalId: checkin.goal_id,
        checkinDate: checkin.checkin_date,
        content: checkin.content,
        status: checkin.status,
        completedDays: updatedGoal.completed_days,
        completedCount: updatedGoal.completed_count,
        encourage: encourage
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      code: 500,
      message: '打卡失败'
    });
  }
});

router.get('/today', async (req, res) => {
  try {
    const userId = req.user.id;
    const { goalId } = req.query;

    const today = new Date().toISOString().split('T')[0];

    const where = {
      user_id: userId,
      checkin_date: today
    };

    if (goalId) {
      where.goal_id = goalId;
    }

    const checkins = await Checkin.findAll({
      where,
      include: [{
        model: Goal,
        as: 'goal',
        attributes: ['id', 'title', 'type']
      }]
    });

    const goals = await Goal.findAll({
      where: {
        user_id: userId,
        status: 'active'
      },
      attributes: ['id', 'title', 'type', 'completed_days', 'period_days']
    });

    const checkedGoalIds = checkins.map(c => c.goal_id);

    const unCheckedGoals = goals.filter(g => !checkedGoalIds.includes(g.id));

    res.json({
      code: 0,
      message: 'success',
      data: {
        checked: checkins.map(c => ({
          id: c.id,
          goalId: c.goal_id,
          goalTitle: c.goal?.title,
          content: c.content,
          checkinTime: c.checkin_time
        })),
        unchecked: unCheckedGoals.map(g => ({
          goalId: g.id,
          title: g.title,
          type: g.type,
          completedDays: g.completed_days,
          periodDays: g.period_days
        }))
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      code: 500,
      message: '获取打卡状态失败'
    });
  }
});

router.get('/history', async (req, res) => {
  try {
    const userId = req.user.id;
    const { goalId, limit = 30, offset = 0 } = req.query;

    const where = { user_id: userId };
    if (goalId) {
      where.goal_id = goalId;
    }

    const checkins = await Checkin.findAndCountAll({
      where,
      include: [{
        model: Goal,
        as: 'goal',
        attributes: ['id', 'title', 'type']
      }],
      order: [['checkin_time', 'DESC']],
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

    res.json({
      code: 0,
      message: 'success',
      data: {
        total: checkins.count,
        list: checkins.rows.map(c => ({
          id: c.id,
          goalId: c.goal_id,
          goalTitle: c.goal?.title,
          checkinDate: c.checkin_date,
          checkinTime: c.checkin_time,
          content: c.content,
          status: c.status
        }))
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      code: 500,
      message: '获取打卡历史失败'
    });
  }
});

module.exports = router;
