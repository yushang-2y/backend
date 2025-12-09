# 后端API服务

基于 Node.js + Express + MongoDB 的后端API服务。

## 功能特性

- 用户认证（登录、注册、JWT Token）
- 用户管理（用户信息、实名认证）
- 管理员功能（接单员管理、二级管理员管理）
- 商品管理（CRUD、购买、二维码生成）
- 财务管理（充值、报账、统计、排名）
- 游戏业务（游戏、教练、订单、推荐）

## 技术栈

- Node.js
- Express.js
- MongoDB
- JWT
- bcryptjs
- multer（文件上传）
- qrcode（二维码生成）

## 安装依赖

```bash
npm install
```

## 环境配置

创建 `.env` 文件（已提供示例）：

```
NODE_ENV=development
PORT=8080
MONGODB_URI=mongodb://root:zgw6flck@test-db-mongodb.ns-hh27sy8x.svc:27017
JWT_SECRET=your-secret-key-change-in-production
JWT_EXPIRE=7d
UPLOAD_PATH=./uploads
```

## 运行项目

### 方式一：使用一键启动脚本（推荐）
```bash
# 开发环境
./start.sh development
# 或
./start.sh

# 生产环境
./start.sh production
```

启动脚本会自动：
- 检查 Node.js 和 npm 环境
- 检查并安装依赖（如果未安装）
- 创建必要的目录（如 uploads）
- 启动服务

### 方式二：使用 npm 命令
```bash
# 开发环境
npm run dev
# 或
./entrypoint.sh development

# 生产环境
npm start
# 或
./entrypoint.sh production
```

### 方式三：打包到桌面
```bash
# 运行打包脚本，将后端代码打包到桌面
./package.sh
```

打包脚本会：
- 复制所有后端代码到桌面文件夹
- 创建必要的目录和配置文件
- 生成安装说明文件

## API文档

详细的API接口文档请参考 `api.md` 文件。

## 默认管理员账号

系统会自动创建10个一级管理员账号：
- 用户名: admin1 ~ admin10
- 密码: 12345

## 项目结构

```
project/
├── config/          # 配置文件
├── controllers/     # 控制器
├── middleware/      # 中间件
├── models/          # 数据模型
├── routes/          # 路由
├── utils/           # 工具函数
├── uploads/         # 上传文件目录
├── server.js        # 入口文件
├── package.json     # 依赖配置
├── start.sh         # 一键启动脚本
└── package.sh       # 代码打包脚本
```

## 注意事项

1. 首次运行会自动创建默认管理员账号
2. 上传的文件保存在 `uploads/` 目录
3. 确保 MongoDB 连接正常
4. 生产环境请修改 JWT_SECRET
