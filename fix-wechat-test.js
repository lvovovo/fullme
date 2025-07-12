#!/usr/bin/env node

// WechatService 是以实例形式导出的，不需要 new
const wechatService = require('./services/wechatService');

async function testWechatNotification() {
  console.log('🧪 测试微信工单提醒...');
  
  try {
    // 测试数据
    const testFeedback = {
      id: 1,
      content: '测试工单内容：房间设施需要维修',
      phone: '13800138000',
      storeId: 1,
      storeName: '珠海鹏瑞店',
      roomNumber: '101',
      user_phone: '13800138000',
      feedback_content: '测试工单内容：房间设施需要维修'
    };
    
    console.log('📱 发送测试工单通知...');
    console.log('测试数据:', JSON.stringify(testFeedback, null, 2));
    
    const result = await wechatService.sendNewFeedbackNotification(testFeedback);
    
    console.log('测试结果:', JSON.stringify(result, null, 2));
    
    if (result.success) {
      console.log('✅ 微信工单提醒测试成功！');
      console.log(`通知已发送给 ${result.receiverCount} 个用户`);
    } else {
      console.log('❌ 微信工单提醒测试失败:', result.error || result.message);
    }
    
  } catch (error) {
    console.error('❌ 测试失败:', error.message);
  }
}

if (require.main === module) {
  testWechatNotification();
}

module.exports = testWechatNotification; 