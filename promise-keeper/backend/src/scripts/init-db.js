require('dotenv').config();
const { sequelize } = require('../models');

const initDatabase = async () => {
  try {
    console.log('正在连接数据库...');
    await sequelize.authenticate();
    console.log('数据库连接成功');

    console.log('正在同步数据库结构...');
    await sequelize.sync({ force: true });
    console.log('数据库初始化完成！');

    process.exit(0);
  } catch (error) {
    console.error('数据库初始化失败:', error);
    process.exit(1);
  }
};

initDatabase();
