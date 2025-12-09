const SecurityConfig = require('../models/SecurityConfig');
const { sendSuccess, sendError } = require('../utils/response');

// 获取安全配置
exports.getSecurityConfig = async (req, res) => {
  try {
    const config = await SecurityConfig.getConfig();
    
    sendSuccess(res, {
      ipBlacklist: config.ipBlacklist || [],
      ipWhitelist: config.ipWhitelist || [],
      enableWhitelist: config.enableWhitelist || false,
      securitySettings: config.securitySettings || {},
      suspiciousIPsCount: config.suspiciousIPs?.length || 0
    });
  } catch (error) {
    console.error('获取安全配置错误:', error);
    sendError(res, 500, '获取配置失败');
  }
};

// 更新安全配置
exports.updateSecurityConfig = async (req, res) => {
  try {
    const { ipBlacklist, ipWhitelist, enableWhitelist, securitySettings } = req.body;
    
    const config = await SecurityConfig.getConfig();
    
    if (ipBlacklist !== undefined) {
      config.ipBlacklist = ipBlacklist;
    }
    if (ipWhitelist !== undefined) {
      config.ipWhitelist = ipWhitelist;
    }
    if (enableWhitelist !== undefined) {
      config.enableWhitelist = enableWhitelist;
    }
    if (securitySettings !== undefined) {
      config.securitySettings = { ...config.securitySettings, ...securitySettings };
    }
    
    await config.save();
    
    sendSuccess(res, {
      ipBlacklist: config.ipBlacklist,
      ipWhitelist: config.ipWhitelist,
      enableWhitelist: config.enableWhitelist,
      securitySettings: config.securitySettings
    }, '配置更新成功');
  } catch (error) {
    console.error('更新安全配置错误:', error);
    sendError(res, 500, '更新配置失败');
  }
};

// 添加IP到黑名单
exports.addToBlacklist = async (req, res) => {
  try {
    const { ip } = req.body;
    
    if (!ip) {
      return sendError(res, 400, 'IP地址不能为空');
    }
    
    const config = await SecurityConfig.getConfig();
    
    if (!config.ipBlacklist) {
      config.ipBlacklist = [];
    }
    
    if (!config.ipBlacklist.includes(ip)) {
      config.ipBlacklist.push(ip);
      await config.save();
      sendSuccess(res, { ip }, 'IP已添加到黑名单');
    } else {
      sendError(res, 400, 'IP已在黑名单中');
    }
  } catch (error) {
    console.error('添加到黑名单错误:', error);
    sendError(res, 500, '操作失败');
  }
};

// 从黑名单移除IP
exports.removeFromBlacklist = async (req, res) => {
  try {
    const { ip } = req.body;
    
    if (!ip) {
      return sendError(res, 400, 'IP地址不能为空');
    }
    
    const config = await SecurityConfig.getConfig();
    
    if (config.ipBlacklist) {
      config.ipBlacklist = config.ipBlacklist.filter(item => item !== ip);
      await config.save();
      sendSuccess(res, { ip }, 'IP已从黑名单移除');
    } else {
      sendError(res, 404, 'IP不在黑名单中');
    }
  } catch (error) {
    console.error('从黑名单移除错误:', error);
    sendError(res, 500, '操作失败');
  }
};

// 添加IP到白名单
exports.addToWhitelist = async (req, res) => {
  try {
    const { ip } = req.body;
    
    if (!ip) {
      return sendError(res, 400, 'IP地址不能为空');
    }
    
    const config = await SecurityConfig.getConfig();
    
    if (!config.ipWhitelist) {
      config.ipWhitelist = [];
    }
    
    if (!config.ipWhitelist.includes(ip)) {
      config.ipWhitelist.push(ip);
      await config.save();
      sendSuccess(res, { ip }, 'IP已添加到白名单');
    } else {
      sendError(res, 400, 'IP已在白名单中');
    }
  } catch (error) {
    console.error('添加到白名单错误:', error);
    sendError(res, 500, '操作失败');
  }
};

// 从白名单移除IP
exports.removeFromWhitelist = async (req, res) => {
  try {
    const { ip } = req.body;
    
    if (!ip) {
      return sendError(res, 400, 'IP地址不能为空');
    }
    
    const config = await SecurityConfig.getConfig();
    
    if (config.ipWhitelist) {
      config.ipWhitelist = config.ipWhitelist.filter(item => item !== ip);
      await config.save();
      sendSuccess(res, { ip }, 'IP已从白名单移除');
    } else {
      sendError(res, 404, 'IP不在白名单中');
    }
  } catch (error) {
    console.error('从白名单移除错误:', error);
    sendError(res, 500, '操作失败');
  }
};

// 获取可疑IP列表
exports.getSuspiciousIPs = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const pageSize = parseInt(req.query.pageSize) || 20;
    
    const config = await SecurityConfig.getConfig();
    const suspiciousIPs = config.suspiciousIPs || [];
    
    // 按最后出现时间排序
    suspiciousIPs.sort((a, b) => new Date(b.lastSeen) - new Date(a.lastSeen));
    
    const skip = (page - 1) * pageSize;
    const paginatedIPs = suspiciousIPs.slice(skip, skip + pageSize);
    
    sendSuccess(res, {
      list: paginatedIPs.map(item => ({
        ip: item.ip,
        count: item.count,
        firstSeen: item.firstSeen,
        lastSeen: item.lastSeen,
        reasons: item.reasons?.slice(-5) || [] // 只返回最近5条原因
      })),
      total: suspiciousIPs.length
    });
  } catch (error) {
    console.error('获取可疑IP列表错误:', error);
    sendError(res, 500, '获取列表失败');
  }
};

// 清除可疑IP记录
exports.clearSuspiciousIPs = async (req, res) => {
  try {
    const { ip } = req.body;
    
    const config = await SecurityConfig.getConfig();
    
    if (ip) {
      config.suspiciousIPs = config.suspiciousIPs.filter(item => item.ip !== ip);
    } else {
      config.suspiciousIPs = [];
    }
    
    await config.save();
    
    sendSuccess(res, {}, ip ? 'IP记录已清除' : '所有可疑IP记录已清除');
  } catch (error) {
    console.error('清除可疑IP记录错误:', error);
    sendError(res, 500, '操作失败');
  }
};
