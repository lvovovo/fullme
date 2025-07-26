const fs = require('fs');
const path = require('path');

// 检查当前配置
require('dotenv').config();

console.log('🔍 微信配置检查:');
console.log('APP_ID:', process.env.WECHAT_APP_ID);
console.log('APP_SECRET:', process.env.WECHAT_APP_SECRET ? '已设置' : '未设置');
console.log('TEMPLATE_ID:', process.env.WECHAT_TEMPLATE_NEW_FEEDBACK);
console.log('ADMIN_OPENIDS:', process.env.WECHAT_ADMIN_OPENIDS);
console.log('NOTIFICATION_ENABLED:', process.env.WECHAT_NOTIFICATION_ENABLED);
console.log('BASE_URL:', process.env.BASE_URL);

// 验证配置完整性
const issues = [];
if (!process.env.WECHAT_APP_ID) issues.push('❌ WECHAT_APP_ID 未设置');
if (!process.env.WECHAT_APP_SECRET) issues.push('❌ WECHAT_APP_SECRET 未设置');
if (!process.env.WECHAT_TEMPLATE_NEW_FEEDBACK) issues.push('❌ 模板ID 未设置');
if (!process.env.WECHAT_ADMIN_OPENIDS) issues.push('❌ 管理员OpenID 未设置');

if (issues.length === 0) {
  console.log('\n✅ 配置检查通过');
} else {
  console.log('\n❌ 配置问题:');
  issues.forEach(issue => console.log(issue));
}