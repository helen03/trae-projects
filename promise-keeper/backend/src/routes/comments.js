const express = require('express');
const router = express.Router();
const { Comment, Post, User, Like } = require('../models');
const { authMiddleware } = require('../middleware/auth');
const { Op } = require('sequelize');

router.use(authMiddleware);

router.post('/', async (req, res) => {
  try {
    const userId = req.user.id;
    const { postId, content, parentId } = req.body;

    if (!content || content.trim().length === 0) {
      return res.json({ code: 1, message: '评论内容不能为空' });
    }

    if (content.length > 500) {
      return res.json({ code: 1, message: '评论内容不能超过500字' });
    }

    const post = await Post.findByPk(postId);
    if (!post || post.status !== 'published') {
      return res.json({ code: 1, message: '帖子不存在' });
    }

    const comment = await Comment.create({
      post_id: postId,
      user_id: userId,
      parent_id: parentId || null,
      content: content.trim()
    });

    await Post.increment('comment_count', { where: { id: postId } });

    const commentWithUser = await Comment.findOne({
      where: { id: comment.id },
      include: [
        { model: User, as: 'user', attributes: ['id', 'nickname', 'avatar'] }
      ]
    });

    res.json({
      code: 0,
      message: '评论成功',
      data: formatComment(commentWithUser)
    });
  } catch (error) {
    console.error('评论失败:', error);
    res.json({ code: 1, message: '评论失败，请稍后重试' });
  }
});

router.get('/post/:postId', async (req, res) => {
  try {
    const { postId } = req.params;
    const userId = req.user.id;
    const { page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    const { count, rows: comments } = await Comment.findAndCountAll({
      where: { post_id: postId, parent_id: null, status: 'active' },
      include: [
        { model: User, as: 'user', attributes: ['id', 'nickname', 'avatar'] },
        {
          model: Comment,
          as: 'replies',
          include: [
            { model: User, as: 'user', attributes: ['id', 'nickname', 'avatar'] }
          ]
        }
      ],
      order: [['created_at', 'DESC']],
      limit: parseInt(limit),
      offset
    });

    const commentIds = comments.map(c => c.id);
    const likedComments = await Like.findAll({
      where: {
        user_id: userId,
        target_type: 'comment',
        target_id: { [Op.in]: commentIds }
      }
    });
    const likedCommentIds = new Set(likedComments.map(l => l.target_id));

    const formattedComments = comments.map(comment => ({
      ...formatComment(comment),
      isLiked: likedCommentIds.has(comment.id),
      replies: (comment.replies || []).map(reply => ({
        ...formatComment(reply),
        isLiked: likedCommentIds.has(reply.id)
      }))
    }));

    res.json({
      code: 0,
      message: 'success',
      data: {
        list: formattedComments,
        total: count,
        page: parseInt(page),
        limit: parseInt(limit)
      }
    });
  } catch (error) {
    console.error('获取评论失败:', error);
    res.json({ code: 1, message: '获取评论失败' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const comment = await Comment.findOne({ where: { id, user_id: userId } });

    if (!comment) {
      return res.json({ code: 1, message: '评论不存在' });
    }

    await comment.update({ status: 'deleted', content: '[已删除]' });

    await Post.decrement('comment_count', { where: { id: comment.post_id } });

    res.json({ code: 0, message: '删除成功' });
  } catch (error) {
    console.error('删除评论失败:', error);
    res.json({ code: 1, message: '删除失败' });
  }
});

function formatComment(comment) {
  if (!comment) return null;
  return {
    id: comment.id,
    postId: comment.post_id,
    parentId: comment.parent_id,
    content: comment.content,
    likeCount: comment.like_count,
    createdAt: comment.created_at,
    user: comment.user ? {
      id: comment.user.id,
      nickname: comment.user.nickname,
      avatar: comment.user.avatar
    } : null
  };
}

module.exports = router;
