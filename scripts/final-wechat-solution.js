console.log('🎯 微信功能最终测试方案');
console.log('=====================================');
console.log('');

console.log('📋 方案1: 使用 ngrok（推荐）');
console.log('1. 下载 ngrok: https://ngrok.com/download');
console.log('2. 解压到任意目录');
console.log('3. 运行: ngrok http 3000');
console.log('4. 复制显示的 https 地址');
console.log('');

console.log('📋 方案2: 使用其他隧道工具');
console.log('1. 安装 serveo: ssh -R 80:localhost:3000 serveo.net');
console.log('2. 或使用 cloudflare tunnel');
console.log('');

console.log('📋 方案3: 手动验证本地微信功能');
console.log('');

// 设置本地测试环境
process.env.WECHAT_APPID = "wx87977770524c8d03";
process.env.WECHAT_SECRET = "8197cb9a017a5b0d0991c61b4ddca599";
process.env.WECHAT_TOKEN = "zhhyzs582";
process.env.WECHAT_TEMPLATE_FEEDBACK = "ifyRATy7cfxAPOv2_OpgjLNe_iVowhFVY7Zfz7CLsc0";
process.env.WECHAT_ADMIN_OPENIDS = "opN8Q5_BzQt-7Muy-jtsUjpd-JSc";
process.env.WECHAT_NOTIFICATION_ENABLED = "true";
process.env.WECHAT_BASE_URL = "http://localhost:3000"; // 临时使用本地地址

// 测试微信服务
async function testWechatService() {
  try {
    const wechatService = require('../services/wechatService');
    
    console.log('🧪 测试微信服务...');
    console.log('   📱 AppID:', process.env.WECHAT_APPID);
    console.log('   🔑 模板ID:', process.env.WECHAT_TEMPLATE_FEEDBACK);
    console.log('   👤 OpenID:', process.env.WECHAT_ADMIN_OPENIDS);
    
    console.log('');
    console.log('🔑 获取 Access Token...');
    const token = await wechatService.getAccessToken();
    console.log('   ✅ Access Token 获取成功');
    console.log('   📝 Token (前20位):', token.substring(0, 20) + '...');
    
    console.log('');
    console.log('📨 测试发送模板消息...');
    const testResult = await wechatService.sendNewFeedbackNotification({
      id: 'TEST001',
      storeId: 1,
      storeName: '富米酒店总店',
      roomNumber: 'TEST_ROOM',
      contact: '13800138888',
      content: '🧪 这是一条测试微信推送消息，验证功能是否正常工作！'
    });
    
    console.log('   推送结果:', testResult.success ? '✅ 成功' : '❌ 失败');
    if (testResult.results) {
      testResult.results.forEach(result => {
        console.log(`   📱 发送到 ${result.openId}: ${result.success ? '✅' : '❌'}`);
        if (result.messageId) {
          console.log(`      消息ID: ${result.messageId}`);
        }
        if (result.error) {
          console.log(`      错误: ${result.error}`);
        }
      });
    }
    
    console.log('');
    console.log('🎉 微信功能测试完成！');
    console.log('=====================================');
    
    if (testResult.success) {
      console.log('✅ 微信推送功能正常工作！');
      console.log('📱 请检查微信是否收到测试消息');
      console.log('');
      console.log('🔗 如需完整测试，请：');
      console.log('   1. 设置公网隧道');
      console.log('   2. 更新 WECHAT_BASE_URL');
      console.log('   3. 运行完整流程测试');
    } else {
      console.log('❌ 微信推送功能异常');
      console.log('💡 请检查微信公众号配置');
    }
    
  } catch (error) {
    console.error('❌ 微信服务测试失败:', error.message);
    console.log('');
    console.log('🔧 可能的原因:');
    console.log('   1. 微信公众号配置错误');
    console.log('   2. Access Token 获取失败');
    console.log('   3. 模板消息配置问题');
  }
}

console.log('🚀 开始测试微信功能...');
testWechatService(); 