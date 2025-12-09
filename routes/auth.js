const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { loginLimiter, registerLimiter } = require('../middleware/rateLimiter');

// 用户登录（添加登录速率限制）
router.post('/login', loginLimiter, authController.login);

// 用户注册（添加注册速率限制）
router.post('/register', registerLimiter, authController.register);

module.exports = router;

