require('dotenv').config();
const wechatService = require('./services/wechatService');

console.log('🧪 测试微信推送功能...');

// 模拟一个反馈数据
const testFeedback = {
  id: 888,
  storeId: 3,
  storeName: '珠海商都店',
  roomNumber: '888',
  content: '🎯 这是一条测试消息，用于检查微信推送功能是否正常工作。如果您收到此消息，说明推送配置成功！',
  contact: '13800138888',
  status: 'received'
};

console.log('📋 测试数据:', {
  feedbackId: testFeedback.id,
  store: testFeedback.storeName,
  room: testFeedback.roomNumber,
  content: testFeedback.content.substring(0, 50) + '...'
});

console.log('\n📡 开始发送测试推送...');

wechatService.sendNewFeedbackNotification(testFeedback)
  .then(result => {
    console.log('\n📊 推送结果:');
    console.log('成功状态:', result.success);
    console.log('接收者数量:', result.receiverCount);
    console.log('消息类型:', result.messageType);
    
    if (result.success && result.results) {
      console.log('\n📱 详细结果:');
      result.results.forEach((res, index) => {
        console.log(`${index + 1}. OpenID: ${res.openId.substring(0, 20)}...`);
        console.log(`   状态: ${res.success ? '✅ 成功' : '❌ 失败'}`);
        if (res.error) {
          console.log(`   错误: ${res.error}`);
        }
        if (res.msgid) {
          console.log(`   消息ID: ${res.msgid}`);
        }
      });
      
      const successCount = result.results.filter(res => res.success).length;
      if (successCount > 0) {
        console.log(`\n🎉 推送测试成功！成功发送 ${successCount} 条消息`);
        console.log('💡 请检查对应微信号是否收到测试消息');
      } else {
        console.log('\n❌ 推送测试失败，没有成功发送任何消息');
      }
    } else {
      console.log('\n❌ 推送失败:', result.error || result.message);
    }
  })
  .catch(error => {
    console.error('\n💥 推送测试异常:', error.message);
    console.log('请检查：');
    console.log('1. 微信公众号配置是否正确');
    console.log('2. 服务器网络连接是否正常');
    console.log('3. Access Token 是否有效');
  });