require('dotenv').config();
const wechatService = require('./services/wechatService');

async function quickTest() {
  console.log('🔗 测试微信推送...');
  
  try {
    const result = await wechatService.sendFeedbackNotification({
      roomNumber: '101',
      content: '测试反馈内容',
      contact: '13800138000',
      storeName: '富米酒店总店'
    });
    
    console.log('✅ 测试结果:', JSON.stringify(result, null, 2));
    
    if (result.success) {
      console.log('🎉 微信推送成功！请检查您的微信！');
    } else {
      console.log('❌ 推送失败:', result.error);
    }
  } catch (error) {
    console.error('💥 测试错误:', error.message);
  }
  
  process.exit(0);
}

quickTest(); 