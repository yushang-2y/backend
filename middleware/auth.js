const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { sendError } = require('../utils/response');

// JWT认证中间件
const authenticate = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    
    if (!token) {
      return sendError(res, 401, '未授权，请先登录');
    }

    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) {
      return sendError(res, 500, '服务器配置错误: JWT_SECRET 未设置');
    }
    const decoded = jwt.verify(token, jwtSecret);
    const user = await User.findById(decoded.id).select('-password');
    
    if (!user) {
      return sendError(res, 401, '用户不存在');
    }

    req.user = user;
    next();
  } catch (error) {
    return sendError(res, 401, 'Token无效或已过期');
  }
};

// 权限检查中间件
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return sendError(res, 401, '未授权');
    }

    if (!roles.includes(req.user.role)) {
      return sendError(res, 403, '权限不足');
    }

    next();
  };
};

// 检查是否为管理员（一级/二级/管理层）
const isAdmin = authorize('admin', 'sub_admin', 'manager');

// 检查是否为一级管理员
const isSuperAdmin = authorize('admin');

// 检查是否为一级或二级管理员
const isAdminOrSubAdmin = authorize('admin', 'sub_admin');

module.exports = {
  authenticate,
  authorize,
  isAdmin,
  isSuperAdmin,
  isAdminOrSubAdmin
};

