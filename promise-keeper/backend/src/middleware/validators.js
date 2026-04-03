const { body, param, query, validationResult } = require('express-validator');

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      code: 400,
      message: '输入验证失败',
      errors: errors.array().map(e => ({
        field: e.path,
        message: e.msg
      }))
    });
  }
  next();
};

const authValidators = {
  sendCode: [
    body('phone')
      .trim()
      .matches(/^1[3-9]\d{9}$/)
      .withMessage('请输入正确的手机号'),
    validate
  ],
  login: [
    body('phone')
      .trim()
      .matches(/^1[3-9]\d{9}$/)
      .withMessage('请输入正确的手机号'),
    body('code')
      .trim()
      .isLength({ min: 6, max: 6 })
      .withMessage('验证码必须是6位'),
    validate
  ]
};

const goalValidators = {
  create: [
    body('title')
      .trim()
      .isLength({ min: 2, max: 100 })
      .withMessage('目标名称长度应在2-100字符之间'),
    body('type')
      .isIn(['reading', 'fitness', 'study', 'sleep', 'other'])
      .withMessage('目标类型无效'),
    body('totalCount')
      .isInt({ min: 1, max: 1000 })
      .withMessage('总量应在1-1000之间'),
    body('periodDays')
      .isInt({ min: 1, max: 365 })
      .withMessage('周期天数应在1-365之间'),
    body('dailyTask')
      .trim()
      .isLength({ min: 1, max: 200 })
      .withMessage('每日任务描述长度应在1-200字符之间'),
    body('challengeAmount')
      .isFloat({ min: 10, max: 10000 })
      .withMessage('挑战金应在10-10000元之间'),
    validate
  ],
  update: [
    param('id')
      .isInt({ min: 1 })
      .withMessage('无效的目标ID'),
    validate
  ],
  list: [
    query('status')
      .optional()
      .isIn(['pending', 'active', 'completed', 'failed', 'cancelled'])
      .withMessage('无效的状态值'),
    query('page')
      .optional()
      .isInt({ min: 1 })
      .withMessage('页码必须大于0'),
    query('pageSize')
      .optional()
      .isInt({ min: 1, max: 50 })
      .withMessage('每页数量应在1-50之间'),
    validate
  ]
};

const checkinValidators = {
  create: [
    body('goalId')
      .isInt({ min: 1 })
      .withMessage('请选择有效的目标'),
    body('content')
      .optional()
      .trim()
      .isLength({ max: 500 })
      .withMessage('打卡内容不能超过500字符'),
    body('imageUrls')
      .optional()
      .isArray({ max: 9 })
      .withMessage('最多上传9张图片'),
    validate
  ]
};

const postValidators = {
  create: [
    body('content')
      .trim()
      .isLength({ min: 1, max: 2000 })
      .withMessage('帖子内容长度应在1-2000字符之间'),
    body('goalId')
      .optional()
      .isInt({ min: 1 })
      .withMessage('无效的目标ID'),
    body('imageUrls')
      .optional()
      .isArray({ max: 9 })
      .withMessage('最多上传9张图片'),
    validate
  ],
  feed: [
    query('page')
      .optional()
      .isInt({ min: 1 })
      .withMessage('页码必须大于0'),
    query('pageSize')
      .optional()
      .isInt({ min: 1, max: 50 })
      .withMessage('每页数量应在1-50之间'),
    validate
  ]
};

const commentValidators = {
  create: [
    body('postId')
      .isInt({ min: 1 })
      .withMessage('无效的帖子ID'),
    body('content')
      .trim()
      .isLength({ min: 1, max: 500 })
      .withMessage('评论内容长度应在1-500字符之间'),
    body('parentId')
      .optional()
      .isInt({ min: 1 })
      .withMessage('无效的父评论ID'),
    validate
  ]
};

module.exports = {
  validate,
  authValidators,
  goalValidators,
  checkinValidators,
  postValidators,
  commentValidators
};
