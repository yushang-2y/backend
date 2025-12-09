const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  phone: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  password: {
    type: String,
    required: true,
    minlength: 5
  },
  role: {
    type: String,
    enum: ['admin', 'sub_admin', 'manager', 'order_taker', 'customer'],
    default: 'customer'
  },
  avatar: {
    type: String,
    default: ''
  },
  starCoins: {
    type: Number,
    default: 0
  },
  number: {
    type: Number, // 接单员编号
    unique: true,
    sparse: true
  },
  realNameAuth: {
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'none'],
      default: 'none'
    },
    realName: String,
    idCard: String,
    idCardFront: String,
    idCardBack: String,
    rejectReason: String,
    submittedAt: Date,
    reviewedAt: Date
  },
  incomeBalance: {
    type: Number,
    default: 0,
    min: 0
  }
}, {
  timestamps: true
});

// 密码加密
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) {
    return next();
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// 密码验证方法
userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('User', userSchema);

