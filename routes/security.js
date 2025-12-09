const express = require('express');
const router = express.Router();
const securityController = require('../controllers/securityController');
const { authenticate, isAdmin } = require('../middleware/auth');
const { adminLimiter } = require('../middleware/rateLimiter');

// 所有安全相关接口都需要管理员权限
router.use(authenticate);
router.use(isAdmin);
router.use(adminLimiter);

// 获取安全配置
router.get('/config', securityController.getSecurityConfig);

// 更新安全配置
router.post('/config', securityController.updateSecurityConfig);

// IP黑名单管理
router.post('/blacklist/add', securityController.addToBlacklist);
router.post('/blacklist/remove', securityController.removeFromBlacklist);

// IP白名单管理
router.post('/whitelist/add', securityController.addToWhitelist);
router.post('/whitelist/remove', securityController.removeFromWhitelist);

// 可疑IP管理
router.get('/suspicious', securityController.getSuspiciousIPs);
router.post('/suspicious/clear', securityController.clearSuspiciousIPs);

module.exports = router;
