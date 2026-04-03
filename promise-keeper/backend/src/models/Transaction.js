const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Transaction = sequelize.define('Transaction', {
    id: {
      type: DataTypes.BIGINT.UNSIGNED,
      primaryKey: true,
      autoIncrement: true
    },
    goal_id: {
      type: DataTypes.BIGINT.UNSIGNED,
      comment: '目标ID'
    },
    user_id: {
      type: DataTypes.BIGINT.UNSIGNED,
      allowNull: false,
      comment: '用户ID'
    },
    type: {
      type: DataTypes.STRING(20),
      allowNull: false,
      comment: '类型: service_fee/deposit/refund/donate'
    },
    amount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      comment: '金额'
    },
    status: {
      type: DataTypes.STRING(20),
      defaultValue: 'pending',
      comment: '状态: pending/success/failed'
    },
    trade_no: {
      type: DataTypes.STRING(64),
      comment: '第三方交易号'
    },
    payment_method: {
      type: DataTypes.STRING(20),
      comment: '支付方式: wechat/alipay'
    },
    remark: {
      type: DataTypes.STRING(255),
      comment: '备注'
    },
    success_at: {
      type: DataTypes.DATE,
      comment: '成功时间'
    }
  }, {
    tableName: 'transactions',
    comment: '资金交易表'
  });

  return Transaction;
};
