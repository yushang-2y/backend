const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { authenticate } = require('../middleware/auth');
const upload = require('../utils/upload');

// 所有路由都需要认证
router.use(authenticate);

// 获取用户信息
router.get('/info', userController.getUserInfo);

// 更新用户信息
router.put('/info', userController.updateUserInfo);

// 提交实名认证
router.post('/real-name-auth', userController.submitRealNameAuth);

// 查询实名认证状态
router.get('/real-name-auth/status', userController.getRealNameAuthStatus);

// 上传身份证照片
router.post('/upload-id-card', upload.single('file'), userController.uploadIdCard);

module.exports = router;

