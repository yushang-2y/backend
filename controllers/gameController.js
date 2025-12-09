const { Game, Coach, Referrer, Referral } = require('../models/Game');
const Order = require('../models/Order');
const User = require('../models/User');
const Product = require('../models/Product');
const { CommissionConfig, IncomeRecord } = require('../models/Finance');
const { sendSuccess, sendError } = require('../utils/response');

// 获取订单使用的抽成比例（商品的 commissionRate > 全局的 platformRate）
const getCommissionRate = async (order) => {
  let commissionRate = null;
  
  // 如果是商品订单，检查商品是否有抽成比例
  if (order.type === 'product' && order.productId) {
    const product = await Product.findById(order.productId);
    if (product && product.commissionRate !== undefined) {
      commissionRate = product.commissionRate;
    }
  }
  
  // 如果商品没有设置抽成比例，使用全局配置
  if (commissionRate === null) {
    const config = await CommissionConfig.findOne();
    if (config && config.platformRate !== undefined) {
      // platformRate 是平台抽成比例（0-1），需要转换为百分比（0-100）
      commissionRate = config.platformRate * 100;
    } else {
      // 默认抽成比例 30%
      commissionRate = 30;
    }
  }
  
  return commissionRate;
};

// 计算接单员实际收入金额
const calculateOrderTakerAmount = (amount, commissionRate) => {
  return amount * (1 - commissionRate / 100);
};

// 获取热门游戏列表
exports.getHotGames = async (req, res) => {
  try {
    const games = await Game.find({ isHot: true }).sort({ createdAt: -1 });

    sendSuccess(res, {
      list: games.map(item => ({
        id: item._id,
        name: item.name,
        icon: item.icon,
        description: item.description
      }))
    });
  } catch (error) {
    console.error('获取热门游戏列表错误:', error);
    sendError(res, 500, '服务器错误');
  }
};

// 获取游戏详情
exports.getGame = async (req, res) => {
  try {
    const { gameId } = req.params;

    const game = await Game.findById(gameId);
    if (!game) {
      return sendError(res, 404, '游戏不存在');
    }

    sendSuccess(res, {
      id: game._id,
      name: game.name,
      icon: game.icon,
      description: game.description,
      isHot: game.isHot
    });
  } catch (error) {
    console.error('获取游戏详情错误:', error);
    sendError(res, 500, '服务器错误');
  }
};

// 获取电竞教练/服务列表
exports.getCoaches = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const pageSize = parseInt(req.query.pageSize) || 10;
    const gameId = req.query.gameId;

    const query = {};
    if (gameId) {
      query.gameId = gameId;
    }

    const skip = (page - 1) * pageSize;
    const total = await Coach.countDocuments(query);
    const list = await Coach.find(query)
      .populate('gameId', 'name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(pageSize);

    sendSuccess(res, {
      list: list.map(item => ({
        id: item._id,
        name: item.name,
        gameId: item.gameId?._id,
        price: item.price,
        rating: item.rating,
        avatar: item.avatar
      })),
      total
    });
  } catch (error) {
    console.error('获取教练列表错误:', error);
    sendError(res, 500, '服务器错误');
  }
};

// 获取教练详情
exports.getCoach = async (req, res) => {
  try {
    const { coachId } = req.params;

    const coach = await Coach.findById(coachId).populate('gameId', 'name icon');
    if (!coach) {
      return sendError(res, 404, '教练不存在');
    }

    sendSuccess(res, {
      id: coach._id,
      name: coach.name,
      gameId: coach.gameId?._id,
      gameName: coach.gameId?.name,
      price: coach.price,
      rating: coach.rating,
      avatar: coach.avatar,
      description: coach.description
    });
  } catch (error) {
    console.error('获取教练详情错误:', error);
    sendError(res, 500, '服务器错误');
  }
};

// 创建订单
exports.createOrder = async (req, res) => {
  try {
    const { gameId, coachId, serviceType, duration, requirements } = req.body;

    if (!gameId || !coachId || !duration) {
      return sendError(res, 400, '游戏ID、教练ID和时长不能为空');
    }

    if (req.user.role !== 'customer') {
      return sendError(res, 403, '只有客户可以创建订单');
    }

    const coach = await Coach.findById(coachId);
    if (!coach) {
      return sendError(res, 404, '教练不存在');
    }

    const amount = coach.price * duration;
    const user = await User.findById(req.user._id);

    if (user.starCoins < amount) {
      return sendError(res, 400, '洲币余额不足');
    }

    // 扣除洲币
    user.starCoins -= amount;
    await user.save();

    // 计算抽成比例和接单员金额
    const commissionRate = await getCommissionRate({ type: 'game' });
    const orderTakerAmount = calculateOrderTakerAmount(amount, commissionRate);

    // 创建订单
    const order = await Order.create({
      type: 'game',
      gameId,
      coachId,
      serviceType: serviceType || '',
      duration,
      requirements: requirements || '',
      customerId: user._id,
      amount,
      totalPrice: amount,
      commissionRate,
      orderTakerAmount,
      status: 'pending'
    });

    sendSuccess(res, {
      id: order._id,
      gameId: order.gameId,
      coachId: order.coachId,
      amount: order.amount,
      status: order.status
    }, '订单创建成功');
  } catch (error) {
    console.error('创建订单错误:', error);
    sendError(res, 500, '服务器错误');
  }
};

// 获取订单列表
exports.getOrders = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const pageSize = parseInt(req.query.pageSize) || 10;
    const status = req.query.status;
    const role = req.query.role;

    const query = {};
    if (role === 'customer') {
      query.customerId = req.user._id;
    } else if (role === 'order_taker') {
      query.orderTakerId = req.user._id;
    } else {
      // 根据用户角色自动过滤
      if (req.user.role === 'customer') {
        query.customerId = req.user._id;
      } else if (req.user.role === 'order_taker') {
        query.orderTakerId = req.user._id;
      }
    }

    if (status) {
      query.status = status;
    }

    const skip = (page - 1) * pageSize;
    const total = await Order.countDocuments(query);
    const list = await Order.find(query)
      .populate('gameId', 'name')
      .populate('coachId', 'name')
      .populate('customerId', 'username')
      .populate('orderTakerId', 'username')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(pageSize);

    sendSuccess(res, {
      list: await Promise.all(list.map(async (item) => {
        // 计算抽成信息
        let commissionRate = item.commissionRate;
        let orderTakerAmount = item.orderTakerAmount;
        
        if (!commissionRate) {
          commissionRate = await getCommissionRate(item);
          orderTakerAmount = calculateOrderTakerAmount(item.amount, commissionRate);
        }
        
        return {
          id: item._id,
          gameId: item.gameId?._id,
          coachId: item.coachId?._id,
          customerId: item.customerId?._id,
          orderTakerId: item.orderTakerId?._id,
          status: item.status,
          amount: item.amount,
          commissionRate: commissionRate,
          orderTakerAmount: orderTakerAmount,
          createdAt: item.createdAt
        };
      })),
      total
    });
  } catch (error) {
    console.error('获取订单列表错误:', error);
    sendError(res, 500, '服务器错误');
  }
};

// 获取订单详情
exports.getOrder = async (req, res) => {
  try {
    const { orderId } = req.params;

    const order = await Order.findById(orderId)
      .populate('gameId', 'name icon')
      .populate('coachId', 'name avatar price')
      .populate('customerId', 'username')
      .populate('orderTakerId', 'username');

    if (!order) {
      return sendError(res, 404, '订单不存在');
    }

    // 检查权限
    if (req.user.role === 'customer' && order.customerId._id.toString() !== req.user._id.toString()) {
      return sendError(res, 403, '无权访问此订单');
    }
    if (req.user.role === 'order_taker' && order.orderTakerId && order.orderTakerId._id.toString() !== req.user._id.toString()) {
      return sendError(res, 403, '无权访问此订单');
    }

    // 计算抽成信息（如果订单中没有，则重新计算）
    let commissionRate = order.commissionRate;
    let orderTakerAmount = order.orderTakerAmount;
    
    if (!commissionRate) {
      commissionRate = await getCommissionRate(order);
      orderTakerAmount = calculateOrderTakerAmount(order.amount, commissionRate);
    }

    sendSuccess(res, {
      id: order._id,
      type: order.type,
      gameId: order.gameId?._id,
      gameName: order.gameId?.name,
      coachId: order.coachId?._id,
      coachName: order.coachId?.name,
      customerId: order.customerId?._id,
      customerName: order.customerId?.username,
      orderTakerId: order.orderTakerId?._id,
      orderTakerName: order.orderTakerId?.username,
      status: order.status,
      amount: order.amount,
      totalPrice: order.totalPrice,
      commissionRate: commissionRate,
      orderTakerAmount: orderTakerAmount,
      serviceType: order.serviceType,
      duration: order.duration,
      requirements: order.requirements,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt
    });
  } catch (error) {
    console.error('获取订单详情错误:', error);
    sendError(res, 500, '服务器错误');
  }
};

// 接单员接单
exports.acceptOrder = async (req, res) => {
  try {
    const { orderId } = req.params;

    if (req.user.role !== 'order_taker') {
      return sendError(res, 403, '只有接单员可以接单');
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return sendError(res, 404, '订单不存在');
    }

    if (order.status !== 'pending') {
      return sendError(res, 400, '订单状态不允许接单');
    }

    if (order.orderTakerId) {
      return sendError(res, 400, '订单已被接取');
    }

    order.orderTakerId = req.user._id;
    order.status = 'accepted';
    await order.save();

    sendSuccess(res, {
      id: order._id,
      status: order.status,
      orderTakerId: order.orderTakerId
    }, '接单成功');
  } catch (error) {
    console.error('接单错误:', error);
    sendError(res, 500, '服务器错误');
  }
};

// 更新订单状态
exports.updateOrderStatus = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { status } = req.body;

    if (!status || !['pending', 'accepted', 'completed', 'cancelled'].includes(status)) {
      return sendError(res, 400, '订单状态无效');
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return sendError(res, 404, '订单不存在');
    }

    // 权限检查
    if (req.user.role === 'customer' && order.customerId.toString() !== req.user._id.toString()) {
      return sendError(res, 403, '无权操作此订单');
    }
    if (req.user.role === 'order_taker' && order.orderTakerId && order.orderTakerId.toString() !== req.user._id.toString()) {
      return sendError(res, 403, '无权操作此订单');
    }

    order.status = status;
    
    // 如果订单完成，结算接单员收入
    if (status === 'completed' && order.orderTakerId && !order.incomeSettled) {
      // 计算抽成比例和实际收入
      let commissionRate = order.commissionRate;
      let orderTakerAmount = order.orderTakerAmount;
      
      if (!commissionRate) {
        commissionRate = await getCommissionRate(order);
        orderTakerAmount = calculateOrderTakerAmount(order.amount, commissionRate);
        order.commissionRate = commissionRate;
        order.orderTakerAmount = orderTakerAmount;
      }
      
      // 更新接单员收入余额
      const orderTaker = await User.findById(order.orderTakerId);
      if (orderTaker) {
        orderTaker.incomeBalance = (orderTaker.incomeBalance || 0) + orderTakerAmount;
        await orderTaker.save();
        
        // 记录收入明细
        await IncomeRecord.create({
          userId: order.orderTakerId,
          orderId: order._id,
          orderAmount: order.amount,
          commissionRate: commissionRate,
          actualAmount: orderTakerAmount
        });
        
        order.incomeSettled = true;
      }
    }
    
    await order.save();

    sendSuccess(res, {
      id: order._id,
      status: order.status
    }, '更新成功');
  } catch (error) {
    console.error('更新订单状态错误:', error);
    sendError(res, 500, '服务器错误');
  }
};

// 获取推荐官信息
exports.getReferrers = async (req, res) => {
  try {
    const referrers = await Referrer.find().sort({ createdAt: -1 });

    sendSuccess(res, {
      list: referrers.map(item => ({
        id: item._id,
        name: item.name,
        avatar: item.avatar,
        description: item.description
      }))
    });
  } catch (error) {
    console.error('获取推荐官信息错误:', error);
    sendError(res, 500, '服务器错误');
  }
};

// 创建推荐关系
exports.createReferral = async (req, res) => {
  try {
    const { referrerId, customerId } = req.body;

    if (!referrerId || !customerId) {
      return sendError(res, 400, '推荐官ID和客户ID不能为空');
    }

    // 检查推荐关系是否已存在
    const existing = await Referral.findOne({ referrerId, customerId });
    if (existing) {
      return sendError(res, 400, '推荐关系已存在');
    }

    const referral = await Referral.create({
      referrerId,
      customerId
    });

    sendSuccess(res, {
      id: referral._id,
      referrerId: referral.referrerId,
      customerId: referral.customerId
    }, '创建成功');
  } catch (error) {
    console.error('创建推荐关系错误:', error);
    sendError(res, 500, '服务器错误');
  }
};

// 获取推荐奖励记录
exports.getReferralRewards = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const pageSize = parseInt(req.query.pageSize) || 10;

    const query = {};
    if (req.user.role === 'customer') {
      query.customerId = req.user._id;
    } else {
      query.referrerId = req.user._id;
    }

    const skip = (page - 1) * pageSize;
    const total = await Referral.countDocuments(query);
    const list = await Referral.find(query)
      .populate('referrerId', 'name')
      .populate('customerId', 'username')
      .populate('orderId', 'amount')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(pageSize);

    sendSuccess(res, {
      list: list.map(item => ({
        id: item._id,
        referrerId: item.referrerId?._id,
        orderId: item.orderId?._id,
        reward: item.reward,
        createdAt: item.createdAt
      })),
      total
    });
  } catch (error) {
    console.error('获取推荐奖励记录错误:', error);
    sendError(res, 500, '服务器错误');
  }
};

