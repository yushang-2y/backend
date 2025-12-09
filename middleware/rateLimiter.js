const rateLimit = require('express-rate-limit');
const { sendError } = require('../utils/response');

// 通用速率限制器
const createRateLimiter = (windowMs, max, message) => {
  return rateLimit({
    windowMs: windowMs, // 时间窗口（毫秒）
    max: max, // 最大请求数
    message: { code: 429, success: false, message: message || '请求过于频繁，请稍后再试' },
    standardHeaders: true, // 返回速率限制信息到 `RateLimit-*` 头
    legacyHeaders: false, // 禁用 `X-RateLimit-*` 头
    handler: (req, res) => {
      console.warn(`速率限制触发: IP ${req.ip}, 路径: ${req.path}`);
      return sendError(res, 429, message || '请求过于频繁，请稍后再试');
    },
    skip: (req) => {
      // 跳过健康检查接口
      return req.path === '/health';
    }
  });
};

// 严格速率限制（防止DDoS攻击）
exports.strictLimiter = createRateLimiter(
  15 * 60 * 1000, // 15分钟
  100, // 最多100次请求
  '请求过于频繁，请稍后再试（15分钟内最多100次请求）'
);

// 登录速率限制（防止暴力破解）
exports.loginLimiter = createRateLimiter(
  15 * 60 * 1000, // 15分钟
  5, // 最多5次登录尝试
  '登录尝试次数过多，请15分钟后再试'
);

// 注册速率限制（防止恶意注册）
exports.registerLimiter = createRateLimiter(
  60 * 60 * 1000, // 1小时
  80, // 最多80次注册
  '注册次数过多，请1小时后再试'
);

// API速率限制（防止API滥用）
exports.apiLimiter = createRateLimiter(
  15 * 60 * 1000, // 15分钟
  200, // 最多200次API请求
  'API请求过于频繁，请稍后再试'
);

// 支付接口速率限制（防止支付攻击）
exports.paymentLimiter = createRateLimiter(
  60 * 60 * 1000, // 1小时
  80, // 最多80次支付请求
  '支付请求过于频繁，请1小时后再试'
);

// 举报速率限制（防止恶意举报）
exports.reportLimiter = createRateLimiter(
  48 * 60 * 60 * 1000, // 48小时
  1, // 最多1次举报
  '举报次数过多，48小时内最多1次举报'
);

// 文件上传速率限制
exports.uploadLimiter = createRateLimiter(
  60 * 60 * 1000, // 1小时
  20, // 最多20次上传
  '上传次数过多，请1小时后再试'
);

// 管理员操作速率限制
exports.adminLimiter = createRateLimiter(
  60 * 1000, // 1分钟
  30, // 最多30次操作
  '操作过于频繁，请稍后再试'
);

// 非常严格的速率限制（用于可疑IP）
exports.veryStrictLimiter = createRateLimiter(
  60 * 60 * 1000, // 1小时
  10, // 最多10次请求
  '检测到异常行为，请求已被限制'
);

// 导出创建函数（如果需要）
exports.createRateLimiter = createRateLimiter;
