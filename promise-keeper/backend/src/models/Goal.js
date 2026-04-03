const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Goal = sequelize.define('Goal', {
    id: {
      type: DataTypes.BIGINT.UNSIGNED,
      primaryKey: true,
      autoIncrement: true
    },
    user_id: {
      type: DataTypes.BIGINT.UNSIGNED,
      allowNull: false,
      comment: '用户ID'
    },
    title: {
      type: DataTypes.STRING(100),
      allowNull: false,
      comment: '目标名称'
    },
    type: {
      type: DataTypes.STRING(20),
      allowNull: false,
      comment: '目标类型: reading/fitness/study/sleep'
    },
    description: {
      type: DataTypes.TEXT,
      comment: '目标描述'
    },
    total_count: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: '总量(如200本书)'
    },
    period_days: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: '周期天数(如300天)'
    },
    daily_task: {
      type: DataTypes.STRING(100),
      allowNull: false,
      comment: '每日任务描述'
    },
    challenge_amount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      comment: '挑战金金额'
    },
    service_fee: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      comment: '服务费'
    },
    deposit: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      comment: '保证金'
    },
    status: {
      type: DataTypes.STRING(20),
      defaultValue: 'pending',
      comment: '状态: pending/active/completed/failed/cancelled'
    },
    start_date: {
      type: DataTypes.DATEONLY,
      comment: '开始日期'
    },
    end_date: {
      type: DataTypes.DATEONLY,
      comment: '结束日期'
    },
    completed_days: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      comment: '已完成天数'
    },
    completed_count: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      comment: '已完成量'
    },
    post_count: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      comment: '帖子数量'
    },
    payment_status: {
      type: DataTypes.STRING(20),
      defaultValue: 'unpaid',
      comment: '支付状态: unpaid/paid'
    },
    payment_time: {
      type: DataTypes.DATE,
      comment: '支付时间'
    }
  }, {
    tableName: 'goals',
    comment: '目标表'
  });

  return Goal;
};
