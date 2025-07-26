
# 微信权限修复部署脚本
cd /var/www/feedback_new

echo "备份当前数据库..."
cp data/fumi.db data/fumi.db.backup.$(date +%Y%m%d_%H%M%S)

echo "更新权限数据库..."
# 添加罗威全门店权限
sqlite3 data/fumi.db << 'EOF'
DELETE FROM wechat_permissions WHERE openid LIKE '%opN8Q5_BzQt-7Muy-jtsUjpd-JSc%';
INSERT INTO wechat_permissions (openid, store_id, real_name, phone, reason, status, applied_at) VALUES 
('opN8Q5_BzQt-7Muy-jtsUjpd-JSc_store1', 1, '罗威-珠海鹏瑞店', '13800138000', '超级管理员权限', 'approved', datetime('now')),
('opN8Q5_BzQt-7Muy-jtsUjpd-JSc_store3', 3, '罗威-珠海商都店', '13800138000', '超级管理员权限', 'approved', datetime('now')),
('opN8Q5_BzQt-7Muy-jtsUjpd-JSc_store4', 4, '罗威-珠海海印店', '13800138000', '超级管理员权限', 'approved', datetime('now')),
('opN8Q5_BzQt-7Muy-jtsUjpd-JSc_store13', 13, '罗威-肇庆星湖店', '13800138000', '超级管理员权限', 'approved', datetime('now')),
('opN8Q5_BzQt-7Muy-jtsUjpd-JSc_store19', 19, '罗威-富米酒店总店', '13800138000', '超级管理员权限', 'approved', datetime('now')),
('opN8Q5_BzQt-7Muy-jtsUjpd-JSc_store20', 20, '罗威-富米酒店分店', '13800138000', '超级管理员权限', 'approved', datetime('now'));

UPDATE wechat_permissions SET store_id = 3 WHERE openid = 'opN8Q5wPFuAQeuqaPfykeMxhiGCo';
EOF

echo "检查权限配置..."
sqlite3 data/fumi.db "SELECT COUNT(*) as count FROM wechat_permissions WHERE status = 'approved';"

echo "重启应用..."
pm2 restart all || npm start &

echo "等待服务启动..."
sleep 5

echo "测试微信推送功能..."
node -e "
require('dotenv').config();
const wechatService = require('./services/wechatService');
wechatService.sendNewFeedbackNotification({
  id: 999,
  storeId: 3,
  storeName: '珠海商都店',
  roomNumber: '888',
  content: '自动部署测试 - 客房空调需要维修',
  contact: '13800138888',
  status: 'received'
}).then(r => {
  console.log('🎯 推送测试结果:', JSON.stringify(r, null, 2));
  if (r.success && r.results.some(res => res.success)) {
    console.log('✅ 微信推送部署成功！');
  } else {
    console.log('❌ 推送测试失败，请检查配置');
  }
}).catch(e => console.error('❌ 测试错误:', e));
"

echo "✅ 微信权限修复部署完成！"
