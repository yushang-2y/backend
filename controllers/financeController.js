const { Recharge, Reimbursement, CommissionConfig, IncomeRecord, WithdrawRecord } = require('../models/Finance');
const Order = require('../models/Order');
const User = require('../models/User');
const mongoose = require('mongoose');
const { sendSuccess, sendError } = require('../utils/response');

// 创建充值订单（已迁移到支付接口，保留此接口用于兼容）
exports.createRecharge = async (req, res) => {
  try {
    const { amount, paymentMethod, openid } = req.body;

    if (!amount || amount <= 0) {
      return sendError(res, 400, '充值金额必须大于0');
    }

    // 重定向到支付接口
    // 实际应该调用支付接口创建订单
    // 这里返回提示信息，建议使用 /api/payment/create 接口
    return sendError(res, 400, '请使用 /api/payment/create 接口创建支付订单');
  } catch (error) {
    console.error('创建充值订单错误:', error);
    sendError(res, 500, '服务器错误');
  }
};

// 查询充值记录
exports.getRechargeRecords = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const pageSize = parseInt(req.query.pageSize) || 10;
    const startDate = req.query.startDate;
    const endDate = req.query.endDate;

    const query = { userId: req.user._id };
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    const skip = (page - 1) * pageSize;
    const total = await Recharge.countDocuments(query);
    const list = await Recharge.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(pageSize);

    sendSuccess(res, {
      list: list.map(item => ({
        id: item._id,
        amount: item.amount,
        starCoins: item.starCoins,
        status: item.status,
        createdAt: item.createdAt
      })),
      total
    });
  } catch (error) {
    console.error('查询充值记录错误:', error);
    sendError(res, 500, '服务器错误');
  }
};

// 创建购买订单
exports.createPurchase = async (req, res) => {
  try {
    const { productId, quantity } = req.body;

    if (!productId || !quantity) {
      return sendError(res, 400, '商品ID和数量不能为空');
    }

    // 这里应该调用商品购买逻辑
    sendSuccess(res, {}, '订单创建成功');
  } catch (error) {
    console.error('创建购买订单错误:', error);
    sendError(res, 500, '服务器错误');
  }
};

// 查询购买记录
exports.getPurchaseRecords = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const pageSize = parseInt(req.query.pageSize) || 10;
    const type = req.query.type || 'all';

    let list = [];
    let total = 0;

    if (type === 'all' || type === 'purchase') {
      const orderQuery = { customerId: req.user._id, type: 'product' };
      const orderTotal = await Order.countDocuments(orderQuery);
      const orders = await Order.find(orderQuery)
        .populate('productId', 'name price')
        .sort({ createdAt: -1 })
        .limit(type === 'all' ? pageSize : pageSize);

      list.push(...orders.map(item => ({
        id: item._id,
        type: 'purchase',
        amount: item.totalPrice,
        description: `购买商品: ${item.productId?.name || ''}`,
        createdAt: item.createdAt
      })));

      total += orderTotal;
    }

    if (type === 'all' || type === 'recharge') {
      const rechargeQuery = { userId: req.user._id };
      const rechargeTotal = await Recharge.countDocuments(rechargeQuery);
      const recharges = await Recharge.find(rechargeQuery)
        .sort({ createdAt: -1 })
        .limit(type === 'all' ? pageSize : pageSize);

      list.push(...recharges.map(item => ({
        id: item._id,
        type: 'recharge',
        amount: item.amount,
        description: '充值',
        createdAt: item.createdAt
      })));

      total += rechargeTotal;
    }

    // 排序并分页
    list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    const skip = (page - 1) * pageSize;
    const paginatedList = list.slice(skip, skip + pageSize);

    sendSuccess(res, {
      list: paginatedList,
      total
    });
  } catch (error) {
    console.error('查询购买记录错误:', error);
    sendError(res, 500, '服务器错误');
  }
};

// 提交报账申请
exports.submitReimbursement = async (req, res) => {
  try {
    const { amount, description, attachments } = req.body;

    if (!amount || amount <= 0) {
      return sendError(res, 400, '报账金额必须大于0');
    }

    if (req.user.role !== 'order_taker') {
      return sendError(res, 403, '只有接单员可以提交报账');
    }

    const reimbursement = await Reimbursement.create({
      userId: req.user._id,
      amount,
      description: description || '',
      attachments: attachments || [],
      status: 'pending'
    });

    sendSuccess(res, {
      id: reimbursement._id,
      amount: reimbursement.amount,
      description: reimbursement.description,
      status: reimbursement.status
    }, '提交成功');
  } catch (error) {
    console.error('提交报账申请错误:', error);
    sendError(res, 500, '服务器错误');
  }
};

// 查询报账记录
exports.getReimbursementRecords = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const pageSize = parseInt(req.query.pageSize) || 10;
    const status = req.query.status;

    const query = {};
    if (req.user.role === 'order_taker') {
      query.userId = req.user._id;
    }
    if (status) {
      query.status = status;
    }

    const skip = (page - 1) * pageSize;
    const total = await Reimbursement.countDocuments(query);
    const list = await Reimbursement.find(query)
      .populate('userId', 'username')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(pageSize);

    sendSuccess(res, {
      list: list.map(item => ({
        id: item._id,
        amount: item.amount,
        description: item.description,
        status: item.status,
        createdAt: item.createdAt,
        reviewedAt: item.reviewedAt
      })),
      total
    });
  } catch (error) {
    console.error('查询报账记录错误:', error);
    sendError(res, 500, '服务器错误');
  }
};

// 审核报账
exports.approveReimbursement = async (req, res) => {
  try {
    const { id } = req.params;
    const { action, comment } = req.body;

    if (!action || !['approve', 'reject'].includes(action)) {
      return sendError(res, 400, '操作类型错误');
    }

    const reimbursement = await Reimbursement.findById(id);
    if (!reimbursement) {
      return sendError(res, 404, '报账记录不存在');
    }

    reimbursement.status = action === 'approve' ? 'approved' : 'rejected';
    reimbursement.reviewerId = req.user._id;
    reimbursement.reviewComment = comment || '';
    reimbursement.reviewedAt = new Date();

    if (action === 'approve') {
      // 增加用户洲币
      const user = await User.findById(reimbursement.userId);
      user.starCoins += reimbursement.amount;
      await user.save();
    }

    await reimbursement.save();

    sendSuccess(res, {}, action === 'approve' ? '审核通过' : '审核拒绝');
  } catch (error) {
    console.error('审核报账错误:', error);
    sendError(res, 500, '服务器错误');
  }
};

// 获取财务统计数据
exports.getStatistics = async (req, res) => {
  try {
    const startDate = req.query.startDate ? new Date(req.query.startDate) : null;
    const endDate = req.query.endDate ? new Date(req.query.endDate) : null;

    const query = {};
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = startDate;
      if (endDate) query.createdAt.$lte = endDate;
    }

    const totalRecharge = await Recharge.aggregate([
      { $match: { ...query, status: 'completed' } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);

    const totalPurchase = await Order.aggregate([
      { $match: { ...query, type: 'product', status: 'completed' } },
      { $group: { _id: null, total: { $sum: '$totalPrice' } } }
    ]);

    const totalReimbursement = await Reimbursement.aggregate([
      { $match: { ...query, status: 'approved' } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);

    const totalRevenue = (totalRecharge[0]?.total || 0) - (totalReimbursement[0]?.total || 0);

    sendSuccess(res, {
      totalRevenue,
      totalRecharge: totalRecharge[0]?.total || 0,
      totalPurchase: totalPurchase[0]?.total || 0,
      totalReimbursement: totalReimbursement[0]?.total || 0,
      period: startDate && endDate ? `${startDate.toISOString()} - ${endDate.toISOString()}` : '全部'
    });
  } catch (error) {
    console.error('获取财务统计数据错误:', error);
    sendError(res, 500, '服务器错误');
  }
};

// 获取抽成配置
exports.getCommissionConfig = async (req, res) => {
  try {
    let config = await CommissionConfig.findOne();
    if (!config) {
      config = await CommissionConfig.create({
        orderTakerRate: 0.3,
        platformRate: 0.7
      });
    }

    sendSuccess(res, {
      orderTakerRate: config.orderTakerRate,
      platformRate: config.platformRate
    });
  } catch (error) {
    console.error('获取抽成配置错误:', error);
    sendError(res, 500, '服务器错误');
  }
};

// 更新抽成配置
exports.updateCommissionConfig = async (req, res) => {
  try {
    const { orderTakerRate, platformRate } = req.body;

    if (orderTakerRate === undefined || platformRate === undefined) {
      return sendError(res, 400, '抽成比例不能为空');
    }

    if (orderTakerRate < 0 || orderTakerRate > 1 || platformRate < 0 || platformRate > 1) {
      return sendError(res, 400, '抽成比例必须在0-1之间');
    }

    let config = await CommissionConfig.findOne();
    if (!config) {
      config = await CommissionConfig.create({ orderTakerRate, platformRate });
    } else {
      config.orderTakerRate = orderTakerRate;
      config.platformRate = platformRate;
      await config.save();
    }

    sendSuccess(res, {
      orderTakerRate: config.orderTakerRate,
      platformRate: config.platformRate
    }, '更新成功');
  } catch (error) {
    console.error('更新抽成配置错误:', error);
    sendError(res, 500, '服务器错误');
  }
};

// 获取客户本月消费排名
exports.getCustomerConsumptionRanking = async (req, res) => {
  try {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);

    const rankings = await Order.aggregate([
      {
        $match: {
          type: 'product',
          status: 'completed',
          createdAt: { $gte: startOfMonth, $lte: endOfMonth }
        }
      },
      {
        $group: {
          _id: '$customerId',
          totalConsumption: { $sum: '$totalPrice' }
        }
      },
      { $sort: { totalConsumption: -1 } },
      { $limit: 100 }
    ]);

    const userIds = rankings.map(r => r._id);
    const users = await User.find({ _id: { $in: userIds } }).select('username');

    const list = rankings.map((item, index) => {
      const user = users.find(u => u._id.toString() === item._id.toString());
      return {
        userId: item._id,
        username: user?.username || '',
        totalConsumption: item.totalConsumption,
        rank: index + 1
      };
    });

    const period = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    sendSuccess(res, { list, period });
  } catch (error) {
    console.error('获取客户消费排名错误:', error);
    sendError(res, 500, '服务器错误');
  }
};

// 获取接单员本月收入排名
exports.getOrderTakerIncomeRanking = async (req, res) => {
  try {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);

    const rankings = await Order.aggregate([
      {
        $match: {
          type: 'game',
          status: 'completed',
          orderTakerId: { $exists: true },
          createdAt: { $gte: startOfMonth, $lte: endOfMonth }
        }
      },
      {
        $group: {
          _id: '$orderTakerId',
          totalIncome: { $sum: '$amount' }
        }
      },
      { $sort: { totalIncome: -1 } },
      { $limit: 100 }
    ]);

    const userIds = rankings.map(r => r._id);
    const users = await User.find({ _id: { $in: userIds } }).select('username number');

    const list = rankings.map((item, index) => {
      const user = users.find(u => u._id.toString() === item._id.toString());
      return {
        userId: item._id,
        username: user?.username || '',
        number: user?.number || 0,
        totalIncome: item.totalIncome,
        rank: index + 1
      };
    });

    const period = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    sendSuccess(res, { list, period });
  } catch (error) {
    console.error('获取接单员收入排名错误:', error);
    sendError(res, 500, '服务器错误');
  }
};

// 获取接单员收入余额
exports.getIncomeBalance = async (req, res) => {
  try {
    if (req.user.role !== 'order_taker') {
      return sendError(res, 403, '只有接单员可以查看收入余额');
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return sendError(res, 404, '用户不存在');
    }

    // 计算待结算金额（订单已完成但未结算的收入）
    const pendingOrders = await Order.find({
      orderTakerId: req.user._id,
      status: 'completed',
      incomeSettled: false
    });

    let pendingAmount = 0;
    for (const order of pendingOrders) {
      let commissionRate = order.commissionRate;
      if (!commissionRate) {
        // 如果没有抽成比例，使用默认值计算
        const config = await CommissionConfig.findOne();
        commissionRate = config ? config.platformRate * 100 : 30;
      }
      const orderTakerAmount = order.amount * (1 - commissionRate / 100);
      pendingAmount += orderTakerAmount;
    }

    // 计算累计总收入（已结算的收入）
    const totalIncomeRecords = await IncomeRecord.aggregate([
      { $match: { userId: new mongoose.Types.ObjectId(req.user._id) } },
      { $group: { _id: null, total: { $sum: '$actualAmount' } } }
    ]);
    const totalIncome = totalIncomeRecords[0]?.total || 0;

    sendSuccess(res, {
      balance: user.incomeBalance || 0,
      pendingAmount: pendingAmount,
      totalIncome: totalIncome
    });
  } catch (error) {
    console.error('获取收入余额错误:', error);
    sendError(res, 500, '服务器错误');
  }
};

// 提交提现申请
exports.submitWithdraw = async (req, res) => {
  try {
    if (req.user.role !== 'order_taker') {
      return sendError(res, 403, '只有接单员可以提现');
    }

    const { amount, method, account } = req.body;

    if (!amount || amount <= 0) {
      return sendError(res, 400, '提现金额必须大于0');
    }

    if (!method || !['wechat', 'alipay'].includes(method)) {
      return sendError(res, 400, '提现方式必须是 wechat 或 alipay');
    }

    if (!account) {
      return sendError(res, 400, '收款账号不能为空');
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return sendError(res, 404, '用户不存在');
    }

    const balance = user.incomeBalance || 0;
    if (amount > balance) {
      return sendError(res, 400, '提现金额不能超过收入余额');
    }

    // 使用事务确保数据一致性
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      // 扣除收入余额
      user.incomeBalance = balance - amount;
      await user.save({ session });

      // 创建提现记录
      const withdrawRecord = await WithdrawRecord.create([{
        userId: req.user._id,
        amount,
        method,
        account,
        status: 'pending'
      }], { session });

      await session.commitTransaction();
      session.endSession();

      sendSuccess(res, {
        withdrawId: withdrawRecord[0]._id,
        amount: withdrawRecord[0].amount,
        status: withdrawRecord[0].status,
        createdAt: withdrawRecord[0].createdAt
      }, '提现申请已提交');
    } catch (error) {
      await session.abortTransaction();
      session.endSession();
      throw error;
    }
  } catch (error) {
    console.error('提交提现申请错误:', error);
    sendError(res, 500, '服务器错误');
  }
};

// 获取提现记录
exports.getWithdrawRecords = async (req, res) => {
  try {
    if (req.user.role !== 'order_taker') {
      return sendError(res, 403, '只有接单员可以查看提现记录');
    }

    const page = parseInt(req.query.page) || 1;
    const pageSize = parseInt(req.query.pageSize) || 20;
    const status = req.query.status;

    const query = { userId: req.user._id };
    if (status) {
      query.status = status;
    }

    const skip = (page - 1) * pageSize;
    const total = await WithdrawRecord.countDocuments(query);
    const list = await WithdrawRecord.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(pageSize);

    sendSuccess(res, {
      list: list.map(item => ({
        id: item._id,
        amount: item.amount,
        method: item.method,
        account: item.account,
        status: item.status,
        remark: item.remark || '',
        createdAt: item.createdAt,
        processedAt: item.processedAt
      })),
      total,
      page,
      pageSize
    });
  } catch (error) {
    console.error('获取提现记录错误:', error);
    sendError(res, 500, '服务器错误');
  }
};

// 审核提现申请（管理员）
exports.approveWithdraw = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, remark } = req.body;

    if (!status || !['completed', 'rejected'].includes(status)) {
      return sendError(res, 400, '审核状态必须是 completed 或 rejected');
    }

    const withdrawRecord = await WithdrawRecord.findById(id);
    if (!withdrawRecord) {
      return sendError(res, 404, '提现记录不存在');
    }

    if (withdrawRecord.status !== 'pending') {
      return sendError(res, 400, '该提现申请已处理');
    }

    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      withdrawRecord.status = status;
      withdrawRecord.remark = remark || '';
      withdrawRecord.processedAt = new Date();
      withdrawRecord.processorId = req.user._id;

      // 如果审核拒绝，退回金额到收入余额
      if (status === 'rejected') {
        const user = await User.findById(withdrawRecord.userId);
        if (user) {
          user.incomeBalance = (user.incomeBalance || 0) + withdrawRecord.amount;
          await user.save({ session });
        }
      }

      await withdrawRecord.save({ session });
      await session.commitTransaction();
      session.endSession();

      sendSuccess(res, {
        id: withdrawRecord._id,
        status: withdrawRecord.status,
        processedAt: withdrawRecord.processedAt
      }, '审核成功');
    } catch (error) {
      await session.abortTransaction();
      session.endSession();
      throw error;
    }
  } catch (error) {
    console.error('审核提现申请错误:', error);
    sendError(res, 500, '服务器错误');
  }
};

