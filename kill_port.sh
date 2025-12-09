#!/bin/bash

# 停止占用 8080 端口的进程

PORT=8080

echo "正在查找占用端口 $PORT 的进程..."

# 尝试使用 lsof
if command -v lsof &> /dev/null; then
    PID=$(lsof -ti:$PORT)
    if [ ! -z "$PID" ]; then
        echo "找到进程 PID: $PID"
        kill -9 $PID
        echo "已停止进程 $PID"
        exit 0
    fi
fi

# 尝试使用 fuser
if command -v fuser &> /dev/null; then
    PID=$(fuser $PORT/tcp 2>/dev/null | awk '{print $1}')
    if [ ! -z "$PID" ]; then
        echo "找到进程 PID: $PID"
        kill -9 $PID
        echo "已停止进程 $PID"
        exit 0
    fi
fi

# 尝试使用 netstat
if command -v netstat &> /dev/null; then
    PID=$(netstat -tlnp 2>/dev/null | grep ":$PORT " | awk '{print $7}' | cut -d'/' -f1 | head -1)
    if [ ! -z "$PID" ]; then
        echo "找到进程 PID: $PID"
        kill -9 $PID
        echo "已停止进程 $PID"
        exit 0
    fi
fi

# 尝试使用 ss
if command -v ss &> /dev/null; then
    PID=$(ss -tlnp 2>/dev/null | grep ":$PORT " | grep -oP 'pid=\K[0-9]+' | head -1)
    if [ ! -z "$PID" ]; then
        echo "找到进程 PID: $PID"
        kill -9 $PID
        echo "已停止进程 $PID"
        exit 0
    fi
fi

# 如果都找不到，尝试查找所有 node 进程
echo "未找到占用端口的进程，尝试查找所有 node 进程..."
NODE_PIDS=$(ps aux | grep node | grep -v grep | awk '{print $2}')
if [ ! -z "$NODE_PIDS" ]; then
    echo "找到以下 node 进程:"
    ps aux | grep node | grep -v grep
    echo ""
    read -p "是否要停止所有 node 进程? (y/n) " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        kill -9 $NODE_PIDS
        echo "已停止所有 node 进程"
    fi
else
    echo "未找到 node 进程"
fi
