const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['product', 'game'],
    required: true
  },
  // 商品订单字段
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product'
  },
  quantity: {
    type: Number,
    default: 1
  },
  // 游戏订单字段
  gameId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Game'
  },
  coachId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Coach'
  },
  serviceType: String,
  duration: Number,
  requirements: String,
  // 通用字段
  customerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  orderTakerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  status: {
    type: String,
    enum: ['pending', 'accepted', 'completed', 'cancelled'],
    default: 'pending'
  },
  amount: {
    type: Number,
    required: true,
    min: 0
  },
  totalPrice: {
    type: Number,
    required: true
  },
  commissionRate: {
    type: Number,
    min: 0,
    max: 100
  },
  orderTakerAmount: {
    type: Number,
    min: 0
  },
  incomeSettled: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Order', orderSchema);

