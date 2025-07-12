#!/bin/bash
# 部署Session修复到阿里云

echo "🔧 部署Session修复..."

# 停止应用
pm2 stop all

# 安装新依赖
npm install session-file-store

# 创建sessions目录
mkdir -p sessions
chmod 755 sessions

# 重启应用
pm2 start ecosystem.config.js --env production

echo "✅ Session修复部署完成"
