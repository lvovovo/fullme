console.log('🎯 微信功能测试（修正版）');
console.log('=====================================');

// 设置正确的环境变量名称
process.env.WECHAT_APP_ID = "wx87977770524c8d03";
process.env.WECHAT_APP_SECRET = "8197cb9a017a5b0d0991c61b4ddca599";
process.env.WECHAT_TOKEN = "zhhyzs582";
process.env.WECHAT_TEMPLATE_FEEDBACK = "ifyRATy7cfxAPOv2_OpgjLNe_iVowhFVY7Zfz7CLsc0";
process.env.WECHAT_ADMIN_OPENIDS = "opN8Q5_BzQt-7Muy-jtsUjpd-JSc";
process.env.WECHAT_NOTIFICATION_ENABLED = "true";
process.env.WECHAT_BASE_URL = "http://localhost:3000";

console.log('✅ 环境变量配置完成:');
console.log('   📱 AppID:', process.env.WECHAT_APP_ID);
console.log('   🔑 Token:', process.env.WECHAT_TOKEN);
console.log('   📋 模板ID:', process.env.WECHAT_TEMPLATE_FEEDBACK);
console.log('   👤 OpenID:', process.env.WECHAT_ADMIN_OPENIDS);
console.log('   🔔 推送启用:', process.env.WECHAT_NOTIFICATION_ENABLED);
console.log('');

// 测试微信服务
async function testWechatService() {
  try {
    const wechatService = require('../services/wechatService');
    
    console.log('🔑 测试 Access Token 获取...');
    const token = await wechatService.getAccessToken();
    console.log('   ✅ Access Token 获取成功！');
    console.log('   📝 Token (前20位):', token.substring(0, 20) + '...');
    
    console.log('');
    console.log('📨 测试发送微信模板消息...');
    
    // 测试反馈通知
    const testResult = await wechatService.sendNewFeedbackNotification({
      id: 'TEST_' + Date.now(),
      storeId: 1,
      storeName: '富米酒店总店',
      roomNumber: 'TEST_ROOM',
      contact: '13800138888',
      content: '🧪 这是一条测试微信推送消息！如果您收到这条消息，说明微信推送功能正常工作。时间：' + new Date().toLocaleString('zh-CN')
    });
    
    console.log('   推送结果:', testResult.success ? '✅ 成功' : '❌ 失败');
    
    if (testResult.success && testResult.results) {
      console.log('   📱 详细结果:');
      testResult.results.forEach(result => {
        const openIdShort = result.openId ? result.openId.substring(0, 8) + '...' : '未知';
        console.log(`      发送到 ${openIdShort}: ${result.success ? '✅ 成功' : '❌ 失败'}`);
        if (result.messageId) {
          console.log(`      消息ID: ${result.messageId}`);
        }
        if (result.error) {
          console.log(`      错误信息: ${result.error}`);
        }
      });
      console.log(`   📊 成功发送: ${testResult.receiverCount} 人`);
    } else if (!testResult.success) {
      console.log('   ❌ 发送失败原因:', testResult.message || testResult.error);
    }
    
    console.log('');
    console.log('🎉 微信功能测试完成！');
    console.log('=====================================');
    
    if (testResult.success) {
      console.log('🎊 恭喜！微信推送功能完全正常！');
      console.log('📱 请立即检查您的微信，应该已收到测试消息');
      console.log('');
      console.log('✨ 现在您可以测试完整流程：');
      console.log('   1. 提交反馈: http://localhost:3000/feedback/ROOM001');
      console.log('   2. 系统会自动向您的微信发送通知');
      console.log('   3. 在微信中点击消息处理反馈');
      console.log('');
      console.log('🔧 如需公网测试，请使用 ngrok 等工具创建隧道');
    } else {
      console.log('⚠️ 微信推送功能异常，请检查配置');
    }
    
    // 额外测试：模拟完整反馈流程
    console.log('');
    console.log('🧪 额外测试：模拟提交反馈...');
    
    try {
      const axios = require('axios');
      const feedbackResponse = await axios.post('http://localhost:3000/feedback/ROOM001', {
        content: '测试反馈：房间空调不制冷，需要维修',
        contact: '13800138888',
        customer_name: '测试用户'
      });
      
      if (feedbackResponse.status === 200) {
        console.log('   ✅ 反馈提交成功！');
        console.log('   📨 系统响应:', feedbackResponse.data.message);
        console.log('   💡 如果配置正确，您应该又收到一条真实的反馈通知');
      }
    } catch (feedbackError) {
      console.log('   ⚠️ 反馈提交测试失败:', feedbackError.message);
    }
    
  } catch (error) {
    console.error('❌ 微信服务测试失败:', error.message);
    console.log('');
    console.log('🔧 可能的原因:');
    console.log('   1. 网络连接问题');
    console.log('   2. 微信公众号 AppID 或 Secret 错误');
    console.log('   3. 模板消息ID配置错误');
    console.log('   4. OpenID 无效');
  }
}

console.log('🚀 开始测试微信功能...');
testWechatService(); 