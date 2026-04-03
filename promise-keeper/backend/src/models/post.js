const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Post = sequelize.define('Post', {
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
      allowNull: true,
      comment: '关联目标ID'
    },
    content: {
      type: DataTypes.TEXT,
      allowNull: false,
      comment: '内容'
    },
    images: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: '图片列表'
    },
    topic_id: {
      type: DataTypes.BIGINT.UNSIGNED,
      allowNull: true,
      comment: '话题ID'
    },
    visibility: {
      type: DataTypes.ENUM('public', 'following', 'private'),
      defaultValue: 'public',
      comment: '可见性'
    },
    like_count: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      comment: '点赞数'
    },
    comment_count: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      comment: '评论数'
    },
    status: {
      type: DataTypes.ENUM('pending', 'published', 'deleted'),
      defaultValue: 'published',
      comment: '状态'
    }
  }, {
    tableName: 'posts',
    comment: '动态帖子表'
  });

  return Post;
};
