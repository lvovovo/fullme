const wechatService = require('./services/wechatService');

// 完整测试用例 - 3种状态的工单
const testCases = [
  {
    id: 501,
    storeId: 1,
    storeName: '珠海海印店',
    roomNumber: '111',
    content: '四点',
    contact: '18288338888',
    status: 'received',
    handlerId: null,
    handlerOpenId: null,
    handlerName: null
  },
  {
    id: 502,
    storeId: 1,
    storeName: '珠海海印店',
    roomNumber: '205',
    content: '卫生间热水器故障',
    contact: '13800138000',
    status: 'processing',
    handlerId: 1,
    handlerOpenId: 'opN8Q5wPFuAQeuqaPfykeMxhiGCo',
    handlerName: '张师傅'
  },
  {
    id: 503,
    storeId: 1,
    storeName: '珠海海印店',
    roomNumber: '308',
    content: '电视无信号已修复',
    contact: '15912345678',
    status: 'completed',
    handlerId: 1,
    handlerOpenId: 'opN8Q5wPFuAQeuqaPfykeMxhiGCo',
    handlerName: '李技工'
  }
];

async function runCompleteTest() {
  console.log('🧪 开始完整功能测试...\n');
  
  console.log('📋 验证目标:');
  console.log('1. ✨ 当前进度显示用户反馈内容');
  console.log('2. 🏨 产品名称显示"酒店名-房间号"');
  console.log('3. 🔗 工单点击跳转到反馈详情页面');
  console.log('4. 👥 客户名称显示处理人状态');
  console.log('');

  let successCount = 0;

  for (const [index, testCase] of testCases.entries()) {
    try {
      console.log(`🎯 测试 ${index + 1}: ${testCase.storeName}-${testCase.roomNumber}号房间`);
      console.log(`   内容: "${testCase.content}"`);
      console.log(`   状态: ${testCase.status} | 处理人: ${testCase.handlerName || '未接单'}`);
      
      const result = await wechatService.sendFeedbackNotification(testCase);
      
      if (result && result.success) {
        console.log(`   ✅ 发送成功: ${result.receiverCount} 个用户`);
        result.results.forEach(r => {
          console.log(`      用户: ${r.openId.slice(-8)} | 消息ID: ${r.msgid}`);
        });
        successCount++;
      } else {
        console.log(`   ❌ 发送失败: 无有效结果`);
      }
      
    } catch (error) {
      console.log(`   ❌ 发送失败: ${error.message}`);
    }
    
    console.log('');
    
    // 间隔1秒避免频率限制
    await new Promise(resolve => setTimeout(resolve, 1000));
  }

  console.log('=' * 60);
  console.log('🎉 测试完成！');
  console.log('=' * 60);
  console.log(`📈 成功率: ${successCount}/${testCases.length} (${Math.round(successCount/testCases.length*100)}%)`);
  console.log('');
  
  console.log('📱 请检查微信消息验证:');
  console.log('1. 当前进度字段显示:');
  console.log('   - "四点"');
  console.log('   - "卫生间热水器故障"');
  console.log('   - "电视无信号已修复"');
  console.log('');
  console.log('2. 产品名称字段显示:');
  console.log('   - "珠海海印店-111号房间"');
  console.log('   - "珠海海印店-205号房间"');
  console.log('   - "珠海海印店-308号房间"');
  console.log('');
  console.log('3. 客户名称字段显示:');
  console.log('   - "未接单"');
  console.log('   - "张师傅+处理中"');
  console.log('   - "李技工+已完成"');
  console.log('');
  console.log('4. 点击工单跳转到: /wechat/feedback-detail/{id}');
  console.log('');
  console.log('✅ 请在微信中验证以上所有格式是否正确！');
}

runCompleteTest().catch(console.error); 