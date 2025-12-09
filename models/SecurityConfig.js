const mongoose = require('mongoose');

const securityConfigSchema = new mongoose.Schema({
  // IP黑名单
  ipBlacklist: {
    type: [String],
    default: []
  },
  // IP白名单
  ipWhitelist: {
    type: [String],
    default: []
  },
  // 是否启用白名单模式
  enableWhitelist: {
    type: Boolean,
    default: false
  },
  // 可疑IP记录
  suspiciousIPs: [{
    ip: String,
    count: {
      type: Number,
      default: 1
    },
    firstSeen: Date,
    lastSeen: Date,
    reasons: [{
      reason: String,
      path: String,
      method: String,
      timestamp: Date
    }]
  }],
  // 安全设置
  securitySettings: {
    // 最大登录尝试次数
    maxLoginAttempts: {
      type: Number,
      default: 5
    },
    // 登录锁定时间（分钟）
    loginLockoutMinutes: {
      type: Number,
      default: 15
    },
    // 是否启用自动黑名单
    autoBlacklist: {
      type: Boolean,
      default: true
    },
    // 自动黑名单阈值
    autoBlacklistThreshold: {
      type: Number,
      default: 10
    }
  }
}, {
  timestamps: true
});

// 确保只有一个配置文档
securityConfigSchema.statics.getConfig = async function() {
  let config = await this.findOne();
  if (!config) {
    config = await this.create({});
  }
  return config;
};

module.exports = mongoose.model('SecurityConfig', securityConfigSchema);
