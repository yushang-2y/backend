#!/bin/bash

# 后端代码打包脚本
# 将后端代码打包到桌面文件夹

# 设置颜色输出
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 获取脚本所在目录
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
cd "$SCRIPT_DIR"

echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}   后端代码打包脚本${NC}"
echo -e "${GREEN}========================================${NC}"
echo ""

# 确定桌面路径
if [ -d "$HOME/Desktop" ]; then
    DESKTOP_DIR="$HOME/Desktop"
elif [ -d "$HOME/桌面" ]; then
    DESKTOP_DIR="$HOME/桌面"
else
    echo -e "${YELLOW}警告: 未找到桌面目录，使用当前用户目录${NC}"
    DESKTOP_DIR="$HOME"
fi

# 项目名称
PROJECT_NAME="backend-api"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
TARGET_DIR="$DESKTOP_DIR/${PROJECT_NAME}_${TIMESTAMP}"

echo -e "${GREEN}目标目录: ${TARGET_DIR}${NC}"
echo ""

# 创建目标目录
mkdir -p "$TARGET_DIR"
if [ $? -ne 0 ]; then
    echo -e "${RED}错误: 无法创建目标目录${NC}"
    exit 1
fi

echo -e "${GREEN}✓ 目标目录创建成功${NC}"
echo ""

# 需要复制的文件和目录
FILES_TO_COPY=(
    "package.json"
    "package-lock.json"
    "server.js"
    "entrypoint.sh"
    "start.sh"
    "README.md"
    "api.md"
    "api-client-doc.md"
    "支付功能使用说明.md"
    "支付配置"
    ".gitignore"
)

DIRS_TO_COPY=(
    "config"
    "controllers"
    "middleware"
    "models"
    "routes"
    "utils"
)

# 复制文件
echo -e "${YELLOW}正在复制文件...${NC}"
for file in "${FILES_TO_COPY[@]}"; do
    if [ -f "$file" ] || [ -e "$file" ]; then
        cp -r "$file" "$TARGET_DIR/" 2>/dev/null
        if [ $? -eq 0 ]; then
            echo -e "${GREEN}  ✓ $file${NC}"
        else
            echo -e "${YELLOW}  ⚠ $file (跳过)${NC}"
        fi
    fi
done

# 复制目录
echo ""
echo -e "${YELLOW}正在复制目录...${NC}"
for dir in "${DIRS_TO_COPY[@]}"; do
    if [ -d "$dir" ]; then
        cp -r "$dir" "$TARGET_DIR/" 2>/dev/null
        if [ $? -eq 0 ]; then
            echo -e "${GREEN}  ✓ $dir/${NC}"
        else
            echo -e "${YELLOW}  ⚠ $dir/ (跳过)${NC}"
        fi
    fi
done

# 创建必要的目录
echo ""
echo -e "${YELLOW}创建必要的目录...${NC}"
mkdir -p "$TARGET_DIR/uploads"
echo -e "${GREEN}  ✓ uploads/${NC}"

# 创建 .env.example 文件（如果不存在）
if [ ! -f "$TARGET_DIR/.env.example" ]; then
    cat > "$TARGET_DIR/.env.example" << 'EOF'
# 服务器配置
NODE_ENV=development
PORT=8080
BASE_URL=http://localhost:8080

# 数据库配置
MONGODB_URI=mongodb://root:zgw6flck@test-db-mongodb.ns-hh27sy8x.svc:27017

# JWT配置
JWT_SECRET=your-secret-key-change-in-production
JWT_EXPIRE=7d

# 文件上传配置
UPLOAD_PATH=./uploads

# 微信支付配置
WECHAT_APPID=your_wechat_appid
WECHAT_MCHID=your_merchant_id
WECHAT_API_KEY=your_api_key
WECHAT_PRIVATE_KEY=your_rsa_private_key
WECHAT_NOTIFY_URL=https://your-domain.com/api/payment/wechat/notify

# 支付宝支付配置
ALIPAY_APPID=your_alipay_appid
ALIPAY_PRIVATE_KEY=your_alipay_private_key
ALIPAY_PUBLIC_KEY=your_alipay_public_key
ALIPAY_NOTIFY_URL=https://your-domain.com/api/payment/alipay/notify
EOF
    echo -e "${GREEN}  ✓ .env.example${NC}"
fi

# 创建安装说明文件
cat > "$TARGET_DIR/安装说明.txt" << 'EOF'
========================================
    后端API服务安装说明
========================================

1. 环境要求
   - Node.js (推荐 v14 或更高版本)
   - npm (Node.js 自带)
   - MongoDB 数据库

2. 安装步骤

   a) 安装依赖
      npm install

   b) 配置环境变量
      复制 .env.example 为 .env
      编辑 .env 文件，配置数据库连接和其他参数

   c) 启动服务
      开发环境: ./start.sh development
      或: npm run dev
      
      生产环境: ./start.sh production
      或: npm start

3. 快速启动
   运行 ./start.sh 脚本即可自动安装依赖并启动服务

4. 默认管理员账号
   系统会自动创建10个一级管理员账号：
   - 用户名: admin1 ~ admin10
   - 密码: 12345

5. API文档
   查看 api.md 和 api-client-doc.md 了解详细的API接口说明

6. 支付功能
   查看 支付功能使用说明.md 了解支付功能配置和使用方法

========================================
EOF

echo -e "${GREEN}  ✓ 安装说明.txt${NC}"

# 设置启动脚本可执行权限
chmod +x "$TARGET_DIR/start.sh" 2>/dev/null
chmod +x "$TARGET_DIR/entrypoint.sh" 2>/dev/null

echo ""
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}   打包完成！${NC}"
echo -e "${GREEN}========================================${NC}"
echo ""
echo -e "${GREEN}目标目录: ${TARGET_DIR}${NC}"
echo ""
echo -e "${YELLOW}提示:${NC}"
echo -e "  1. 进入目标目录: cd ${TARGET_DIR}"
echo -e "  2. 运行安装脚本: ./start.sh"
echo -e "  3. 或手动安装: npm install && npm start"
echo ""
