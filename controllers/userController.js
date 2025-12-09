const User = require('../models/User');
const { sendSuccess, sendError } = require('../utils/response');
const path = require('path');
const fs = require('fs');

// 获取用户信息
exports.getUserInfo = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    
    sendSuccess(res, {
      id: user._id,
      username: user.username,
      phone: user.phone,
      role: user.role,
      avatar: user.avatar,
      starCoins: user.starCoins,
      realNameAuth: {
        status: user.realNameAuth?.status || 'none',
        realName: user.realNameAuth?.realName || '',
        idCard: user.realNameAuth?.idCard || ''
      }
    });
  } catch (error) {
    console.error('获取用户信息错误:', error);
    sendError(res, 500, '服务器错误');
  }
};

// 更新用户信息
exports.updateUserInfo = async (req, res) => {
  try {
    const { avatar, phone } = req.body;
    const updateData = {};

    if (avatar !== undefined) updateData.avatar = avatar;
    if (phone !== undefined) {
      // 检查手机号是否已被其他用户使用
      const existingUser = await User.findOne({ phone, _id: { $ne: req.user._id } });
      if (existingUser) {
        return sendError(res, 400, '手机号已被使用');
      }
      updateData.phone = phone;
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      updateData,
      { new: true, runValidators: true }
    ).select('-password');

    sendSuccess(res, user, '更新成功');
  } catch (error) {
    console.error('更新用户信息错误:', error);
    sendError(res, 500, '服务器错误');
  }
};

// 提交实名认证
exports.submitRealNameAuth = async (req, res) => {
  try {
    const { realName, idCard, idCardFront, idCardBack } = req.body;

    if (!realName || !idCard || !idCardFront || !idCardBack) {
      return sendError(res, 400, '请填写完整的认证信息');
    }

    // 检查角色（客户不能提交实名认证）
    if (req.user.role === 'customer') {
      return sendError(res, 403, '客户角色不能提交实名认证');
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      {
        realNameAuth: {
          status: 'pending',
          realName,
          idCard,
          idCardFront,
          idCardBack,
          submittedAt: new Date()
        }
      },
      { new: true }
    ).select('-password');

    sendSuccess(res, user.realNameAuth, '提交成功，等待审核');
  } catch (error) {
    console.error('提交实名认证错误:', error);
    sendError(res, 500, '服务器错误');
  }
};

// 查询实名认证状态
exports.getRealNameAuthStatus = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('realNameAuth');
    
    const authInfo = user.realNameAuth || {};
    
    sendSuccess(res, {
      status: authInfo.status || 'none',
      realName: authInfo.realName || '',
      idCard: authInfo.idCard || '',
      idCardFront: authInfo.idCardFront || '',
      idCardBack: authInfo.idCardBack || '',
      rejectReason: authInfo.rejectReason || ''
    });
  } catch (error) {
    console.error('查询实名认证状态错误:', error);
    sendError(res, 500, '服务器错误');
  }
};

// 上传身份证照片
exports.uploadIdCard = async (req, res) => {
  try {
    if (!req.file) {
      return sendError(res, 400, '请上传图片文件');
    }

    const { type } = req.body;
    if (!type || !['front', 'back'].includes(type)) {
      return sendError(res, 400, '请指定照片类型（front或back）');
    }

    // 生成图片URL（实际项目中应该上传到云存储）
    const fileUrl = `/uploads/${req.file.filename}`;

    sendSuccess(res, { url: fileUrl }, '上传成功');
  } catch (error) {
    console.error('上传身份证照片错误:', error);
    sendError(res, 500, '服务器错误');
  }
};

