require('dotenv').config();
const wechatService = require('./services/wechatService');

async function testOwnWechat() {
  console.log('🧪 测试您自己的公众号配置...');
  console.log('AppID:', process.env.WECHAT_APP_ID);
  
  try {
    const result = await wechatService.sendFeedbackNotification({
      roomNumber: '测试房间',
      content: '这是来自您自己公众号的测试消息',
      contact: '测试联系方式',
      storeName: '您的酒店名称'
    });
    
    console.log('📱 测试结果:', result.success ? '✅ 成功' : '❌ 失败');
    if (result.results) {
      result.results.forEach(r => {
        console.log(`推送到 ${r.openId.slice(0,8)}...: ${r.success ? '✅' : '❌'}`);
        if (!r.success) console.log('错误:', r.error);
      });
    }
    
    if (result.success) {
      console.log('🎉 恭喜！您的公众号配置成功！');
      console.log('📱 请检查您的微信是否收到测试消息');
    }
  } catch (error) {
    console.error('💥 测试失败:', error.message);
  }
}

testOwnWechat();