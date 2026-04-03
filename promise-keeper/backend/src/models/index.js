const sequelize = require('../config/database');
const User = require('./User')(sequelize);
const Goal = require('./Goal')(sequelize);
const Checkin = require('./Checkin')(sequelize);
const Transaction = require('./Transaction')(sequelize);
const Achievement = require('./Achievement')(sequelize);
const Post = require('./Post')(sequelize);
const Comment = require('./Comment')(sequelize);
const Like = require('./Like')(sequelize);
const Follow = require('./Follow')(sequelize);
const Topic = require('./Topic')(sequelize);
const Notification = require('./notification')(sequelize);
const ChatRoom = require('./chatRoom')(sequelize);
const ChatMessage = require('./chatMessage')(sequelize);
const ChatMember = require('./chatMember')(sequelize);
const DeviceToken = require('./deviceToken')(sequelize);

User.hasMany(Goal, { foreignKey: 'user_id', as: 'goals' });
Goal.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

Goal.hasMany(Checkin, { foreignKey: 'goal_id', as: 'checkins' });
Checkin.belongsTo(Goal, { foreignKey: 'goal_id', as: 'goal' });

User.hasMany(Checkin, { foreignKey: 'user_id', as: 'checkins' });
Checkin.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

Goal.hasMany(Transaction, { foreignKey: 'goal_id', as: 'transactions' });
Transaction.belongsTo(Goal, { foreignKey: 'goal_id', as: 'goal' });

User.hasMany(Transaction, { foreignKey: 'user_id', as: 'transactions' });
Transaction.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

User.hasMany(Achievement, { foreignKey: 'user_id', as: 'achievements' });
Achievement.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

Goal.hasMany(Achievement, { foreignKey: 'goal_id', as: 'achievements' });
Achievement.belongsTo(Goal, { foreignKey: 'goal_id', as: 'goal' });

User.hasMany(Post, { foreignKey: 'user_id', as: 'posts' });
Post.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

Goal.hasMany(Post, { foreignKey: 'goal_id', as: 'posts' });
Post.belongsTo(Goal, { foreignKey: 'goal_id', as: 'goal' });

Topic.hasMany(Post, { foreignKey: 'topic_id', as: 'posts' });
Post.belongsTo(Topic, { foreignKey: 'topic_id', as: 'topic' });

Post.hasMany(Comment, { foreignKey: 'post_id', as: 'comments' });
Comment.belongsTo(Post, { foreignKey: 'post_id', as: 'post' });

User.hasMany(Comment, { foreignKey: 'user_id', as: 'comments' });
Comment.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

Comment.hasMany(Comment, { foreignKey: 'parent_id', as: 'replies' });
Comment.belongsTo(Comment, { foreignKey: 'parent_id', as: 'parent' });

User.hasMany(Like, { foreignKey: 'user_id', as: 'likes' });
Like.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

User.belongsToMany(User, { through: Follow, as: 'followers', foreignKey: 'following_id' });
User.belongsToMany(User, { through: Follow, as: 'followings', foreignKey: 'follower_id' });

User.hasMany(Notification, { foreignKey: 'user_id', as: 'notifications' });
Notification.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

User.hasMany(ChatRoom, { foreignKey: 'created_by', as: 'createdRooms' });
ChatRoom.belongsTo(User, { foreignKey: 'created_by', as: 'creator' });

ChatRoom.hasMany(ChatMessage, { foreignKey: 'room_id', as: 'messages' });
ChatMessage.belongsTo(ChatRoom, { foreignKey: 'room_id', as: 'room' });

User.hasMany(ChatMessage, { foreignKey: 'sender_id', as: 'messages' });
ChatMessage.belongsTo(User, { foreignKey: 'sender_id', as: 'sender' });

ChatRoom.belongsToMany(User, { through: ChatMember, as: 'members', foreignKey: 'room_id' });
User.belongsToMany(ChatRoom, { through: ChatMember, as: 'rooms', foreignKey: 'user_id' });

module.exports = {
  sequelize,
  User,
  Goal,
  Checkin,
  Transaction,
  Achievement,
  Post,
  Comment,
  Like,
  Follow,
  Topic,
  Notification,
  ChatRoom,
  ChatMessage,
  ChatMember,
  DeviceToken
};
