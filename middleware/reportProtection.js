const { sendError } = require('../utils/response');
const { recordSuspiciousIP, getClientIP } = require('./ipManager');
const SecurityConfig = require('../models/SecurityConfig');

// 举报记录存储（内存中，生产环境建议使用Redis）
const reportHistory = new Map();

// 恶意举报检测
exports.maliciousReportDetector = async (req, res, next) => {
  try {
    const userId = req.user?._id?.toString();
    const clientIP = getClientIP(req);
    const now = Date.now();

    // 如果没有用户信息，跳过检查（可能是未登录的举报接口）
    if (!userId && !clientIP) {
      return next();
    }

    const key = userId || `ip_${clientIP}`;
    
    // 获取举报历史
    let history = reportHistory.get(key) || {
      reports: [],
      totalReports: 0,
      lastReportTime: 0,
      suspiciousCount: 0
    };

    // 检查48小时内的举报次数
    const dayMs = 48 * 60 * 60 * 1000;
    const recentReports = history.reports.filter(
      report => now - report.timestamp < dayMs
    );

    // 限制：48小时内最多1次举报
    const maxReportsPerDay = 1;
    if (recentReports.length >= maxReportsPerDay) {
      console.warn(`恶意举报检测: ${key} 在48小时内举报次数过多`);
      recordSuspiciousIP(clientIP, '恶意举报：48小时内举报次数过多', req);
      
      // 增加可疑计数
      history.suspiciousCount += 1;
      
      // 如果可疑行为超过阈值，加入黑名单
      if (history.suspiciousCount >= 3) {
        const { addToBlacklist } = require('./ipManager');
        await addToBlacklist(clientIP, '恶意举报行为');
      }
      
      reportHistory.set(key, history);
      return sendError(res, 429, '举报次数过多，48小时内最多1次举报');
    }

    // 检查短时间内连续举报（防止自动化攻击）
    const shortWindowMs = 60 * 1000; // 1分钟
    const recentShortReports = history.reports.filter(
      report => now - report.timestamp < shortWindowMs
    );

    if (recentShortReports.length >= 3) {
      console.warn(`恶意举报检测: ${key} 在1分钟内连续举报`);
      recordSuspiciousIP(clientIP, '恶意举报：短时间内连续举报', req);
      history.suspiciousCount += 1;
      reportHistory.set(key, history);
      return sendError(res, 429, '举报过于频繁，请稍后再试');
    }

    // 检查举报内容相似度（简单版）
    const reportContent = req.body?.content || req.body?.reason || '';
    if (reportContent) {
      const similarReports = recentReports.filter(report => {
        const similarity = calculateSimilarity(reportContent, report.content || '');
        return similarity > 0.8; // 80%相似度
      });

      if (similarReports.length >= 2) {
        console.warn(`恶意举报检测: ${key} 提交了相似的举报内容`);
        recordSuspiciousIP(clientIP, '恶意举报：提交相似内容', req);
        history.suspiciousCount += 1;
        reportHistory.set(key, history);
        return sendError(res, 400, '检测到重复或相似的举报内容');
      }
    }

    // 记录本次举报
    history.reports.push({
      content: reportContent,
      timestamp: now,
      path: req.path,
      targetId: req.body?.targetId || req.params?.id
    });
    history.totalReports += 1;
    history.lastReportTime = now;
    reportHistory.set(key, history);

    // 清理过期记录（避免内存泄漏）
    if (reportHistory.size > 10000) {
      const cutoffTime = now - (7 * 24 * 60 * 60 * 1000); // 保留7天
      for (const [k, v] of reportHistory.entries()) {
        v.reports = v.reports.filter(r => r.timestamp > cutoffTime);
        if (v.reports.length === 0 && v.totalReports === 0) {
          reportHistory.delete(k);
        }
      }
    }

    next();
  } catch (error) {
    console.error('恶意举报检测错误:', error);
    next(); // 出错时允许通过
  }
};

// 简单的文本相似度计算（Jaccard相似度）
function calculateSimilarity(str1, str2) {
  if (!str1 || !str2) return 0;
  
  const words1 = new Set(str1.toLowerCase().split(/\s+/));
  const words2 = new Set(str2.toLowerCase().split(/\s+/));
  
  const intersection = new Set([...words1].filter(x => words2.has(x)));
  const union = new Set([...words1, ...words2]);
  
  return intersection.size / union.size;
}

// 举报内容验证
exports.reportContentValidator = (req, res, next) => {
  const { content, reason, targetId } = req.body;

  // 检查必填字段
  if (!content && !reason) {
    return sendError(res, 400, '举报内容或原因不能为空');
  }

  if (!targetId) {
    return sendError(res, 400, '举报目标ID不能为空');
  }

  // 检查内容长度
  const reportText = content || reason || '';
  if (reportText.length < 10) {
    return sendError(res, 400, '举报内容至少10个字符');
  }

  if (reportText.length > 1000) {
    return sendError(res, 400, '举报内容不能超过1000个字符');
  }

  // 检查是否包含恶意内容
  const maliciousPatterns = [
    /<script/i,
    /javascript:/i,
    /on\w+\s*=/i,
    /eval\(/i,
  ];

  if (maliciousPatterns.some(pattern => pattern.test(reportText))) {
    const clientIP = getClientIP(req);
    recordSuspiciousIP(clientIP, '举报内容包含恶意代码', req);
    return sendError(res, 400, '举报内容包含非法字符');
  }

  next();
};

// 获取举报统计（管理员使用）
exports.getReportStats = async (req, res) => {
  try {
    const stats = {
      totalUsers: reportHistory.size,
      totalReports: 0,
      suspiciousUsers: 0,
    };

    for (const [key, history] of reportHistory.entries()) {
      stats.totalReports += history.totalReports;
      if (history.suspiciousCount > 0) {
        stats.suspiciousUsers += 1;
      }
    }

    return res.json({
      code: 200,
      success: true,
      data: stats
    });
  } catch (error) {
    console.error('获取举报统计错误:', error);
    return sendError(res, 500, '获取统计信息失败');
  }
};

// 清理举报历史（管理员使用）
exports.clearReportHistory = async (req, res) => {
  try {
    const { userId, ip } = req.body;

    if (userId) {
      reportHistory.delete(userId);
    } else if (ip) {
      reportHistory.delete(`ip_${ip}`);
    } else {
      reportHistory.clear();
    }

    return res.json({
      code: 200,
      success: true,
      message: '举报历史已清理'
    });
  } catch (error) {
    console.error('清理举报历史错误:', error);
    return sendError(res, 500, '清理失败');
  }
};
