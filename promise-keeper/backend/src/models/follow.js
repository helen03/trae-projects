const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Follow = sequelize.define('Follow', {
    id: {
      type: DataTypes.BIGINT.UNSIGNED,
      primaryKey: true,
      autoIncrement: true
    },
    follower_id: {
      type: DataTypes.BIGINT.UNSIGNED,
      allowNull: false,
      comment: '关注者ID'
    },
    following_id: {
      type: DataTypes.BIGINT.UNSIGNED,
      allowNull: false,
      comment: '被关注者ID'
    }
  }, {
    tableName: 'follows',
    comment: '关注关系表',
    indexes: [
      { unique: true, fields: ['follower_id', 'following_id'] }
    ]
  });

  return Follow;
};
