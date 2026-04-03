const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Topic = sequelize.define('Topic', {
    id: {
      type: DataTypes.BIGINT.UNSIGNED,
      primaryKey: true,
      autoIncrement: true
    },
    name: {
      type: DataTypes.STRING(50),
      allowNull: false,
      unique: true,
      comment: '话题名称'
    },
    icon: {
      type: DataTypes.STRING(100),
      allowNull: true,
      comment: '话题图标'
    },
    description: {
      type: DataTypes.STRING(200),
      allowNull: true,
      comment: '话题描述'
    },
    post_count: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      comment: '帖子数量'
    },
    status: {
      type: DataTypes.ENUM('active', 'disabled'),
      defaultValue: 'active',
      comment: '状态'
    }
  }, {
    tableName: 'topics',
    comment: '话题表'
  });

  return Topic;
};
