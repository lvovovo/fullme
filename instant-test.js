require('dotenv').config();

async function instantTest() {
  try {
    console.log('⚡ 即时测试推送...');
    
    const wechatService = require('./services/wechatService');
    const result = await wechatService.sendFeedbackNotification({
      roomNumber: '101',
      content: '即时测试消息',
      contact: '13800138000',
      storeName: '富米酒店'
    });
    
    console.log('📱 结果:', result.success ? '✅ 成功' : '❌ 失败');
    if (result.results) {
      result.results.forEach((r, i) => {
        console.log(`${i+1}. ${r.success ? '✅' : '❌'} ${r.openId.slice(0,8)}...`);
        if (!r.success) console.log(`   错误: ${r.error}`);
      });
    }
    
  } catch (error) {
    console.log('💥 错误:', error.message);
  }
  process.exit(0);
}

instantTest(); 