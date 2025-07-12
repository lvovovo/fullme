// 启用真实微信推送环境
const fs = require('fs');
const path = require('path');

console.log('🔧 配置真实微信推送环境...');
console.log('=====================================');

// 设置环境变量
process.env.WECHAT_APPID = "wx87977770524c8d03";
process.env.WECHAT_SECRET = "8197cb9a017a5b0d0991c61b4ddca599";
process.env.WECHAT_TOKEN = "zhhyzs582";
process.env.WECHAT_TEMPLATE_FEEDBACK = "ifyRATy7cfxAPOv2_OpgjLNe_iVowhFVY7Zfz7CLsc0";
process.env.WECHAT_ADMIN_OPENIDS = "opN8Q5_BzQt-7Muy-jtsUjpd-JSc";
process.env.WECHAT_NOTIFICATION_ENABLED = "true";
process.env.WECHAT_BASE_URL = "https://fumi-service-2025.loca.lt";

console.log('✅ 微信公众号配置:');
console.log('   AppID:', process.env.WECHAT_APPID);
console.log('   Token:', process.env.WECHAT_TOKEN);
console.log('   模板ID:', process.env.WECHAT_TEMPLATE_FEEDBACK);
console.log('   管理员OpenID:', process.env.WECHAT_ADMIN_OPENIDS);
console.log('   推送状态:', process.env.WECHAT_NOTIFICATION_ENABLED);
console.log('   基础URL:', process.env.WECHAT_BASE_URL);

// 更新配置文件
const envPath = path.join(__dirname, '..', '.env');
let envContent = `# 微信公众号配置 - 实际测试环境
WECHAT_APPID=wx87977770524c8d03
WECHAT_SECRET=8197cb9a017a5b0d0991c61b4ddca599
WECHAT_TOKEN=zhhyzs582
WECHAT_TEMPLATE_FEEDBACK=ifyRATy7cfxAPOv2_OpgjLNe_iVowhFVY7Zfz7CLsc0
WECHAT_ADMIN_OPENIDS=opN8Q5_BzQt-7Muy-jtsUjpd-JSc
WECHAT_NOTIFICATION_ENABLED=true
WECHAT_BASE_URL=https://fumi-service-2025.loca.lt

# 其他配置
NODE_ENV=development
PORT=3000
`;

try {
  fs.writeFileSync(envPath, envContent);
  console.log('✅ 环境配置文件已创建');
} catch (error) {
  console.log('⚠️ 环境文件创建失败，但环境变量已设置');
}

console.log('');
console.log('🎯 接下来的操作步骤:');
console.log('1. 启动内网穿透: localtunnel --port 3000 --subdomain fumi-service-2025');
console.log('2. 重启服务器: npm run dev');
console.log('3. 提交测试反馈');
console.log('4. 检查微信推送消息');
console.log('');
console.log('💡 提示: 系统现在会向微信OpenID opN8Q5_BzQt-7Muy-jtsUjpd-JSc 发送推送消息');

// 测试微信服务
async function testWechatService() {
  try {
    const wechatService = require('../services/wechatService');
    
    console.log('🧪 测试微信服务连接...');
    const token = await wechatService.getAccessToken();
    console.log('✅ Access Token获取成功:', token.substring(0, 20) + '...');
    
    console.log('🎉 微信环境配置完成！准备接收真实推送消息');
  } catch (error) {
    console.log('⚠️ 微信服务测试失败:', error.message);
    console.log('💡 请先启动服务器，然后再测试微信功能');
  }
}

// 如果在服务器环境中，直接测试
if (require.main === module) {
  testWechatService();
} 