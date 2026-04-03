const express = require('express');
const router = express.Router();
const { Topic, Post } = require('../models');
const { authMiddleware } = require('../middleware/auth');

router.get('/', async (req, res) => {
  try {
    const topics = await Topic.findAll({
      where: { status: 'active' },
      attributes: ['id', 'name', 'icon', 'description', 'post_count'],
      order: [['post_count', 'DESC']]
    });

    res.json({
      code: 0,
      message: 'success',
      data: topics
    });
  } catch (error) {
    console.error('获取话题列表失败:', error);
    res.json({ code: 1, message: '获取失败' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const topic = await Topic.findByPk(id, {
      attributes: ['id', 'name', 'icon', 'description', 'post_count']
    });

    if (!topic) {
      return res.json({ code: 1, message: '话题不存在' });
    }

    res.json({
      code: 0,
      message: 'success',
      data: topic
    });
  } catch (error) {
    console.error('获取话题详情失败:', error);
    res.json({ code: 1, message: '获取失败' });
  }
});

module.exports = router;
