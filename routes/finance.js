const express = require('express');
const router = express.Router();
const financeController = require('../controllers/financeController');
const { authenticate, isAdmin } = require('../middleware/auth');

// 创建充值订单
router.post('/recharge', authenticate, financeController.createRecharge);

// 查询充值记录
router.get('/recharge/records', authenticate, financeController.getRechargeRecords);

// 创建购买订单
router.post('/purchase', authenticate, financeController.createPurchase);

// 查询购买记录
router.get('/purchase/records', authenticate, financeController.getPurchaseRecords);

// 提交报账申请
router.post('/reimbursement', authenticate, financeController.submitReimbursement);

// 查询报账记录
router.get('/reimbursement/records', authenticate, financeController.getReimbursementRecords);

// 审核报账（管理员）
router.post('/reimbursement/:id/approve', authenticate, isAdmin, financeController.approveReimbursement);

// 获取财务统计数据（管理员）
router.get('/statistics', authenticate, isAdmin, financeController.getStatistics);

// 获取抽成配置（管理员）
router.get('/commission/config', authenticate, isAdmin, financeController.getCommissionConfig);

// 更新抽成配置（管理员）
router.post('/commission/config', authenticate, isAdmin, financeController.updateCommissionConfig);

// 获取客户本月消费排名
router.get('/ranking/customer-consumption', financeController.getCustomerConsumptionRanking);

// 获取接单员本月收入排名
router.get('/ranking/order-taker-income', financeController.getOrderTakerIncomeRanking);

// 接单员收入余额相关接口
router.get('/order-taker/income-balance', authenticate, financeController.getIncomeBalance);

// 提现相关接口
router.post('/order-taker/withdraw', authenticate, financeController.submitWithdraw);
router.get('/order-taker/withdraw-records', authenticate, financeController.getWithdrawRecords);
router.post('/order-taker/withdraw/:id/approve', authenticate, isAdmin, financeController.approveWithdraw);

module.exports = router;

