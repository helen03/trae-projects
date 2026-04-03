const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Like = sequelize.define('Like', {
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
    target_type: {
      type: DataTypes.ENUM('post', 'comment'),
      allowNull: false,
      comment: '目标类型'
    },
    target_id: {
      type: DataTypes.BIGINT.UNSIGNED,
      allowNull: false,
      comment: '目标ID'
    }
  }, {
    tableName: 'likes',
    comment: '点赞表',
    indexes: [
      { unique: true, fields: ['user_id', 'target_type', 'target_id'] }
    ]
  });

  return Like;
};
