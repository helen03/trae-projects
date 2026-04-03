module.exports = (sequelize, DataTypes) => {
  const ChatMember = sequelize.define('ChatMember', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    room_id: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    last_read_at: {
      type: DataTypes.DATE
    },
    unread_count: {
      type: DataTypes.INTEGER,
      defaultValue: 0
    },
    muted: {
      type: DataTypes.BOOLEAN,
      defaultValue: false
    }
  }, {
    tableName: 'chat_members',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    indexes: [
      { fields: ['room_id', 'user_id'], unique: true }
    ]
  });

  return ChatMember;
};
