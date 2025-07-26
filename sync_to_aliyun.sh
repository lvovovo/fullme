#\!/bin/bash

echo "🚀 同步微信权限修复到阿里云服务器"

# 服务器信息
SERVER_IP="8.138.197.23"
SERVER_USER="root"  # 或其他用户名
SERVER_PATH="/var/www/feedback_new"

echo "📦 上传权限修复包..."
scp wechat_permissions_fix.tar.gz ${SERVER_USER}@${SERVER_IP}:${SERVER_PATH}/

echo "🔧 在服务器上解压并应用修复..."
ssh ${SERVER_USER}@${SERVER_IP} << 'REMOTE_EOF'
cd /var/www/feedback_new
echo "备份当前数据库..."
cp data/fumi.db data/fumi.db.backup.$(date +%Y%m%d_%H%M%S)

echo "解压权限修复包..."
tar -xzf wechat_permissions_fix.tar.gz

echo "重启应用服务..."
pm2 restart feedback-app || systemctl restart feedback-service || echo "请手动重启应用"

echo "✅ 微信权限修复同步完成！"
REMOTE_EOF

echo "🎉 同步完成！现在可以在阿里云服务器测试微信推送功能"
