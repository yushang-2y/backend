#!/bin/bash

# 后端服务一键启动脚本
# 使用方法: ./start.sh [development|production]

# 设置颜色输出
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 获取脚本所在目录
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
cd "$SCRIPT_DIR"

echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}   后端API服务启动脚本${NC}"
echo -e "${GREEN}========================================${NC}"
echo ""

# 检查 Node.js 是否安装
if ! command -v node &> /dev/null; then
    echo -e "${RED}错误: 未检测到 Node.js，请先安装 Node.js${NC}"
    exit 1
fi

echo -e "${GREEN}✓ Node.js 版本: $(node -v)${NC}"

# 检查 npm 是否安装
if ! command -v npm &> /dev/null; then
    echo -e "${RED}错误: 未检测到 npm，请先安装 npm${NC}"
    exit 1
fi

echo -e "${GREEN}✓ npm 版本: $(npm -v)${NC}"
echo ""

# 检查 .env 文件
if [ ! -f ".env" ]; then
    echo -e "${YELLOW}警告: 未找到 .env 文件${NC}"
    echo -e "${YELLOW}提示: 请创建 .env 文件并配置必要的环境变量${NC}"
    echo ""
fi

# 检查 node_modules 是否存在
if [ ! -d "node_modules" ]; then
    echo -e "${YELLOW}检测到未安装依赖，正在安装...${NC}"
    npm install
    if [ $? -ne 0 ]; then
        echo -e "${RED}错误: 依赖安装失败${NC}"
        exit 1
    fi
    echo -e "${GREEN}✓ 依赖安装完成${NC}"
    echo ""
fi

# 检查 uploads 目录
if [ ! -d "uploads" ]; then
    echo -e "${YELLOW}创建 uploads 目录...${NC}"
    mkdir -p uploads
    echo -e "${GREEN}✓ uploads 目录创建完成${NC}"
    echo ""
fi

# 检查端口是否被占用
PORT=${PORT:-8080}
if command -v lsof &> /dev/null; then
    if lsof -Pi :$PORT -sTCP:LISTEN -t >/dev/null 2>&1 ; then
        echo -e "${YELLOW}警告: 端口 $PORT 已被占用${NC}"
        echo -e "${YELLOW}正在尝试停止占用端口的进程...${NC}"
        PID=$(lsof -ti:$PORT)
        if [ ! -z "$PID" ]; then
            kill -9 $PID 2>/dev/null
            sleep 1
            echo -e "${GREEN}✓ 已停止占用端口的进程${NC}"
        fi
    fi
fi

# 获取运行环境参数
ENV=${1:-development}

if [ "$ENV" = "production" ] || [ "$ENV" = "prod" ]; then
    echo -e "${GREEN}启动模式: 生产环境${NC}"
    NODE_ENV=production
else
    echo -e "${GREEN}启动模式: 开发环境${NC}"
    NODE_ENV=development
fi

echo ""
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}   正在启动服务...${NC}"
echo -e "${GREEN}========================================${NC}"
echo ""

# 启动服务
if [ "$NODE_ENV" = "production" ]; then
    NODE_ENV=production node server.js
else
    # 检查是否有 nodemon
    if command -v nodemon &> /dev/null || [ -f "node_modules/.bin/nodemon" ]; then
        echo -e "${GREEN}使用 nodemon 启动（支持热重载）${NC}"
        NODE_ENV=development npm run dev
    else
        echo -e "${YELLOW}未找到 nodemon，使用 node 启动${NC}"
        NODE_ENV=development node server.js
    fi
fi
