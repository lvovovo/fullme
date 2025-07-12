/**
 * 测试优化后的微信工单提醒格式
 * 验证：
 * 1. 客户名称字段显示"名字+处理状态"
 * 2. 产品名称显示"酒店名-房间号"  
 * 3. 跳转链接指向新的反馈详情页面
 */

const wechatService = require('./services/wechatService');

async function testOptimizedWechatFormat() {
  console.log('🧪 开始测试优化后的微信工单格式...\n');

  // 测试数据 - 模拟3种不同状态的工单
  const testCases = [
    {
      id: 301,
      storeId: 1,
      storeName: '珠海海印店',
      roomNumber: '111',
      content: '房间空调不制冷，请尽快维修',
      contact: '18288338888',
      status: 'received',
      handlerId: null,
      handlerOpenId: null,
      handlerName: null,
      created_at: new Date().toISOString()
    },
    {
      id: 302,
      storeId: 1,
      storeName: '珠海海印店',
      roomNumber: '205',
      content: '卫生间热水器故障',
      contact: '13800138000',
      status: 'processing',
      handlerId: 1,
      handlerOpenId: 'opN8Q5wPFuAQeuqaPfykeMxhiGCo',
      handlerName: '张师傅',
      created_at: new Date().toISOString()
    },
    {
      id: 303,
      storeId: 1,
      storeName: '珠海海印店',
      roomNumber: '308',
      content: '电视无信号，需要调试',
      contact: '15912345678',
      status: 'completed',
      handlerId: 1,
      handlerOpenId: 'opN8Q5wPFuAQeuqaPfykeMxhiGCo',
      handlerName: '李技工',
      created_at: new Date().toISOString()
    }
  ];

  let successCount = 0;
  let totalCount = testCases.length;

  console.log('📊 测试用例：');
  testCases.forEach((testCase, index) => {
    console.log(`${index + 1}. ${testCase.storeName}-${testCase.roomNumber}号房间 [${testCase.status}]`);
  });
  console.log('');

  for (const [index, testCase] of testCases.entries()) {
    try {
      console.log(`🎯 测试用例 ${index + 1}: ${testCase.storeName}-${testCase.roomNumber}号房间`);
      console.log(`   状态: ${testCase.status} | 处理人: ${testCase.handlerName || '未接单'}`);
      
      // 发送微信通知
      const result = await wechatService.sendFeedbackNotification(testCase);
      
      if (result && result.length > 0) {
        const successResults = result.filter(r => r.success);
        console.log(`   ✅ 发送成功: ${successResults.length}/${result.length} 个用户`);
        
        successResults.forEach(r => {
          console.log(`      用户: ${r.openId.slice(-8)} | 消息ID: ${r.msgid}`);
        });
        
        if (successResults.length > 0) {
          successCount++;
        }
      } else {
        console.log(`   ❌ 发送失败: 无有效结果`);
      }
      
    } catch (error) {
      console.log(`   ❌ 发送失败: ${error.message}`);
    }
    
    console.log('');
  }

  console.log('=' * 60);
  console.log('🎉 测试完成！');
  console.log('=' * 60);
  console.log(`📈 成功率: ${successCount}/${totalCount} (${Math.round(successCount/totalCount*100)}%)`);
  console.log('');
  
  console.log('📋 验证要点:');
  console.log('1. ✨ 客户名称字段显示:');
  console.log('   - 待接单: "未接单"');
  console.log('   - 处理中: "张师傅+处理中"');
  console.log('   - 已完成: "李技工+已完成"');
  console.log('');
  console.log('2. 🏨 产品名称格式:');
  console.log('   - "珠海海印店-111号房间"');
  console.log('   - "珠海海印店-205号房间"');
  console.log('   - "珠海海印店-308号房间"');
  console.log('');
  console.log('3. 🔗 跳转链接指向:');
  console.log('   - 新的反馈详情页面');
  console.log('   - URL格式: /wechat/feedback-detail/{id}');
  console.log('');
  console.log('✅ 请检查你的微信消息验证格式！');
}

// 执行测试
testOptimizedWechatFormat().catch(console.error); 