const express = require('express');
const cors = require('cors');
const path = require('path');
const connectDB = require('./config/database');
const initAdmins = require('./utils/initAdmin');
require('dotenv').config();

// 连接数据库
connectDB().then(() => {
  // 初始化管理员账号
  initAdmins();
});

const app = express();

// 信任代理（用于正确获取客户端IP）
app.set('trust proxy', true);

// ==================== 安全防护中间件 ====================
const { checkBlacklist, checkWhitelist } = require('./middleware/ipManager');
const { securityMiddleware } = require('./middleware/security');
const { strictLimiter, apiLimiter } = require('./middleware/rateLimiter');

// IP管理（必须在最前面）
app.use(checkBlacklist);
app.use(checkWhitelist);

// 安全防护中间件
securityMiddleware.forEach(middleware => app.use(middleware));

// 速率限制
app.use(strictLimiter); // 全局严格限制
app.use('/api', apiLimiter); // API接口限制

// CORS配置
app.use(cors());

// 请求体解析（在安全中间件之后）
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// 微信支付回调需要解析XML（使用text中间件）
app.use('/api/payment/wechat/notify', express.text({ type: '*/*' }));

// 静态文件服务（上传的文件）
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// 路由
app.use('/api/auth', require('./routes/auth'));
app.use('/api/user', require('./routes/user'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/products', require('./routes/product'));
app.use('/api/finance', require('./routes/finance'));
app.use('/api/game', require('./routes/game'));
app.use('/api/payment', require('./routes/payment'));
app.use('/api/security', require('./routes/security')); // 安全管理接口

// 健康检查
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: '服务运行正常' });
});

// 404处理
app.use((req, res) => {
  res.status(404).json({
    code: 404,
    success: false,
    message: '接口不存在'
  });
});

// 错误处理
app.use((err, req, res, next) => {
  console.error('服务器错误:', err);
  res.status(500).json({
    code: 500,
    success: false,
    message: err.message || '服务器错误'
  });
});

const PORT = process.env.PORT || 8080;

app.listen(PORT, '0.0.0.0', () => {
  console.log(`服务器运行在 http://0.0.0.0:${PORT}`);
});

