const express = require('express');
const router = express.Router();
const gameController = require('../controllers/gameController');
const { authenticate } = require('../middleware/auth');

// 获取热门游戏列表（公开）
router.get('/hot-games', gameController.getHotGames);

// 获取游戏详情（公开）
router.get('/:gameId', gameController.getGame);

// 获取电竞教练/服务列表
router.get('/coaches', gameController.getCoaches);

// 获取教练详情
router.get('/coaches/:coachId', gameController.getCoach);

// 创建订单（需要登录）
router.post('/orders', authenticate, gameController.createOrder);

// 获取订单列表（需要登录）
router.get('/orders', authenticate, gameController.getOrders);

// 获取订单详情（需要登录）
router.get('/orders/:orderId', authenticate, gameController.getOrder);

// 接单员接单
router.post('/orders/:orderId/accept', authenticate, gameController.acceptOrder);

// 更新订单状态
router.put('/orders/:orderId/status', authenticate, gameController.updateOrderStatus);

// 获取推荐官信息
router.get('/referrers', gameController.getReferrers);

// 创建推荐关系（需要登录）
router.post('/referral', authenticate, gameController.createReferral);

// 获取推荐奖励记录（需要登录）
router.get('/referral/rewards', authenticate, gameController.getReferralRewards);

module.exports = router;

