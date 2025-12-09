const { WeChatPay, Alipay, generateOrderNo } = require('../utils/payment');
const { Recharge } = require('../models/Finance');
const User = require('../models/User');
const { sendSuccess, sendError } = require('../utils/response');

// 初始化支付实例
let wechatPay = null;
let alipay = null;

// 初始化支付配置
function initPayment() {
  if (process.env.WECHAT_APPID && process.env.WECHAT_MCHID && process.env.WECHAT_API_KEY) {
    wechatPay = new WeChatPay({
      appId: process.env.WECHAT_APPID,
      mchId: process.env.WECHAT_MCHID,
      apiKey: process.env.WECHAT_API_KEY,
      privateKey: process.env.WECHAT_PRIVATE_KEY, // RSA私钥（可选，用于小程序支付签名）
      notifyUrl: process.env.WECHAT_NOTIFY_URL || `${process.env.BASE_URL || 'http://localhost:8080'}/api/payment/wechat/notify`
    });
  }

  if (process.env.ALIPAY_APPID && process.env.ALIPAY_PRIVATE_KEY) {
    alipay = new Alipay({
      appId: process.env.ALIPAY_APPID,
      privateKey: process.env.ALIPAY_PRIVATE_KEY,
      publicKey: process.env.ALIPAY_PUBLIC_KEY,
      notifyUrl: process.env.ALIPAY_NOTIFY_URL || `${process.env.BASE_URL || 'http://localhost:8080'}/api/payment/alipay/notify`
    });
  }
}

// 初始化
initPayment();

/**
 * 创建支付订单（统一下单）
 */
exports.createPayment = async (req, res) => {
  try {
    const { amount, paymentMethod, openid } = req.body;

    if (!amount || amount <= 0) {
      return sendError(res, 400, '支付金额必须大于0');
    }

    if (!paymentMethod || !['wechat', 'alipay'].includes(paymentMethod)) {
      return sendError(res, 400, '支付方式错误，支持 wechat 或 alipay');
    }

    // 生成订单号
    const orderNo = generateOrderNo();

    // 洲币比例1:1
    const starCoins = amount;

    // 创建充值订单
    const recharge = await Recharge.create({
      userId: req.user._id,
      amount,
      starCoins,
      paymentMethod,
      status: 'pending',
      orderId: orderNo
    });

    let paymentParams = null;

    if (paymentMethod === 'wechat') {
      if (!wechatPay) {
        return sendError(res, 500, '微信支付未配置');
      }

      if (!openid) {
        return sendError(res, 400, '微信支付需要提供openid');
      }

      try {
        // 调用微信统一下单
        const result = await wechatPay.unifiedOrder({
          outTradeNo: orderNo,
          body: '充值',
          totalFee: amount,
          openid: openid,
          clientIp: req.ip || req.headers['x-forwarded-for'] || '127.0.0.1'
        });

        // 生成小程序支付参数
        paymentParams = wechatPay.generatePaymentParams(result.prepayId);

        // 保存prepay_id
        recharge.paymentInfo = {
          prepayId: result.prepayId,
          codeUrl: result.codeUrl
        };
        await recharge.save();
      } catch (error) {
        console.error('微信支付统一下单错误:', error);
        recharge.status = 'failed';
        await recharge.save();
        return sendError(res, 500, `微信支付下单失败: ${error.message}`);
      }
    } else if (paymentMethod === 'alipay') {
      if (!alipay) {
        return sendError(res, 500, '支付宝支付未配置');
      }

      try {
        // 调用支付宝统一下单
        const result = await alipay.unifiedOrder({
          outTradeNo: orderNo,
          subject: '充值',
          totalAmount: amount
        });

        paymentParams = {
          orderString: result.orderString
        };

        // 保存订单信息
        recharge.paymentInfo = {
          orderString: result.orderString
        };
        await recharge.save();
      } catch (error) {
        console.error('支付宝统一下单错误:', error);
        recharge.status = 'failed';
        await recharge.save();
        return sendError(res, 500, `支付宝下单失败: ${error.message}`);
      }
    }

    sendSuccess(res, {
      orderNo: orderNo,
      paymentParams: paymentParams
    }, '订单创建成功');
  } catch (error) {
    console.error('创建支付订单错误:', error);
    sendError(res, 500, '服务器错误');
  }
};

/**
 * 微信支付回调
 */
exports.wechatNotify = async (req, res) => {
  try {
    if (!wechatPay) {
      return res.status(500).send('<xml><return_code><![CDATA[FAIL]]></return_code><return_msg><![CDATA[微信支付未配置]]></return_msg></xml>');
    }

    // 获取XML数据（Express已解析为文本）
    const xmlData = req.body || '';
    
    if (!xmlData) {
      return res.send('<xml><return_code><![CDATA[FAIL]]></return_code><return_msg><![CDATA[数据为空]]></return_msg></xml>');
    }

    try {
      // 解析XML
      const result = await wechatPay.parseXML(xmlData);

        // 验证签名
        const sign = result.sign;
        delete result.sign;
        if (!wechatPay.verifySign(result, sign)) {
          console.error('微信支付回调签名验证失败');
          return res.send('<xml><return_code><![CDATA[FAIL]]></return_code><return_msg><![CDATA[签名验证失败]]></return_msg></xml>');
        }

        // 验证业务结果
        if (result.return_code === 'SUCCESS' && result.result_code === 'SUCCESS') {
          const outTradeNo = result.out_trade_no;
          const transactionId = result.transaction_id;
          const totalFee = parseInt(result.total_fee) / 100; // 转换为元

          // 查找订单
          const recharge = await Recharge.findOne({ orderId: outTradeNo });
          if (!recharge) {
            console.error('订单不存在:', outTradeNo);
            return res.send('<xml><return_code><![CDATA[FAIL]]></return_code><return_msg><![CDATA[订单不存在]]></return_msg></xml>');
          }

          // 检查订单状态
          if (recharge.status === 'completed') {
            return res.send('<xml><return_code><![CDATA[SUCCESS]]></return_code><return_msg><![CDATA[OK]]></return_msg></xml>');
          }

          // 更新订单状态
          recharge.status = 'completed';
          recharge.paymentInfo = {
            ...recharge.paymentInfo,
            transactionId: transactionId,
            paidAt: new Date()
          };
          await recharge.save();

          // 增加用户洲币
          const user = await User.findById(recharge.userId);
          if (user) {
            user.starCoins += recharge.starCoins;
            await user.save();
          }

          console.log('微信支付成功:', outTradeNo);
          return res.send('<xml><return_code><![CDATA[SUCCESS]]></return_code><return_msg><![CDATA[OK]]></return_msg></xml>');
        } else {
          console.error('微信支付失败:', result.err_code_des || result.return_msg);
          // 更新订单状态为失败
          const recharge = await Recharge.findOne({ orderId: result.out_trade_no });
          if (recharge && recharge.status === 'pending') {
            recharge.status = 'failed';
            await recharge.save();
          }
          return res.send('<xml><return_code><![CDATA[SUCCESS]]></return_code><return_msg><![CDATA[OK]]></return_msg></xml>');
        }
      } catch (error) {
        console.error('处理微信支付回调错误:', error);
        return res.send('<xml><return_code><![CDATA[FAIL]]></return_code><return_msg><![CDATA[处理失败]]></return_msg></xml>');
      }
  } catch (error) {
    console.error('微信支付回调错误:', error);
    res.status(500).send('<xml><return_code><![CDATA[FAIL]]></return_code><return_msg><![CDATA[服务器错误]]></return_msg></xml>');
  }
};

/**
 * 支付宝支付回调
 */
exports.alipayNotify = async (req, res) => {
  try {
    if (!alipay) {
      return res.status(500).send('fail');
    }

    const notifyData = req.body;

    // 验证签名
    const sign = notifyData.sign;
    delete notifyData.sign;
    delete notifyData.sign_type;

    if (!alipay.verifySign(notifyData, sign)) {
      console.error('支付宝回调签名验证失败');
      return res.send('fail');
    }

    // 验证业务结果
    if (notifyData.trade_status === 'TRADE_SUCCESS' || notifyData.trade_status === 'TRADE_FINISHED') {
      const outTradeNo = notifyData.out_trade_no;
      const tradeNo = notifyData.trade_no;
      const totalAmount = parseFloat(notifyData.total_amount);

      // 查找订单
      const recharge = await Recharge.findOne({ orderId: outTradeNo });
      if (!recharge) {
        console.error('订单不存在:', outTradeNo);
        return res.send('fail');
      }

      // 检查订单状态
      if (recharge.status === 'completed') {
        return res.send('success');
      }

      // 更新订单状态
      recharge.status = 'completed';
      recharge.paymentInfo = {
        ...recharge.paymentInfo,
        tradeNo: tradeNo,
        paidAt: new Date()
      };
      await recharge.save();

      // 增加用户洲币
      const user = await User.findById(recharge.userId);
      if (user) {
        user.starCoins += recharge.starCoins;
        await user.save();
      }

      console.log('支付宝支付成功:', outTradeNo);
      return res.send('success');
    } else {
      console.error('支付宝支付失败:', notifyData.trade_status);
      // 更新订单状态为失败
      const recharge = await Recharge.findOne({ orderId: notifyData.out_trade_no });
      if (recharge && recharge.status === 'pending') {
        recharge.status = 'failed';
        await recharge.save();
      }
      return res.send('success');
    }
  } catch (error) {
    console.error('处理支付宝回调错误:', error);
    return res.send('fail');
  }
};

/**
 * 查询支付订单状态
 */
exports.queryPaymentStatus = async (req, res) => {
  try {
    const { orderNo } = req.query;

    if (!orderNo) {
      return sendError(res, 400, '订单号不能为空');
    }

    const recharge = await Recharge.findOne({ orderId: orderNo, userId: req.user._id });

    if (!recharge) {
      return sendError(res, 404, '订单不存在');
    }

    sendSuccess(res, {
      orderNo: recharge.orderId,
      status: recharge.status,
      amount: recharge.amount,
      starCoins: recharge.starCoins,
      createdAt: recharge.createdAt
    });
  } catch (error) {
    console.error('查询支付订单状态错误:', error);
    sendError(res, 500, '服务器错误');
  }
};
