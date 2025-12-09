#!/bin/bash
# 修复脚本权限
chmod +x package.sh
chmod +x start.sh
chmod +x entrypoint.sh
chmod +x package_backend.py
echo "权限已修复！现在可以运行 ./package.sh 了"
