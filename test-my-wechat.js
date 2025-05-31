require('dotenv').config();
const wechatService = require('./services/wechatService');

async function testMyWechat() {
  console.log('🎯 测试您的专属公众号配置...');
  console.log('='.repeat(50));
  console.log('📱 AppID:', process.env.WECHAT_APP_ID);
  console.log('🔑 Token:', process.env.WECHAT_TOKEN);
  console.log('📋 模板ID:', process.env.WECHAT_TEMPLATE_FEEDBACK);
  console.log('👤 OpenID:', process.env.WECHAT_ADMIN_OPENIDS?.slice(0,8) + '...');
  console.log('='.repeat(50));
  
  try {
    // 测试推送消息
    const result = await wechatService.sendFeedbackNotification({
      roomNumber: '888',
      content: '🎉 恭喜！您的专属微信公众号推送测试成功！',
      contact: '13888888888',
      storeName: '富米酒店',
      feedback: '这是来自您专属公众号的测试推送消息'
    });
    
    console.log('\n📊 测试结果：');
    console.log('✅ 推送状态:', result.success ? '成功 🎉' : '失败 ❌');
    
    if (result.results) {
      result.results.forEach(r => {
        console.log(`📱 发送到 ${r.openId.slice(0,8)}...: ${r.success ? '✅ 成功' : '❌ 失败'}`);
        if (r.success && r.messageId) {
          console.log(`📨 消息ID: ${r.messageId}`);
        }
        if (!r.success) {
          console.log(`❌ 错误: ${r.error}`);
        }
      });
    }
    
    if (result.success) {
      console.log('\n🎊 恭喜！您的专属公众号配置完全正常！');
      console.log('📱 请检查您的微信，应该已经收到来自您公众号的推送消息');
      console.log('\n✨ 现在客人提交反馈时，您将通过您的专属公众号收到通知！');
      console.log('🏆 品牌形象更专业，管理更方便！');
    } else {
      console.log('\n❌ 测试失败，请检查配置...');
    }
    
  } catch (error) {
    console.error('\n💥 测试过程出错:', error.message);
    console.log('\n🔧 可能的解决方案：');
    console.log('1. 检查网络连接');
    console.log('2. 确认公众号配置信息正确');
    console.log('3. 验证模板ID是否有效');
    console.log('4. 检查OpenID是否正确');
  }
}

console.log('🚀 启动您的专属公众号测试...\n');
testMyWechat(); 