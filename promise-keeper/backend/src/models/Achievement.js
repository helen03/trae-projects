const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Achievement = sequelize.define('Achievement', {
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
    goal_id: {
      type: DataTypes.BIGINT.UNSIGNED,
      comment: '关联目标ID'
    },
    badge_type: {
      type: DataTypes.STRING(50),
      allowNull: false,
      comment: '徽章类型'
    },
    badge_name: {
      type: DataTypes.STRING(50),
      allowNull: false,
      comment: '徽章名称'
    },
    badge_icon: {
      type: DataTypes.STRING(255),
      comment: '徽章图标'
    }
  }, {
    tableName: 'achievements',
    comment: '成就表'
  });

  return Achievement;
};
