// 测试加载环境变量
require('dotenv').config();

console.log('🔍 环境变量检查:');
console.log('BASE_URL:', process.env.BASE_URL);
console.log('WECHAT_APP_ID:', process.env.WECHAT_APP_ID);
console.log('WECHAT_APP_SECRET:', process.env.WECHAT_APP_SECRET ? '已设置' : '未设置');
console.log('WECHAT_NOTIFICATION_ENABLED:', process.env.WECHAT_NOTIFICATION_ENABLED);
console.log('WECHAT_TEMPLATE_NEW_FEEDBACK:', process.env.WECHAT_TEMPLATE_NEW_FEEDBACK);

console.log('\n🔧 微信配置:');
const wechatConfig = require('./config/wechat');
console.log('- 通知开关:', wechatConfig.notification.enabled);
console.log('- 管理员数量:', wechatConfig.notification.adminOpenIds.length);
console.log('- 模板ID:', wechatConfig.templates.newFeedback);