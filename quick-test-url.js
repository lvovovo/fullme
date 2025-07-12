const wechatService = require('./services/wechatService');

async function quickTest() {
  console.log('🧪 快速测试反馈详情页面...\n');
  
  // 发送一个测试工单
  const testCase = {
    id: 601,
    storeId: 1,
    storeName: '珠海海印店',
    roomNumber: '111',
    content: '空调温度调节',
    contact: '18288338888',
    status: 'received',
    handlerId: null,
    handlerOpenId: null,
    handlerName: null
  };
  
  try {
    console.log('📱 发送测试微信消息...');
    const result = await wechatService.sendFeedbackNotification(testCase);
    
    if (result && result.success) {
      console.log('✅ 微信消息发送成功！');
      console.log(`📊 发送给 ${result.receiverCount} 个用户`);
      
      result.results.forEach((r, index) => {
        console.log(`   用户${index + 1}: ${r.openId.slice(-8)} | 消息ID: ${r.msgid}`);
      });
      
      console.log('');
      console.log('🔗 测试URL (点击微信消息应该跳转到这个页面):');
      console.log(`http://8.138.197.23:3000/wechat/feedback-detail/${testCase.id}?openid=opN8Q5wPFuAQeuqaPfykeMxhiGCo`);
      console.log('');
      console.log('📋 期望结果:');
      console.log('✓ 当前进度: 空调温度调节');
      console.log('✓ 产品名称: 珠海海印店-111号房间');
      console.log('✓ 客户名称: 未接单');
      console.log('✓ 点击跳转: 显示反馈详情页面');
      
    } else {
      console.log('❌ 微信消息发送失败');
    }
    
  } catch (error) {
    console.error('❌ 测试失败:', error.message);
  }
}

quickTest(); 