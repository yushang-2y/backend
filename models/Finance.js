const mongoose = require('mongoose');

// 充值记录
const rechargeSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  amount: {
    type: Number,
    required: true,
    min: 0
  },
  starCoins: {
    type: Number,
    required: true,
    min: 0
  },
  paymentMethod: {
    type: String,
    enum: ['wechat', 'alipay'],
    default: 'wechat'
  },
  paymentInfo: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  status: {
    type: String,
    enum: ['pending', 'completed', 'failed'],
    default: 'pending'
  },
  orderId: {
    type: String,
    unique: true,
    index: true
  },
  transactionId: String, // 微信/支付宝交易号
  paidAt: Date // 支付完成时间
}, {
  timestamps: true
});

// 报账记录
const reimbursementSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  amount: {
    type: Number,
    required: true,
    min: 0
  },
  description: String,
  attachments: [String],
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending'
  },
  reviewerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  reviewComment: String,
  reviewedAt: Date
}, {
  timestamps: true
});

// 抽成配置
const commissionConfigSchema = new mongoose.Schema({
  orderTakerRate: {
    type: Number,
    default: 0.3,
    min: 0,
    max: 1
  },
  platformRate: {
    type: Number,
    default: 0.7,
    min: 0,
    max: 1
  }
}, {
  timestamps: true
});

// 收入记录
const incomeRecordSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  orderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order',
    required: true,
    index: true
  },
  orderAmount: {
    type: Number,
    required: true,
    min: 0
  },
  commissionRate: {
    type: Number,
    required: true,
    min: 0,
    max: 100
  },
  actualAmount: {
    type: Number,
    required: true,
    min: 0
  }
}, {
  timestamps: true
});

// 提现记录
const withdrawRecordSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  amount: {
    type: Number,
    required: true,
    min: 0
  },
  method: {
    type: String,
    enum: ['wechat', 'alipay'],
    required: true
  },
  account: {
    type: String,
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'processing', 'completed', 'rejected'],
    default: 'pending',
    index: true
  },
  remark: {
    type: String,
    default: ''
  },
  processedAt: Date,
  processorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true
});

module.exports = {
  Recharge: mongoose.model('Recharge', rechargeSchema),
  Reimbursement: mongoose.model('Reimbursement', reimbursementSchema),
  CommissionConfig: mongoose.model('CommissionConfig', commissionConfigSchema),
  IncomeRecord: mongoose.model('IncomeRecord', incomeRecordSchema),
  WithdrawRecord: mongoose.model('WithdrawRecord', withdrawRecordSchema)
};

