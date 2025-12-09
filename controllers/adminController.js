const User = require('../models/User');
const bcrypt = require('bcryptjs');
const { sendSuccess, sendError } = require('../utils/response');

// 修改密码
exports.updatePassword = async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body;

    if (!oldPassword || !newPassword) {
      return sendError(res, 400, '旧密码和新密码不能为空');
    }

    if (newPassword.length < 6) {
      return sendError(res, 400, '新密码长度至少6位');
    }

    const user = await User.findById(req.user._id);
    const isMatch = await user.comparePassword(oldPassword);

    if (!isMatch) {
      return sendError(res, 400, '旧密码错误');
    }

    user.password = newPassword;
    await user.save();

    sendSuccess(res, {}, '密码修改成功');
  } catch (error) {
    console.error('修改密码错误:', error);
    sendError(res, 500, '服务器错误');
  }
};

// 注册接单员
exports.registerOrderTaker = async (req, res) => {
  try {
    const { username, phone, password } = req.body;

    if (!username || !phone || !password) {
      return sendError(res, 400, '用户名、手机号和密码不能为空');
    }

    // 检查用户名和手机号是否已存在
    const existingUser = await User.findOne({
      $or: [{ username }, { phone }]
    });

    if (existingUser) {
      return sendError(res, 400, '用户名或手机号已存在');
    }

    // 获取下一个接单员编号
    const lastOrderTaker = await User.findOne({ role: 'order_taker' })
      .sort({ number: -1 });
    const nextNumber = lastOrderTaker?.number ? lastOrderTaker.number + 1 : 1;

    const user = await User.create({
      username,
      phone,
      password,
      role: 'order_taker',
      number: nextNumber
    });

    sendSuccess(res, {
      id: user._id,
      username: user.username,
      number: user.number
    }, '注册成功');
  } catch (error) {
    console.error('注册接单员错误:', error);
    if (error.code === 11000) {
      return sendError(res, 400, '用户名或手机号已存在');
    }
    sendError(res, 500, '服务器错误');
  }
};

// 删除接单员
exports.deleteOrderTaker = async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await User.findById(userId);
    if (!user || user.role !== 'order_taker') {
      return sendError(res, 404, '接单员不存在');
    }

    await User.findByIdAndDelete(userId);
    sendSuccess(res, {}, '删除成功');
  } catch (error) {
    console.error('删除接单员错误:', error);
    sendError(res, 500, '服务器错误');
  }
};

// 获取接单员列表
exports.getOrderTakers = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const pageSize = parseInt(req.query.pageSize) || 10;
    const keyword = req.query.keyword || '';

    const query = { role: 'order_taker' };
    if (keyword) {
      query.username = { $regex: keyword, $options: 'i' };
    }

    const skip = (page - 1) * pageSize;
    const total = await User.countDocuments(query);
    const list = await User.find(query)
      .select('username phone number createdAt')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(pageSize);

    sendSuccess(res, {
      list: list.map(item => ({
        id: item._id,
        username: item.username,
        phone: item.phone,
        number: item.number,
        createdAt: item.createdAt
      })),
      total
    });
  } catch (error) {
    console.error('获取接单员列表错误:', error);
    sendError(res, 500, '服务器错误');
  }
};

// 注册二级管理员
exports.registerSubAdmin = async (req, res) => {
  try {
    const { username, phone, password } = req.body;

    if (!username || !phone || !password) {
      return sendError(res, 400, '用户名、手机号和密码不能为空');
    }

    // 检查用户名和手机号是否已存在
    const existingUser = await User.findOne({
      $or: [{ username }, { phone }]
    });

    if (existingUser) {
      return sendError(res, 400, '用户名或手机号已存在');
    }

    const user = await User.create({
      username,
      phone,
      password,
      role: 'sub_admin'
    });

    sendSuccess(res, {
      id: user._id,
      username: user.username,
      role: user.role
    }, '注册成功');
  } catch (error) {
    console.error('注册二级管理员错误:', error);
    if (error.code === 11000) {
      return sendError(res, 400, '用户名或手机号已存在');
    }
    sendError(res, 500, '服务器错误');
  }
};

// 删除二级管理员
exports.deleteSubAdmin = async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await User.findById(userId);
    if (!user || user.role !== 'sub_admin') {
      return sendError(res, 404, '二级管理员不存在');
    }

    await User.findByIdAndDelete(userId);
    sendSuccess(res, {}, '删除成功');
  } catch (error) {
    console.error('删除二级管理员错误:', error);
    sendError(res, 500, '服务器错误');
  }
};

// 获取二级管理员列表
exports.getSubAdmins = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const pageSize = parseInt(req.query.pageSize) || 10;
    const keyword = req.query.keyword || '';

    const query = { role: 'sub_admin' };
    if (keyword) {
      query.username = { $regex: keyword, $options: 'i' };
    }

    const skip = (page - 1) * pageSize;
    const total = await User.countDocuments(query);
    const list = await User.find(query)
      .select('username phone createdAt')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(pageSize);

    sendSuccess(res, {
      list: list.map(item => ({
        id: item._id,
        username: item.username,
        phone: item.phone,
        createdAt: item.createdAt
      })),
      total
    });
  } catch (error) {
    console.error('获取二级管理员列表错误:', error);
    sendError(res, 500, '服务器错误');
  }
};

