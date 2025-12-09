const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { sendSuccess, sendError } = require('../utils/response');

// 生成JWT Token
const generateToken = (id) => {
  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    throw new Error('JWT_SECRET 环境变量未设置');
  }
  return jwt.sign({ id }, jwtSecret, {
    expiresIn: process.env.JWT_EXPIRE || '7d'
  });
};

// 用户登录
exports.login = async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return sendError(res, 400, '用户名和密码不能为空');
    }

    // 查找用户（用户名或手机号）
    const user = await User.findOne({
      $or: [{ username }, { phone: username }]
    });

    if (!user) {
      return sendError(res, 401, '用户名或密码错误');
    }

    // 验证密码
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return sendError(res, 401, '用户名或密码错误');
    }

    // 生成Token
    const token = generateToken(user._id);

    sendSuccess(res, {
      token,
      user: {
        id: user._id,
        username: user.username,
        role: user.role,
        starCoins: user.starCoins
      }
    }, '登录成功');
  } catch (error) {
    console.error('登录错误:', error);
    sendError(res, 500, '服务器错误');
  }
};

// 用户注册
exports.register = async (req, res) => {
  try {
    const { username, phone, password, role } = req.body;

    if (!username || !phone || !password) {
      return sendError(res, 400, '用户名、手机号和密码不能为空');
    }

    if (password.length < 6) {
      return sendError(res, 400, '密码长度至少6位');
    }

    if (role && !['customer', 'order_taker'].includes(role)) {
      return sendError(res, 400, '角色只能是customer或order_taker');
    }

    // 检查用户名和手机号是否已存在
    const existingUser = await User.findOne({
      $or: [{ username }, { phone }]
    });

    if (existingUser) {
      return sendError(res, 400, '用户名或手机号已存在');
    }

    // 创建用户
    const user = await User.create({
      username,
      phone,
      password,
      role: role || 'customer'
    });

    sendSuccess(res, {
      id: user._id,
      username: user.username
    }, '注册成功');
  } catch (error) {
    console.error('注册错误:', error);
    if (error.code === 11000) {
      return sendError(res, 400, '用户名或手机号已存在');
    }
    sendError(res, 500, '服务器错误');
  }
};

