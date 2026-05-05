#!/bin/bash

# 乐享论坛部署脚本
# 使用方法: ./deploy.sh [环境]
# 环境: production (默认) 或 development

set -e

# 配置
ENV=${1:-production}
PROJECT_DIR="/var/www/lexiang"
BACKEND_DIR="$PROJECT_DIR/backend"
FRONTEND_DIR="$PROJECT_DIR/frontend"

echo "========================================"
echo "🚀 开始部署乐享论坛 (环境: $ENV)"
echo "========================================"

# 进入项目目录
cd $PROJECT_DIR

# 拉取最新代码
echo "📥 拉取最新代码..."
git pull origin main

# 后端部署
echo ""
echo "📦 后端部署..."
cd $BACKEND_DIR

# 安装依赖
npm install --production

# 检查 .env 文件
if [ ! -f ".env" ]; then
    echo "⚠️  警告: .env 文件不存在，请从 .env.example 复制并配置"
    cp .env.example .env
fi

# 使用 PM2 重启后端
if command -v pm2 &> /dev/null; then
    pm2 restart lexiang-backend || pm2 start src/index.js --name lexiang-backend
else
    echo "❌ PM2 未安装，请先安装: npm install -g pm2"
    exit 1
fi

# 前端部署
echo ""
echo "📦 前端部署..."
cd $FRONTEND_DIR

# 安装依赖
npm install

# 构建前端
npm run build

echo ""
echo "========================================"
echo "✅ 部署完成!"
echo "========================================"
echo ""
echo "后端状态:"
pm2 status lexiang-backend
echo ""
echo "访问地址:"
echo "  前端: http://YOUR_SERVER_IP"
echo "  后端: http://YOUR_SERVER_IP:3001/api/health"
echo ""
echo "📝 注意事项:"
echo "  1. 请确保 backend/.env 已正确配置"
echo "  2. 请确保 frontend/.env.production 已配置正确的 API 地址"
echo "  3. 请配置 Nginx 反向代理前端静态文件"