const crypto = require('crypto');
const xml2js = require('xml2js');

/**
 * 生成随机字符串
 */
function generateNonceStr(length = 32) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

/**
 * 生成订单号
 */
function generateOrderNo() {
  const timestamp = Date.now();
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
  return `ORDER${timestamp}${random}`;
}

/**
 * 微信支付工具类
 */
class WeChatPay {
  constructor(config) {
    this.appId = config.appId;
    this.mchId = config.mchId;
    this.apiKey = config.apiKey;
    this.notifyUrl = config.notifyUrl;
    this.privateKey = config.privateKey; // RSA私钥（用于小程序支付签名）
  }

  /**
   * 生成签名
   */
  generateSign(params) {
    // 按字典序排序
    const sortedKeys = Object.keys(params).sort();
    const stringA = sortedKeys
      .filter(key => params[key] && key !== 'sign')
      .map(key => `${key}=${params[key]}`)
      .join('&');
    const stringSignTemp = `${stringA}&key=${this.apiKey}`;
    return crypto.createHash('md5').update(stringSignTemp, 'utf8').digest('hex').toUpperCase();
  }

  /**
   * 验证签名
   */
  verifySign(params, sign) {
    return this.generateSign(params) === sign;
  }

  /**
   * 统一下单
   */
  async unifiedOrder(orderData) {
    const {
      outTradeNo,
      body,
      totalFee,
      openid,
      clientIp = '127.0.0.1'
    } = orderData;

    const params = {
      appid: this.appId,
      mch_id: this.mchId,
      nonce_str: generateNonceStr(),
      body: body || '充值',
      out_trade_no: outTradeNo,
      total_fee: Math.round(totalFee * 100), // 转换为分
      spbill_create_ip: clientIp,
      notify_url: this.notifyUrl,
      trade_type: 'JSAPI',
      openid: openid
    };

    params.sign = this.generateSign(params);

    // 构建XML
    const xml = this.buildXML(params);

    try {
      // 调用微信支付统一下单API
      const response = await fetch('https://api.mch.weixin.qq.com/pay/unifiedorder', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/xml'
        },
        body: xml
      });

      const xmlData = await response.text();
      const result = await this.parseXML(xmlData);

      if (result.return_code === 'SUCCESS' && result.result_code === 'SUCCESS') {
        return {
          prepayId: result.prepay_id,
          codeUrl: result.code_url
        };
      } else {
        throw new Error(result.err_code_des || result.return_msg || '统一下单失败');
      }
    } catch (error) {
      console.error('微信支付统一下单错误:', error);
      throw error;
    }
  }

  /**
   * 生成小程序支付参数
   */
  generatePaymentParams(prepayId) {
    const timeStamp = Math.floor(Date.now() / 1000).toString();
    const nonceStr = generateNonceStr();
    const packageStr = `prepay_id=${prepayId}`;

    const signParams = {
      appId: this.appId,
      timeStamp,
      nonceStr,
      package: packageStr,
      signType: 'RSA'
    };

    // 注意：小程序支付需要使用RSA签名，这里简化处理
    // 实际项目中需要使用微信支付提供的RSA私钥进行签名
    const paySign = this.generateRSASign(signParams);

    return {
      timeStamp,
      nonceStr,
      package: packageStr,
      signType: 'RSA',
      paySign
    };
  }

  /**
   * 生成RSA签名（简化版，实际需要使用微信支付RSA私钥）
   * 注意：小程序支付需要使用RSA签名，这里需要配置RSA私钥
   * 如果配置了WECHAT_PRIVATE_KEY，则使用RSA签名，否则使用MD5（仅用于测试）
   */
  generateRSASign(params) {
    // 如果配置了RSA私钥，使用RSA签名
    if (this.privateKey) {
      const stringA = Object.keys(params)
        .sort()
        .map(key => `${key}=${params[key]}`)
        .join('&');
      const sign = crypto.createSign('RSA-SHA256');
      sign.update(stringA, 'utf8');
      return sign.sign(this.privateKey, 'base64');
    }
    
    // 否则使用MD5（仅用于测试，生产环境必须使用RSA）
    const stringA = Object.keys(params)
      .sort()
      .map(key => `${key}=${params[key]}`)
      .join('&');
    return crypto.createHash('md5').update(stringA, 'utf8').digest('hex');
  }

  /**
   * 构建XML
   */
  buildXML(params) {
    let xml = '<xml>';
    for (const key in params) {
      if (params[key]) {
        xml += `<${key}><![CDATA[${params[key]}]]></${key}>`;
      }
    }
    xml += '</xml>';
    return xml;
  }

  /**
   * 解析XML
   */
  async parseXML(xml) {
    return new Promise((resolve, reject) => {
      xml2js.parseString(xml, { explicitArray: false }, (err, result) => {
        if (err) {
          reject(err);
        } else {
          // 将XML对象转换为普通对象
          const data = {};
          if (result.xml) {
            for (const key in result.xml) {
              data[key] = result.xml[key];
            }
          }
          resolve(data);
        }
      });
    });
  }
}

/**
 * 支付宝支付工具类
 */
class Alipay {
  constructor(config) {
    this.appId = config.appId;
    this.privateKey = config.privateKey;
    this.publicKey = config.publicKey;
    this.notifyUrl = config.notifyUrl;
    this.gateway = config.gateway || 'https://openapi.alipay.com/gateway.do';
  }

  /**
   * 生成签名
   */
  generateSign(params) {
    const sortedKeys = Object.keys(params).sort();
    const stringA = sortedKeys
      .filter(key => params[key] && key !== 'sign' && key !== 'sign_type')
      .map(key => `${key}=${params[key]}`)
      .join('&');

    const sign = crypto.createSign('RSA-SHA256');
    sign.update(stringA, 'utf8');
    return sign.sign(this.privateKey, 'base64');
  }

  /**
   * 验证签名
   */
  verifySign(params, sign) {
    const sortedKeys = Object.keys(params).sort();
    const stringA = sortedKeys
      .filter(key => params[key] && key !== 'sign' && key !== 'sign_type')
      .map(key => `${key}=${params[key]}`)
      .join('&');

    const verify = crypto.createVerify('RSA-SHA256');
    verify.update(stringA, 'utf8');
    return verify.verify(this.publicKey, sign, 'base64');
  }

  /**
   * 统一下单
   */
  async unifiedOrder(orderData) {
    const {
      outTradeNo,
      subject,
      totalAmount,
      returnUrl
    } = orderData;

    const bizContent = {
      out_trade_no: outTradeNo,
      product_code: 'QUICK_MSECURITY_PAY',
      total_amount: totalAmount.toFixed(2),
      subject: subject || '充值'
    };

    const params = {
      app_id: this.appId,
      method: 'alipay.trade.app.pay',
      charset: 'utf-8',
      sign_type: 'RSA2',
      timestamp: new Date().toISOString().replace(/T/, ' ').substring(0, 19),
      version: '1.0',
      notify_url: this.notifyUrl,
      biz_content: JSON.stringify(bizContent)
    };

    if (returnUrl) {
      params.return_url = returnUrl;
    }

    params.sign = this.generateSign(params);

    // 构建请求URL
    const queryString = Object.keys(params)
      .sort()
      .map(key => `${key}=${encodeURIComponent(params[key])}`)
      .join('&');

    return {
      orderString: queryString,
      outTradeNo
    };
  }

  /**
   * 解析回调通知
   */
  parseNotify(data) {
    // 支付宝回调是POST表单数据
    return data;
  }
}

module.exports = {
  WeChatPay,
  Alipay,
  generateNonceStr,
  generateOrderNo
};
