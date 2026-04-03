const express = require('express');
const router = express.Router();
const { Goal, User, Transaction } = require('../models');
const { authMiddleware } = require('../middleware/auth');
const { goalValidators } = require('../middleware/validators');
const { v4: uuidv4 } = require('uuid');

router.use(authMiddleware);

const asyncHandler = fn => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

router.post('/', goalValidators.create, asyncHandler(async (req, res) => {
  const { 
    title, 
    type, 
    description, 
    totalCount, 
    periodDays, 
    dailyTask, 
    challengeAmount,
    startDate 
  } = req.body;
  
  const userId = req.user.id;

  const activeGoalsCount = await Goal.count({
    where: { user_id: userId, status: 'active' }
  });
  
  if (activeGoalsCount >= 5) {
    return res.status(400).json({
      code: 400,
      message: '最多同时进行5个目标'
    });
  }

  const serviceFee = Math.max(5, Math.round(challengeAmount * 0.1));
  const deposit = challengeAmount - serviceFee;

  const start = startDate ? new Date(startDate) : new Date();
  const end = new Date(start);
  end.setDate(end.getDate() + parseInt(periodDays));

  const goal = await Goal.create({
    user_id: userId,
    title,
    type,
    description,
    total_count: totalCount,
    period_days: periodDays,
    daily_task: dailyTask,
    challenge_amount: challengeAmount,
    service_fee: serviceFee,
    deposit: deposit,
    status: 'pending',
    start_date: start,
    end_date: end,
    payment_status: 'unpaid'
  });

  res.status(201).json({
    code: 0,
    message: '目标创建成功',
    data: formatGoal(goal)
  });
}));

router.get('/', goalValidators.list, asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const { status, page = 1, pageSize = 10 } = req.query;
  const offset = (parseInt(page) - 1) * parseInt(pageSize);

  const where = { user_id: userId };
  if (status) {
    where.status = status;
  }

  const { count, rows } = await Goal.findAndCountAll({
    where,
    order: [['created_at', 'DESC']],
    limit: parseInt(pageSize),
    offset
  });

  res.json({
    code: 0,
    message: 'success',
    data: {
      list: rows.map(formatGoal),
      pagination: {
        total: count,
        page: parseInt(page),
        pageSize: parseInt(pageSize),
        totalPages: Math.ceil(count / parseInt(pageSize))
      }
    }
  });
}));

router.get('/:id', goalValidators.update, asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const goalId = req.params.id;

  const goal = await Goal.findOne({
    where: { id: goalId, user_id: userId }
  });

  if (!goal) {
    return res.status(404).json({
      code: 404,
      message: '目标不存在'
    });
  }

  res.json({
    code: 0,
    message: 'success',
    data: formatGoal(goal)
  });
}));

router.delete('/:id', goalValidators.update, asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const goalId = req.params.id;

  const goal = await Goal.findOne({
    where: { id: goalId, user_id: userId }
  });

  if (!goal) {
    return res.status(404).json({
      code: 404,
      message: '目标不存在'
    });
  }

  if (goal.payment_status === 'paid') {
    return res.status(400).json({
      code: 400,
      message: '已支付的目标不能删除'
    });
  }

  await goal.destroy();

  res.json({
    code: 0,
    message: '删除成功'
  });
}));

router.post('/:id/pay', goalValidators.update, asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const goalId = req.params.id;

  const goal = await Goal.findOne({
    where: { id: goalId, user_id: userId }
  });

  if (!goal) {
    return res.status(404).json({
      code: 404,
      message: '目标不存在'
    });
  }

  if (goal.payment_status === 'paid') {
    return res.status(400).json({
      code: 400,
      message: '该目标已支付'
    });
  }

  const orderNo = `PK${Date.now()}${Math.random().toString(36).substr(2, 9)}`;

  await Transaction.create({
    goal_id: goalId,
    user_id: userId,
    type: 'service_fee',
    amount: goal.service_fee,
    status: 'success',
    trade_no: orderNo,
    payment_method: 'mock',
    success_at: new Date()
  });

  await Transaction.create({
    goal_id: goalId,
    user_id: userId,
    type: 'deposit',
    amount: goal.deposit,
    status: 'pending',
    trade_no: `${orderNo}_deposit`,
    payment_method: 'mock'
  });

  await goal.update({
    payment_status: 'paid',
    payment_time: new Date(),
    status: 'active'
  });

  res.json({
    code: 0,
    message: '支付成功',
    data: {
      orderNo,
      goalId: goal.id,
      amount: parseFloat(goal.challenge_amount),
      status: 'paid'
    }
  });
}));

router.post('/:id/cancel', goalValidators.update, asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const goalId = req.params.id;

  const goal = await Goal.findOne({
    where: { id: goalId, user_id: userId }
  });

  if (!goal) {
    return res.status(404).json({
      code: 404,
      message: '目标不存在'
    });
  }

  if (goal.payment_status === 'paid') {
    return res.status(400).json({
      code: 400,
      message: '已支付的目标不能取消'
    });
  }

  await goal.update({ status: 'cancelled' });

  res.json({
    code: 0,
    message: '取消成功'
  });
}));

function formatGoal(g) {
  return {
    id: g.id,
    title: g.title,
    type: g.type,
    description: g.description,
    totalCount: g.total_count,
    periodDays: g.period_days,
    dailyTask: g.daily_task,
    challengeAmount: parseFloat(g.challenge_amount),
    serviceFee: parseFloat(g.service_fee),
    deposit: parseFloat(g.deposit),
    status: g.status,
    startDate: g.start_date,
    endDate: g.end_date,
    completedDays: g.completed_days,
    completedCount: g.completed_count,
    paymentStatus: g.payment_status,
    createdAt: g.created_at
  };
}

module.exports = router;
