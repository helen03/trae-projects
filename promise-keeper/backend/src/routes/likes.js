const express = require('express');
const router = express.Router();
const { Like, Post, Comment } = require('../models');
const { authMiddleware } = require('../middleware/auth');
const { Op } = require('sequelize');

router.use(authMiddleware);

router.post('/', async (req, res) => {
  try {
    const userId = req.user.id;
    const { targetType, targetId } = req.body;

    if (!targetType || !targetId) {
      return res.json({ code: 1, message: '参数不完整' });
    }

    if (!['post', 'comment'].includes(targetType)) {
      return res.json({ code: 1, message: '无效的目标类型' });
    }

    const existingLike = await Like.findOne({
      where: {
        user_id: userId,
        target_type: targetType,
        target_id: targetId
      }
    });

    if (existingLike) {
      await existingLike.destroy();

      if (targetType === 'post') {
        await Post.decrement('like_count', { where: { id: targetId } });
      } else if (targetType === 'comment') {
        await Comment.decrement('like_count', { where: { id: targetId } });
      }

      return res.json({
        code: 0,
        message: '取消点赞成功',
        data: { liked: false }
      });
    }

    await Like.create({
      user_id: userId,
      target_type: targetType,
      target_id: targetId
    });

    if (targetType === 'post') {
      await Post.increment('like_count', { where: { id: targetId } });
    } else if (targetType === 'comment') {
      await Comment.increment('like_count', { where: { id: targetId } });
    }

    res.json({
      code: 0,
      message: '点赞成功',
      data: { liked: true }
    });
  } catch (error) {
    console.error('点赞操作失败:', error);
    res.json({ code: 1, message: '操作失败' });
  }
});

module.exports = router;
