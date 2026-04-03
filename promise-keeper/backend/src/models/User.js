const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const User = sequelize.define('User', {
    id: {
      type: DataTypes.BIGINT.UNSIGNED,
      primaryKey: true,
      autoIncrement: true
    },
    phone: {
      type: DataTypes.STRING(20),
      allowNull: false,
      unique: true,
      comment: '手机号'
    },
    nickname: {
      type: DataTypes.STRING(50),
      comment: '昵称'
    },
    avatar: {
      type: DataTypes.STRING(255),
      comment: '头像URL'
    },
    is_member: {
      type: DataTypes.TINYINT,
      defaultValue: 0,
      comment: '是否会员: 0-否, 1-是'
    },
    member_expire_at: {
      type: DataTypes.DATE,
      comment: '会员过期时间'
    },
    total_points: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      comment: '积分'
    },
    bio: {
      type: DataTypes.STRING(200),
      comment: '个人简介'
    }
  }, {
    tableName: 'users',
    comment: '用户表'
  });

  return User;
};
