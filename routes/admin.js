const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { authenticate, isAdmin, isSuperAdmin, isAdminOrSubAdmin } = require('../middleware/auth');

// 所有路由都需要认证
router.use(authenticate);

// 修改密码（管理员）
router.post('/update-password', isAdmin, adminController.updatePassword);

// 注册接单员（一级/二级管理员）
router.post('/register-order-taker', isAdminOrSubAdmin, adminController.registerOrderTaker);

// 删除接单员
router.delete('/order-taker/:userId', isAdminOrSubAdmin, adminController.deleteOrderTaker);

// 获取接单员列表
router.get('/order-takers', isAdminOrSubAdmin, adminController.getOrderTakers);

// 注册二级管理员（仅一级管理员）
router.post('/register-sub-admin', isSuperAdmin, adminController.registerSubAdmin);

// 删除二级管理员
router.delete('/sub-admin/:userId', isSuperAdmin, adminController.deleteSubAdmin);

// 获取二级管理员列表
router.get('/sub-admins', isSuperAdmin, adminController.getSubAdmins);

module.exports = router;

