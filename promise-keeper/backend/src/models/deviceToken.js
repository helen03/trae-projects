module.exports = (sequelize, DataTypes) => {
  const DeviceToken = sequelize.define('DeviceToken', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    device_token: {
      type: DataTypes.STRING(500),
      allowNull: false
    },
    platform: {
      type: DataTypes.ENUM('ios', 'android', 'web'),
      allowNull: false
    },
    device_id: {
      type: DataTypes.STRING(100)
    },
    device_name: {
      type: DataTypes.STRING(100)
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      defaultValue: true
    },
    last_used_at: {
      type: DataTypes.DATE
    }
  }, {
    tableName: 'device_tokens',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    indexes: [
      { fields: ['user_id'] },
      { fields: ['device_token'] },
      { unique: true, fields: ['user_id', 'device_token'] }
    ]
  });

  return DeviceToken;
};
