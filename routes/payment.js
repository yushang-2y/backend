const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');
const { authenticate } = require('../middleware/auth');
const { paymentLimiter } = require('../middleware/rateLimiter');

// 创建支付订单（统一下单）
router.post('/create', authenticate, paymentLimiter, paymentController.createPayment);

// 查询支付订单状态
router.get('/status', authenticate, paymentController.queryPaymentStatus);

// 微信支付回调（不需要认证）
router.post('/wechat/notify', paymentController.wechatNotify);

// 支付宝支付回调（不需要认证）
router.post('/alipay/notify', paymentController.alipayNotify);

module.exports = router;
