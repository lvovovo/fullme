#!/bin/bash
echo "🚀 微信权限修复 - 简化部署"
cd /var/www/feedback_new

echo "1. 备份数据库..."
cp data/fumi.db data/fumi.db.backup.$(date +%Y%m%d_%H%M%S)

echo "2. 应用权限修复..."
sqlite3 data/fumi.db < fix_permissions.sql

echo "3. 验证权限配置..."
echo "已配置权限数量:"
sqlite3 data/fumi.db "SELECT COUNT(*) FROM wechat_permissions WHERE status = 'approved';"

echo "4. 重启应用..."
pm2 restart all

echo "5. 测试微信推送..."
sleep 3
node -e "
require('dotenv').config();
const wechatService = require('./services/wechatService');
console.log('测试微信推送...');
wechatService.sendNewFeedbackNotification({
  id: 999,
  storeId: 3,
  storeName: '珠海商都店',
  roomNumber: '888',
  content: '部署完成测试 - 请检查管理员微信',
  contact: '13800138888',
  status: 'received'
}).then(r => {
  console.log('🎯 推送结果:', r.success ? '成功' : '失败');
  console.log('📱 接收者数量:', r.receiverCount);
  if (r.success && r.results.some(res => res.success)) {
    console.log('✅ 微信推送部署成功！管理员应该收到测试消息');
  } else {
    console.log('❌ 推送失败，错误信息:');
    r.results.forEach(res => {
      if (!res.success) console.log('  -', res.error);
    });
  }
}).catch(e => console.error('测试错误:', e.message));
"

echo "✅ 微信权限修复部署完成！"
