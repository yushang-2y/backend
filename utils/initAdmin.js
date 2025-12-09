const User = require('../models/User');

// 初始化一级管理员账号
const initAdmins = async () => {
  try {
    for (let i = 1; i <= 10; i++) {
      const username = `admin${i}`;
      const existingAdmin = await User.findOne({ username });
      
      if (!existingAdmin) {
        await User.create({
          username,
          phone: `1380000${String(i).padStart(4, '0')}`,
          password: '12345', // User模型的pre('save')钩子会自动加密
          role: 'admin'
        });
        
        console.log(`创建管理员账号: ${username}`);
      }
    }
    console.log('管理员账号初始化完成');
  } catch (error) {
    console.error('初始化管理员账号错误:', error);
  }
};

module.exports = initAdmins;

