// 测试微信推送功能
require('dotenv').config();
const wechatService = require('./services/wechatService');

async function testWechatPush() {
  console.log('🚀 开始测试微信推送功能...');
  console.log('='.repeat(50));
  
  // 测试数据
  const testFeedbackData = {
    feedbackId: 'TEST001',
    storeName: '富米酒店总店',
    roomNumber: '101',
    content: '测试反馈：空调温度过低，需要调节',
    contact: '13800138000',
    imagePath: null
  };
  
  try {
    console.log('📱 配置信息：');
    console.log('AppID:', process.env.WECHAT_APP_ID);
    console.log('模板ID:', process.env.WECHAT_TEMPLATE_FEEDBACK);
    console.log('管理员OpenID:', process.env.WECHAT_ADMIN_OPENIDS);
    console.log('推送启用状态:', process.env.WECHAT_NOTIFICATION_ENABLED);
    console.log('='.repeat(50));
    
    console.log('🔑 测试Access Token获取...');
    const token = await wechatService.getAccessToken();
    console.log('✅ Access Token获取成功:', token.substring(0, 20) + '...');
    
    console.log('📨 发送测试推送消息...');
    const result = await wechatService.sendFeedbackNotification(testFeedbackData);
    
    if (result.success) {
      console.log('🎉 微信推送测试成功！');
      console.log('推送结果:', result);
      console.log('='.repeat(50));
      console.log('📱 请检查您的微信是否收到通知消息！');
    } else {
      console.log('❌ 微信推送测试失败：', result.message || result.error);
    }
    
  } catch (error) {
    console.error('💥 测试过程中出现错误:', error.message);
  }
}

testWechatPush(); 