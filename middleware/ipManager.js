const SecurityConfig = require('../models/SecurityConfig');
const { sendError } = require('../utils/response');

// 获取客户端真实IP
const getClientIP = (req) => {
  return req.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
         req.headers['x-real-ip'] ||
         req.connection?.remoteAddress ||
         req.socket?.remoteAddress ||
         req.ip ||
         'unknown';
};

// IP黑名单检查
const checkBlacklist = async (req, res, next) => {
  try {
    const clientIP = getClientIP(req);
    
    if (clientIP === 'unknown') {
      return next();
    }

    // 从数据库获取黑名单
    const securityConfig = await SecurityConfig.findOne();
    if (securityConfig && securityConfig.ipBlacklist && securityConfig.ipBlacklist.includes(clientIP)) {
      console.warn(`黑名单IP访问被拒绝: ${clientIP}`);
      return sendError(res, 403, '访问被拒绝');
    }

    // 检查IP段黑名单
    if (securityConfig && securityConfig.ipBlacklist) {
      const ipParts = clientIP.split('.');
      for (const blacklistedIP of securityConfig.ipBlacklist) {
        if (blacklistedIP.includes('/')) {
          // CIDR格式检查（简化版）
          const [network, prefix] = blacklistedIP.split('/');
          const networkParts = network.split('.');
          const prefixLength = parseInt(prefix);
          
          if (prefixLength >= 24) {
            // /24 或更小的网络
            if (ipParts[0] === networkParts[0] && 
                ipParts[1] === networkParts[1] && 
                ipParts[2] === networkParts[2]) {
              console.warn(`黑名单IP段访问被拒绝: ${clientIP} (匹配 ${blacklistedIP})`);
              return sendError(res, 403, '访问被拒绝');
            }
          }
        } else if (blacklistedIP === clientIP) {
          console.warn(`黑名单IP访问被拒绝: ${clientIP}`);
          return sendError(res, 403, '访问被拒绝');
        }
      }
    }

    next();
  } catch (error) {
    console.error('IP黑名单检查错误:', error);
    next(); // 出错时允许通过，避免影响正常服务
  }
};

// IP白名单检查（如果启用）
const checkWhitelist = async (req, res, next) => {
  try {
    const securityConfig = await SecurityConfig.findOne();
    
    // 如果未启用白名单模式，直接通过
    if (!securityConfig || !securityConfig.enableWhitelist) {
      return next();
    }

    const clientIP = getClientIP(req);
    
    if (clientIP === 'unknown') {
      return sendError(res, 403, '无法识别IP地址');
    }

    // 检查白名单
    if (securityConfig.ipWhitelist && securityConfig.ipWhitelist.length > 0) {
      if (!securityConfig.ipWhitelist.includes(clientIP)) {
        console.warn(`非白名单IP访问被拒绝: ${clientIP}`);
        return sendError(res, 403, '访问被拒绝，IP不在白名单中');
      }
    }

    next();
  } catch (error) {
    console.error('IP白名单检查错误:', error);
    next();
  }
};

// 记录可疑IP（用于后续分析）
const recordSuspiciousIP = async (ip, reason, req) => {
  try {
    const securityConfig = await SecurityConfig.findOne();
    if (!securityConfig) {
      await SecurityConfig.create({
        suspiciousIPs: []
      });
    }

    const existingRecord = securityConfig?.suspiciousIPs?.find(record => record.ip === ip);
    
    if (existingRecord) {
      existingRecord.count += 1;
      existingRecord.lastSeen = new Date();
      existingRecord.reasons.push({
        reason,
        path: req.path,
        method: req.method,
        timestamp: new Date()
      });
    } else {
      if (!securityConfig.suspiciousIPs) {
        securityConfig.suspiciousIPs = [];
      }
      securityConfig.suspiciousIPs.push({
        ip,
        count: 1,
        firstSeen: new Date(),
        lastSeen: new Date(),
        reasons: [{
          reason,
          path: req.path,
          method: req.method,
          timestamp: new Date()
        }]
      });
    }

    await securityConfig.save();
    
    // 如果可疑行为超过阈值，自动加入黑名单
    const threshold = 10;
    if (existingRecord && existingRecord.count >= threshold) {
      await addToBlacklist(ip, '自动加入：可疑行为过多');
    }
  } catch (error) {
    console.error('记录可疑IP错误:', error);
  }
};

// 添加到黑名单
const addToBlacklist = async (ip, reason) => {
  try {
    let securityConfig = await SecurityConfig.findOne();
    if (!securityConfig) {
      securityConfig = await SecurityConfig.create({
        ipBlacklist: []
      });
    }

    if (!securityConfig.ipBlacklist) {
      securityConfig.ipBlacklist = [];
    }

    if (!securityConfig.ipBlacklist.includes(ip)) {
      securityConfig.ipBlacklist.push(ip);
      await securityConfig.save();
      console.warn(`IP已加入黑名单: ${ip}, 原因: ${reason}`);
    }
  } catch (error) {
    console.error('添加到黑名单错误:', error);
  }
};

module.exports = {
  checkBlacklist,
  checkWhitelist,
  recordSuspiciousIP,
  addToBlacklist,
  getClientIP
};
