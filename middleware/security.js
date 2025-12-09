const helmet = require('helmet');
const mongoSanitize = require('express-mongo-sanitize');
const hpp = require('hpp');
const xss = require('xss-clean');
const { sendError } = require('../utils/response');
const { recordSuspiciousIP, getClientIP } = require('./ipManager');

// Helmet安全头设置
exports.helmetMiddleware = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
  crossOriginEmbedderPolicy: false,
});

// MongoDB注入防护
exports.mongoSanitizeMiddleware = mongoSanitize({
  replaceWith: '_',
  onSanitize: ({ req, key }) => {
    console.warn(`检测到潜在的NoSQL注入: ${key}`, req.body);
  },
});

// HTTP参数污染防护
exports.hppMiddleware = hpp();

// XSS防护
exports.xssMiddleware = xss();

// 请求大小限制
exports.requestSizeLimiter = (req, res, next) => {
  const maxSize = 10 * 1024 * 1024; // 10MB
  const contentLength = parseInt(req.headers['content-length'] || '0');
  
  if (contentLength > maxSize) {
    return sendError(res, 413, '请求体过大，最大支持10MB');
  }
  
  next();
};

// URL长度限制
exports.urlLengthLimiter = (req, res, next) => {
  const maxUrlLength = 2048;
  
  if (req.url.length > maxUrlLength) {
    const clientIP = getClientIP(req);
    recordSuspiciousIP(clientIP, 'URL过长', req);
    return sendError(res, 414, 'URL过长');
  }
  
  next();
};

// 请求头验证
exports.headerValidator = (req, res, next) => {
  // 检查User-Agent
  if (!req.headers['user-agent'] || req.headers['user-agent'].length > 500) {
    const clientIP = getClientIP(req);
    recordSuspiciousIP(clientIP, '异常的User-Agent', req);
  }

  // 检查Referer（可选）
  // 可以在这里添加Referer验证逻辑

  next();
};

// SQL注入检测（虽然使用MongoDB，但检测常见SQL注入模式）
exports.sqlInjectionDetector = (req, res, next) => {
  const sqlPatterns = [
    /(\%27)|(\')|(\-\-)|(\%23)|(#)/i,
    /((\%3D)|(=))[^\n]*((\%27)|(\')|(\-\-)|(\%3B)|(;))/i,
    /\w*((\%27)|(\'))((\%6F)|o|(\%4F))((\%72)|r|(\%52))/i,
    /((\%27)|(\'))union/i,
  ];

  const checkValue = (value) => {
    if (typeof value === 'string') {
      return sqlPatterns.some(pattern => pattern.test(value));
    }
    if (typeof value === 'object' && value !== null) {
      return Object.values(value).some(checkValue);
    }
    return false;
  };

  const body = req.body || {};
  const query = req.query || {};
  const params = req.params || {};

  if (checkValue(body) || checkValue(query) || checkValue(params)) {
    const clientIP = getClientIP(req);
    recordSuspiciousIP(clientIP, '检测到SQL注入尝试', req);
    return sendError(res, 400, '请求包含非法字符');
  }

  next();
};

// 路径遍历检测
exports.pathTraversalDetector = (req, res, next) => {
  const pathTraversalPatterns = [
    /\.\./,
    /\.\.\//,
    /\.\.\\/,
    /\.\.%2F/,
    /\.\.%5C/,
  ];

  const url = req.url || '';
  const path = req.path || '';

  if (pathTraversalPatterns.some(pattern => pattern.test(url) || pattern.test(path))) {
    const clientIP = getClientIP(req);
    recordSuspiciousIP(clientIP, '检测到路径遍历尝试', req);
    return sendError(res, 400, '非法路径');
  }

  next();
};

// 请求频率检测（简单版，配合rate limiter使用）
const requestHistory = new Map();

exports.requestFrequencyDetector = (req, res, next) => {
  const clientIP = getClientIP(req);
  const now = Date.now();
  const windowMs = 1000; // 1秒
  const maxRequests = 50; // 最多50次请求

  if (!requestHistory.has(clientIP)) {
    requestHistory.set(clientIP, []);
  }

  const history = requestHistory.get(clientIP);
  
  // 清理过期记录
  const recentHistory = history.filter(timestamp => now - timestamp < windowMs);
  
  if (recentHistory.length >= maxRequests) {
    recordSuspiciousIP(clientIP, '请求频率异常', req);
    return sendError(res, 429, '请求过于频繁');
  }

  recentHistory.push(now);
  requestHistory.set(clientIP, recentHistory);

  // 定期清理历史记录（避免内存泄漏）
  if (requestHistory.size > 10000) {
    requestHistory.clear();
  }

  next();
};

// 恶意请求模式检测
exports.maliciousPatternDetector = (req, res, next) => {
  const maliciousPatterns = [
    /<script/i,
    /javascript:/i,
    /on\w+\s*=/i,
    /eval\(/i,
    /expression\(/i,
    /vbscript:/i,
    /data:text\/html/i,
  ];

  const checkValue = (value) => {
    if (typeof value === 'string') {
      return maliciousPatterns.some(pattern => pattern.test(value));
    }
    if (typeof value === 'object' && value !== null) {
      return Object.values(value).some(checkValue);
    }
    return false;
  };

  const body = req.body || {};
  const query = req.query || {};

  if (checkValue(body) || checkValue(query)) {
    const clientIP = getClientIP(req);
    recordSuspiciousIP(clientIP, '检测到恶意请求模式', req);
    return sendError(res, 400, '请求包含非法内容');
  }

  next();
};

// 组合所有安全中间件
exports.securityMiddleware = [
  exports.helmetMiddleware,
  exports.mongoSanitizeMiddleware,
  exports.hppMiddleware,
  exports.xssMiddleware,
  exports.requestSizeLimiter,
  exports.urlLengthLimiter,
  exports.headerValidator,
  exports.sqlInjectionDetector,
  exports.pathTraversalDetector,
  exports.requestFrequencyDetector,
  exports.maliciousPatternDetector,
];
