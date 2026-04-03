const express = require('express');
const router = express.Router();
const { Follow, User, Goal, Achievement } = require('../models');
const { authMiddleware } = require('../middleware/auth');
const { Op } = require('sequelize');

router.use(authMiddleware);

router.post('/follow', async (req, res) => {
  try {
    const userId = req.user.id;
    const { followingId } = req.body;

    if (!followingId) {
      return res.json({ code: 1, message: '参数不完整' });
    }

    if (userId === followingId) {
      return res.json({ code: 1, message: '不能关注自己' });
    }

    const targetUser = await User.findByPk(followingId);
    if (!targetUser) {
      return res.json({ code: 1, message: '用户不存在' });
    }

    const existingFollow = await Follow.findOne({
      where: { follower_id: userId, following_id: followingId }
    });

    if (existingFollow) {
      return res.json({ code: 1, message: '已经关注了' });
    }

    await Follow.create({
      follower_id: userId,
      following_id: followingId
    });

    res.json({ code: 0, message: '关注成功', data: { followed: true } });
  } catch (error) {
    console.error('关注失败:', error);
    res.json({ code: 1, message: '关注失败' });
  }
});

router.post('/unfollow', async (req, res) => {
  try {
    const userId = req.user.id;
    const { followingId } = req.body;

    if (!followingId) {
      return res.json({ code: 1, message: '参数不完整' });
    }

    const follow = await Follow.findOne({
      where: { follower_id: userId, following_id: followingId }
    });

    if (!follow) {
      return res.json({ code: 1, message: '尚未关注' });
    }

    await follow.destroy();

    res.json({ code: 0, message: '取消关注成功', data: { followed: false } });
  } catch (error) {
    console.error('取消关注失败:', error);
    res.json({ code: 1, message: '操作失败' });
  }
});

router.get('/followings/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const currentUserId = req.user.id;
    const { page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    const { count, rows: follows } = await Follow.findAndCountAll({
      where: { follower_id: userId },
      include: [{
        model: User,
        as: 'following',
        attributes: ['id', 'nickname', 'avatar', 'bio']
      }],
      limit: parseInt(limit),
      offset
    });

    const followingIds = follows.map(f => f.following_id);
    const mutualFollows = await Follow.findAll({
      where: {
        follower_id: currentUserId,
        following_id: { [Op.in]: followingIds }
      },
      attributes: ['following_id']
    });
    const mutualSet = new Set(mutualFollows.map(f => f.following_id));

    const list = follows.map(f => ({
      id: f.following.id,
      nickname: f.following.nickname,
      avatar: f.following.avatar,
      bio: f.following.bio,
      isFollowing: true,
      isMutual: mutualSet.has(f.following.id)
    }));

    res.json({
      code: 0,
      message: 'success',
      data: { list, total: count, page: parseInt(page), limit: parseInt(limit) }
    });
  } catch (error) {
    console.error('获取关注列表失败:', error);
    res.json({ code: 1, message: '获取失败' });
  }
});

router.get('/followers/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const currentUserId = req.user.id;
    const { page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    const { count, rows: follows } = await Follow.findAndCountAll({
      where: { following_id: userId },
      include: [{
        model: User,
        as: 'follower',
        attributes: ['id', 'nickname', 'avatar', 'bio']
      }],
      limit: parseInt(limit),
      offset
    });

    const followerIds = follows.map(f => f.follower_id);
    const followingBack = await Follow.findAll({
      where: {
        follower_id: currentUserId,
        following_id: { [Op.in]: followerIds }
      },
      attributes: ['following_id']
    });
    const followingBackSet = new Set(followingBack.map(f => f.following_id));

    const list = follows.map(f => ({
      id: f.follower.id,
      nickname: f.follower.nickname,
      avatar: f.follower.avatar,
      bio: f.follower.bio,
      isFollowing: followingBackSet.has(f.follower.id),
      isMutual: false
    }));

    res.json({
      code: 0,
      message: 'success',
      data: { list, total: count, page: parseInt(page), limit: parseInt(limit) }
    });
  } catch (error) {
    console.error('获取粉丝列表失败:', error);
    res.json({ code: 1, message: '获取失败' });
  }
});

router.get('/check/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const currentUserId = req.user.id;

    const follow = await Follow.findOne({
      where: { follower_id: currentUserId, following_id: userId }
    });

    res.json({
      code: 0,
      message: 'success',
      data: { isFollowing: !!follow }
    });
  } catch (error) {
    console.error('检查关注状态失败:', error);
    res.json({ code: 1, message: '检查失败' });
  }
});

module.exports = router;
