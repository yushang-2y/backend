const Product = require('../models/Product');
const Order = require('../models/Order');
const User = require('../models/User');
const { sendSuccess, sendError } = require('../utils/response');
const QRCode = require('qrcode');

// 获取商品列表
exports.getProducts = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const pageSize = parseInt(req.query.pageSize) || 10;
    const status = req.query.status || 'active';

    const query = {};
    if (status !== 'all') {
      query.status = status;
    }

    const skip = (page - 1) * pageSize;
    const total = await Product.countDocuments(query);
    const list = await Product.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(pageSize);

    sendSuccess(res, {
      list: list.map(item => ({
        id: item._id,
        name: item.name,
        price: item.price,
        description: item.description,
        image: item.image,
        status: item.status,
        commissionRate: item.commissionRate
      })),
      total
    });
  } catch (error) {
    console.error('获取商品列表错误:', error);
    sendError(res, 500, '服务器错误');
  }
};

// 获取商品详情
exports.getProduct = async (req, res) => {
  try {
    const { productId } = req.params;

    const product = await Product.findById(productId);
    if (!product) {
      return sendError(res, 404, '商品不存在');
    }

    sendSuccess(res, {
      id: product._id,
      name: product.name,
      price: product.price,
      description: product.description,
      image: product.image,
      status: product.status,
      commissionRate: product.commissionRate,
      createdAt: product.createdAt,
      updatedAt: product.updatedAt
    });
  } catch (error) {
    console.error('获取商品详情错误:', error);
    sendError(res, 500, '服务器错误');
  }
};

// 创建商品
exports.createProduct = async (req, res) => {
  try {
    const { name, price, description, image, commissionRate } = req.body;

    if (!name || price === undefined) {
      return sendError(res, 400, '商品名称和价格不能为空');
    }

    // 只有一级管理员可以设置商品的抽成比例
    const productData = {
      name,
      price,
      description: description || '',
      image: image || ''
    };

    if (req.user.role === 'admin' && commissionRate !== undefined) {
      if (commissionRate < 0 || commissionRate > 100) {
        return sendError(res, 400, '抽成比例必须在0-100之间');
      }
      productData.commissionRate = commissionRate;
    }

    const product = await Product.create(productData);

    sendSuccess(res, {
      id: product._id,
      name: product.name,
      price: product.price,
      description: product.description,
      image: product.image,
      status: product.status,
      commissionRate: product.commissionRate
    }, '创建成功');
  } catch (error) {
    console.error('创建商品错误:', error);
    sendError(res, 500, '服务器错误');
  }
};

// 更新商品
exports.updateProduct = async (req, res) => {
  try {
    const { productId } = req.params;
    const { name, price, description, image, status, commissionRate } = req.body;

    const product = await Product.findById(productId);
    if (!product) {
      return sendError(res, 404, '商品不存在');
    }

    if (name !== undefined) product.name = name;
    if (price !== undefined) product.price = price;
    if (description !== undefined) product.description = description;
    if (image !== undefined) product.image = image;
    if (status !== undefined) product.status = status;

    // 只有一级管理员可以设置商品的抽成比例
    if (req.user.role === 'admin' && commissionRate !== undefined) {
      if (commissionRate < 0 || commissionRate > 100) {
        return sendError(res, 400, '抽成比例必须在0-100之间');
      }
      product.commissionRate = commissionRate;
    }

    await product.save();

    sendSuccess(res, {
      id: product._id,
      name: product.name,
      price: product.price,
      description: product.description,
      image: product.image,
      status: product.status,
      commissionRate: product.commissionRate
    }, '更新成功');
  } catch (error) {
    console.error('更新商品错误:', error);
    sendError(res, 500, '服务器错误');
  }
};

// 删除商品
exports.deleteProduct = async (req, res) => {
  try {
    const { productId } = req.params;

    const product = await Product.findById(productId);
    if (!product) {
      return sendError(res, 404, '商品不存在');
    }

    await Product.findByIdAndDelete(productId);
    sendSuccess(res, {}, '删除成功');
  } catch (error) {
    console.error('删除商品错误:', error);
    sendError(res, 500, '服务器错误');
  }
};

// 购买商品
exports.purchaseProduct = async (req, res) => {
  try {
    const { productId } = req.params;
    const { quantity = 1 } = req.body;

    if (req.user.role !== 'customer') {
      return sendError(res, 403, '只有客户可以购买商品');
    }

    const product = await Product.findById(productId);
    if (!product || product.status !== 'active') {
      return sendError(res, 404, '商品不存在或已下架');
    }

    const totalPrice = product.price * quantity;
    const user = await User.findById(req.user._id);

    if (user.starCoins < totalPrice) {
      return sendError(res, 400, '洲币余额不足');
    }

    // 扣除洲币
    user.starCoins -= totalPrice;
    await user.save();

    // 创建订单
    const order = await Order.create({
      type: 'product',
      productId: product._id,
      quantity,
      customerId: user._id,
      amount: totalPrice,
      totalPrice,
      status: 'completed'
    });

    sendSuccess(res, {
      orderId: order._id,
      productId: product._id,
      quantity,
      totalPrice,
      remainingCoins: user.starCoins
    }, '购买成功');
  } catch (error) {
    console.error('购买商品错误:', error);
    sendError(res, 500, '服务器错误');
  }
};

// 上传商品图片
exports.uploadImage = async (req, res) => {
  try {
    if (!req.file) {
      return sendError(res, 400, '请上传图片文件');
    }

    const fileUrl = `/uploads/${req.file.filename}`;
    sendSuccess(res, { url: fileUrl }, '上传成功');
  } catch (error) {
    console.error('上传商品图片错误:', error);
    sendError(res, 500, '服务器错误');
  }
};

// 生成商品二维码
exports.generateQRCode = async (req, res) => {
  try {
    const { productId } = req.params;

    const product = await Product.findById(productId);
    if (!product) {
      return sendError(res, 404, '商品不存在');
    }

    // 生成二维码（包含商品信息）
    const qrData = JSON.stringify({
      productId: product._id.toString(),
      name: product.name,
      price: product.price
    });

    const qrcodeUrl = await QRCode.toDataURL(qrData);

    sendSuccess(res, { qrcodeUrl }, '生成成功');
  } catch (error) {
    console.error('生成二维码错误:', error);
    sendError(res, 500, '服务器错误');
  }
};

