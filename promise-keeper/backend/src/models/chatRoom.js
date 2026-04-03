module.exports = (sequelize, DataTypes) => {
  const ChatRoom = sequelize.define('ChatRoom', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    type: {
      type: DataTypes.ENUM('private', 'group'),
      allowNull: false,
      defaultValue: 'private'
    },
    name: {
      type: DataTypes.STRING(100)
    },
    avatar: {
      type: DataTypes.STRING(500)
    },
    last_message: {
      type: DataTypes.TEXT
    },
    last_message_time: {
      type: DataTypes.DATE
    },
    created_by: {
      type: DataTypes.INTEGER,
      allowNull: false
    }
  }, {
    tableName: 'chat_rooms',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  });

  return ChatRoom;
};
