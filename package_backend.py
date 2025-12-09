#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
后端代码打包脚本
将后端代码打包到桌面文件夹
"""

import os
import shutil
import datetime
from pathlib import Path

# 颜色输出
class Colors:
    RED = '\033[0;31m'
    GREEN = '\033[0;32m'
    YELLOW = '\033[1;33m'
    NC = '\033[0m'  # No Color

def print_colored(text, color):
    print(f"{color}{text}{Colors.NC}")

# 获取脚本所在目录
SCRIPT_DIR = Path(__file__).parent.absolute()
os.chdir(SCRIPT_DIR)

print_colored("========================================", Colors.GREEN)
print_colored("   后端代码打包脚本", Colors.GREEN)
print_colored("========================================", Colors.GREEN)
print()

# 确定打包路径 - 放在项目目录下，方便在IDE侧边栏查看和下载
project_dir = Path(__file__).parent.absolute()
# 直接放在项目目录下
desktop_dir = project_dir

# 项目名称
project_name = "backend-api"
timestamp = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
target_dir = desktop_dir / f"{project_name}_{timestamp}"

print_colored(f"目标目录: {target_dir}", Colors.GREEN)
print()

# 创建目标目录
try:
    target_dir.mkdir(parents=True, exist_ok=True)
    print_colored("✓ 目标目录创建成功", Colors.GREEN)
    print()
except Exception as e:
    print_colored(f"错误: 无法创建目标目录: {e}", Colors.RED)
    exit(1)

# 需要复制的文件
files_to_copy = [
    "package.json",
    "package-lock.json",
    "server.js",
    "entrypoint.sh",
    "start.sh",
    "package.sh",
    "package_backend.py",
    "kill_port.sh",
    "fix_permissions.sh",
    "README.md",
    "api.md",
    "api-client-doc.md",
    "支付功能使用说明.md",
    "安全防护功能说明.md",
    "打包说明.md",
    "支付配置",
    ".gitignore",
]

# 需要复制的目录
dirs_to_copy = [
    "config",
    "controllers",
    "middleware",
    "models",
    "routes",
    "utils",
]

# 复制文件
print_colored("正在复制文件...", Colors.YELLOW)
for file_name in files_to_copy:
    src = SCRIPT_DIR / file_name
    if src.exists():
        try:
            if src.is_file():
                shutil.copy2(src, target_dir / file_name)
            else:
                shutil.copytree(src, target_dir / file_name, dirs_exist_ok=True)
            print_colored(f"  ✓ {file_name}", Colors.GREEN)
        except Exception as e:
            print_colored(f"  ⚠ {file_name} (跳过: {e})", Colors.YELLOW)
    else:
        print_colored(f"  ⚠ {file_name} (不存在)", Colors.YELLOW)

# 复制目录
print()
print_colored("正在复制目录...", Colors.YELLOW)
for dir_name in dirs_to_copy:
    src = SCRIPT_DIR / dir_name
    if src.exists() and src.is_dir():
        try:
            shutil.copytree(src, target_dir / dir_name, dirs_exist_ok=True)
            print_colored(f"  ✓ {dir_name}/", Colors.GREEN)
        except Exception as e:
            print_colored(f"  ⚠ {dir_name}/ (跳过: {e})", Colors.YELLOW)
    else:
        print_colored(f"  ⚠ {dir_name}/ (不存在)", Colors.YELLOW)

# 创建必要的目录
print()
print_colored("创建必要的目录...", Colors.YELLOW)
uploads_dir = target_dir / "uploads"
uploads_dir.mkdir(exist_ok=True)
print_colored("  ✓ uploads/", Colors.GREEN)

# 创建 .env.example 文件
env_example = target_dir / ".env.example"
if not env_example.exists():
    env_content = """# 服务器配置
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
"""
    with open(env_example, 'w', encoding='utf-8') as f:
        f.write(env_content)
    print_colored("  ✓ .env.example", Colors.GREEN)

# 创建安装说明文件
install_guide = target_dir / "安装说明.txt"
install_content = """========================================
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
"""
with open(install_guide, 'w', encoding='utf-8') as f:
    f.write(install_content)
print_colored("  ✓ 安装说明.txt", Colors.GREEN)

# 设置启动脚本可执行权限
start_script = target_dir / "start.sh"
entrypoint_script = target_dir / "entrypoint.sh"
if start_script.exists():
    os.chmod(start_script, 0o755)
if entrypoint_script.exists():
    os.chmod(entrypoint_script, 0o755)

print()
print_colored("========================================", Colors.GREEN)
print_colored("   打包完成！", Colors.GREEN)
print_colored("========================================", Colors.GREEN)
print()
print_colored(f"目标目录: {target_dir}", Colors.GREEN)
print()
print_colored("提示:", Colors.YELLOW)
print(f"  1. 进入目标目录: cd {target_dir}")
print("  2. 运行安装脚本: ./start.sh")
print("  3. 或手动安装: npm install && npm start")
print()
