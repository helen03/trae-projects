const express = require('express');
const router = express.Router();
const { Achievement, User } = require('../models');
const { authMiddleware } = require('../middleware/auth');

router.use(authMiddleware);

router.get('/', async (req, res) => {
  try {
    const userId = req.user.id;

    const achievements = await Achievement.findAll({
      where: { user_id: userId },
      order: [['created_at', 'DESC']]
    });

    const user = await User.findByPk(userId);

    res.json({
      code: 0,
      message: 'success',
      data: {
        totalPoints: user.total_points,
        badges: achievements.map(a => ({
          id: a.id,
          goalId: a.goal_id,
          badgeType: a.badge_type,
          badgeName: a.badge_name,
          badgeIcon: a.badge_icon,
          earnedAt: a.created_at
        }))
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      code: 500,
      message: '获取成就失败'
    });
  }
});

module.exports = router;
