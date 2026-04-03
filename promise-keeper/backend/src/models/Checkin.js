const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Checkin = sequelize.define('Checkin', {
    id: {
      type: DataTypes.BIGINT.UNSIGNED,
      primaryKey: true,
      autoIncrement: true
    },
    goal_id: {
      type: DataTypes.BIGINT.UNSIGNED,
      allowNull: false,
      comment: '目标ID'
    },
    user_id: {
      type: DataTypes.BIGINT.UNSIGNED,
      allowNull: false,
      comment: '用户ID'
    },
    checkin_date: {
      type: DataTypes.DATEONLY,
      allowNull: false,
      comment: '打卡日期'
    },
    checkin_time: {
      type: DataTypes.DATE,
      allowNull: false,
      comment: '打卡时间'
    },
    content: {
      type: DataTypes.TEXT,
      comment: '打卡内容'
    },
    image_urls: {
      type: DataTypes.JSON,
      comment: '图片URL数组'
    },
    verify_method: {
      type: DataTypes.STRING(20),
      defaultValue: 'manual',
      comment: '验证方式: manual/photo/timer'
    },
    status: {
      type: DataTypes.STRING(20),
      defaultValue: 'approved',
      comment: '状态: pending/approved/rejected'
    },
    approved_at: {
      type: DataTypes.DATE,
      comment: '审核通过时间'
    }
  }, {
    tableName: 'checkins',
    comment: '打卡记录表',
    indexes: [
      {
        unique: true,
        fields: ['goal_id', 'checkin_date']
      }
    ]
  });

  return Checkin;
};
