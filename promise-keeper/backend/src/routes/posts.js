const express = require('express');
const router = express.Router();
const { Post, User, Goal, Topic, Like, Comment } = require('../models');
const { authMiddleware } = require('../middleware/auth');
const { Op } = require('sequelize');
const llmService = require('../services/llm');

router.use(authMiddleware);

router.post('/', async (req, res) => {
  try {
    const userId = req.user.id;
    const { content, goalId, topicId, images, visibility } = req.body;

    if (!content || content.trim().length === 0) {
      return res.json({ code: 1, message: '内容不能为空' });
    }

    if (content.length > 1000) {
      return res.json({ code: 1, message: '内容长度不能超过1000字' });
    }

    const moderationResult = await llmService.moderatePost(content);
    
    if (!moderationResult.isValid) {
      return res.json({ 
        code: 2, 
        message: '内容审核未通过', 
        data: { 
          moderation: moderationResult 
        } 
      });
    }

    if (moderationResult.suggestion === '需要修改') {
      return res.json({ 
        code: 2, 
        message: '内容需要修改', 
        data: { 
          moderation: moderationResult 
        } 
      });
    }

    const post = await Post.create({
      user_id: userId,
      goal_id: goalId || null,
      topic_id: topicId || null,
      content: content.trim(),
      images: images || [],
      visibility: visibility || 'public'
    });

    const postWithUser = await Post.findOne({
      where: { id: post.id },
      include: [
        { model: User, as: 'user', attributes: ['id', 'nickname', 'avatar'] },
        { model: Goal, as: 'goal', attributes: ['id', 'title', 'type'] },
        { model: Topic, as: 'topic', attributes: ['id', 'name', 'icon'] }
      ]
    });

    res.json({
      code: 0,
      message: '发布成功',
      data: formatPost(postWithUser)
    });
  } catch (error) {
    console.error('发布帖子失败:', error);
    console.error('错误详情:', error.message, error.stack);
    res.json({ code: 1, message: '发布失败，请稍后重试' });
  }
});

router.get('/feed', async (req, res) => {
  try {
    const userId = req.user.id;
    const { type = 'all', topicId, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    let where = { status: 'published' };

    if (type === 'following') {
      const { Follow } = require('../models');
      const followings = await Follow.findAll({
        where: { follower_id: userId },
        attributes: ['following_id']
      });
      const followingIds = followings.map(f => f.following_id);
      where.user_id = { [Op.in]: followingIds };
    }

    if (topicId) {
      where.topic_id = topicId;
    }

    if (type === 'my') {
      where.user_id = userId;
    }

    const { count, rows: posts } = await Post.findAndCountAll({
      where,
      include: [
        { model: User, as: 'user', attributes: ['id', 'nickname', 'avatar'] },
        { model: Goal, as: 'goal', attributes: ['id', 'title', 'type', 'completed_days', 'period_days'] },
        { model: Topic, as: 'topic', attributes: ['id', 'name', 'icon'] }
      ],
      order: [['created_at', 'DESC']],
      limit: parseInt(limit),
      offset
    });

    const { Like } = require('../models');
    const postIds = posts.map(p => p.id);
    const likedPosts = await Like.findAll({
      where: {
        user_id: userId,
        target_type: 'post',
        target_id: { [Op.in]: postIds }
      }
    });
    const likedPostIds = new Set(likedPosts.map(l => l.target_id));

    const formattedPosts = posts.map(post => ({
      ...formatPost(post),
      isLiked: likedPostIds.has(post.id)
    }));

    res.json({
      code: 0,
      message: 'success',
      data: {
        list: formattedPosts,
        total: count,
        page: parseInt(page),
        limit: parseInt(limit)
      }
    });
  } catch (error) {
    console.error('获取动态失败:', error);
    res.json({ code: 1, message: '获取动态失败' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const post = await Post.findOne({
      where: { id, status: 'published' },
      include: [
        { model: User, as: 'user', attributes: ['id', 'nickname', 'avatar'] },
        { model: Goal, as: 'goal', attributes: ['id', 'title', 'type', 'completed_days', 'period_days'] },
        { model: Topic, as: 'topic', attributes: ['id', 'name', 'icon'] }
      ]
    });

    if (!post) {
      return res.json({ code: 1, message: '帖子不存在' });
    }

    const { Like } = require('../models');
    const isLiked = await Like.findOne({
      where: { user_id: userId, target_type: 'post', target_id: id }
    });

    res.json({
      code: 0,
      message: 'success',
      data: { ...formatPost(post), isLiked: !!isLiked }
    });
  } catch (error) {
    console.error('获取帖子详情失败:', error);
    res.json({ code: 1, message: '获取详情失败' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const post = await Post.findOne({ where: { id, user_id: userId } });

    if (!post) {
      return res.json({ code: 1, message: '帖子不存在' });
    }

    await post.update({ status: 'deleted' });

    res.json({ code: 0, message: '删除成功' });
  } catch (error) {
    console.error('删除帖子失败:', error);
    res.json({ code: 1, message: '删除失败' });
  }
});

function formatPost(post) {
  if (!post) return null;
  return {
    id: post.id,
    content: post.content,
    images: post.images || [],
    visibility: post.visibility,
    likeCount: post.like_count,
    commentCount: post.comment_count,
    createdAt: post.created_at,
    user: post.user ? {
      id: post.user.id,
      nickname: post.user.nickname,
      avatar: post.user.avatar
    } : null,
    goal: post.goal ? {
      id: post.goal.id,
      title: post.goal.title,
      type: post.goal.type,
      progress: `${post.goal.completed_days}/${post.goal.period_days}`
    } : null,
    topic: post.topic ? {
      id: post.topic.id,
      name: post.topic.name,
      icon: post.topic.icon
    } : null
  };
}

module.exports = router;
