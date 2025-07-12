#!/bin/bash

echo "🚀 开始部署微信用户管理功能..."

# 进入项目目录
cd /opt/feedback_new

# 备份数据库
echo "📦 备份数据库..."
cp database.db database_backup_$(date +%Y%m%d_%H%M%S).db

# 执行数据库初始化
echo "🗄️ 初始化数据库..."
sqlite3 database.db < temp_db_init.sql

# 检查数据库表是否创建成功
echo "🔍 检查数据库表..."
sqlite3 database.db "SELECT name FROM sqlite_master WHERE type='table' AND name LIKE 'wechat_%';"

# 重启应用
echo "🔄 重启应用..."
pm2 restart app

# 检查应用状态
echo "📊 检查应用状态..."
pm2 status

echo "✅ 微信用户管理功能部署完成！"
echo ""
echo "📋 访问地址："
echo "  管理页面: http://8.138.197.23:3000/wechat-users"
echo "  API接口: http://8.138.197.23:3000/api/wechat-users"
echo ""
echo "🔧 测试命令："
echo "  curl http://localhost:3000/api/wechat-users/statistics"
echo ""
