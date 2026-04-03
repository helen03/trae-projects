const express = require('express');
const router = express.Router();
const { Goal, Checkin } = require('../models');
const { authMiddleware } = require('../middleware/auth');
const llmService = require('../services/llm');
const { Op } = require('sequelize');

router.use(authMiddleware);

router.post('/checkin-encourage', async (req, res) => {
  try {
    const { goalId } = req.body;
    const userId = req.user.id;

    const goal = await Goal.findOne({
      where: { id: goalId, user_id: userId }
    });

    if (!goal) {
      return res.status(404).json({
        code: 404,
        message: '目标不存在'
      });
    }

    const today = new Date().toISOString().split('T')[0];
    const checkin = await Checkin.findOne({
      where: { goal_id: goalId, checkin_date: today }
    });

    const message = await llmService.generateCheckinEncourage(
      goal.title,
      checkin?.content || '',
      goal.completed_days
    );

    res.json({
      code: 0,
      message: 'success',
      data: { message }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      code: 500,
      message: '生成鼓励语失败'
    });
  }
});

router.post('/weekly-summary', async (req, res) => {
  try {
    const { goalId } = req.body;
    const userId = req.user.id;

    const goal = await Goal.findOne({
      where: { id: goalId, user_id: userId }
    });

    if (!goal) {
      return res.status(404).json({
        code: 404,
        message: '目标不存在'
      });
    }

    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);

    const checkins = await Checkin.findAll({
      where: {
        goal_id: goalId,
        checkin_date: { [Op.gte]: weekAgo.toISOString().split('T')[0] }
      },
      order: [['checkin_date', 'ASC']]
    });

    const message = await llmService.generateWeeklySummary(
      goal.title,
      checkins,
      goal.completed_days
    );

    res.json({
      code: 0,
      message: 'success',
      data: { message, checkinCount: checkins.length }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      code: 500,
      message: '生成周报失败'
    });
  }
});

router.post('/motivation', async (req, res) => {
  try {
    const { goalId } = req.body;
    const userId = req.user.id;

    const goal = await Goal.findOne({
      where: { id: goalId, user_id: userId }
    });

    if (!goal) {
      return res.status(404).json({
        code: 404,
        message: '目标不存在'
      });
    }

    const totalDays = Math.floor((new Date() - new Date(goal.start_date)) / (1000 * 60 * 60 * 24));
    const failedDays = totalDays - goal.completed_days;

    const message = await llmService.generateMotivation(
      goal.title,
      Math.max(0, failedDays),
      goal.completed_days
    );

    res.json({
      code: 0,
      message: 'success',
      data: { message }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      code: 500,
      message: '生成激励语失败'
    });
  }
});

router.post('/generate-post-content', async (req, res) => {
  try {
    const { goalId, keywords, style } = req.body;
    const userId = req.user.id;

    let goal = null;
    if (goalId) {
      goal = await Goal.findOne({
        where: { id: goalId, user_id: userId }
      });
    }

    const message = await llmService.generatePostContent(
      goal?.title || null,
      goal?.type || null,
      keywords || '',
      style || 'encouraging'
    );

    res.json({
      code: 0,
      message: 'success',
      data: { message }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      code: 500,
      message: '生成文案失败'
    });
  }
});

router.post('/clarify-goal', async (req, res) => {
  try {
    const { currentGoal, userInput } = req.body;
    const userId = req.user.id;

    const result = await llmService.clarifyGoal(
      currentGoal,
      userInput
    );

    res.json({
      code: 0,
      message: 'success',
      data: result
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      code: 500,
      message: '目标分析失败'
    });
  }
});

router.post('/moderate-post', async (req, res) => {
  try {
    const { content } = req.body;

    if (!content) {
      return res.status(400).json({
        code: 400,
        message: '内容不能为空'
      });
    }

    const result = await llmService.moderatePost(content);

    res.json({
      code: 0,
      message: 'success',
      data: result
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      code: 500,
      message: '审核失败'
    });
  }
});

module.exports = router;
