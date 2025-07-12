#!/usr/bin/env node

const wechatService = require('./services/wechatService');

async function testOptimizedWechatNotification() {
  console.log('🧪 测试优化后的微信工单提醒...');
  
  try {
    // 测试数据 - 模拟真实的反馈数据
    const testFeedbacks = [
      {
        id: 1,
        content: '房间空调不制冷，请尽快维修',
        phone: '13800138000',
        user_phone: '13800138000',
        feedback_content: '房间空调不制冷，请尽快维修',
        storeId: 1,
        storeName: '珠海鹏瑞店',
        roomNumber: '101',
        status: 'pending', // 待接单状态
        handlerId: null, // 未分配处理人
        handlerOpenId: null
      },
      {
        id: 2,
        content: '卫生间热水器故障',
        phone: '13900139000',
        user_phone: '13900139000',
        feedback_content: '卫生间热水器故障',
        storeId: 1,
        storeName: '珠海鹏瑞店',
        roomNumber: '205',
        status: 'processing', // 处理中状态
        handlerId: 7, // 假设有处理人ID
        handlerOpenId: 'opN8Q5wPFuAQeuqaPfykeMxhiGCo' // 你的OpenID作为处理人
      },
      {
        id: 3,
        content: '房间WiFi连接不上',
        phone: '13700137000',
        user_phone: '13700137000', 
        feedback_content: '房间WiFi连接不上',
        storeId: 1,
        storeName: '珠海鹏瑞店',
        roomNumber: '308',
        status: 'completed', // 已完成状态
        handlerId: 7,
        handlerOpenId: 'opN8Q5wPFuAQeuqaPfykeMxhiGCo'
      }
    ];

    for (let i = 0; i < testFeedbacks.length; i++) {
      const feedback = testFeedbacks[i];
      console.log(`\n📱 测试第${i + 1}个工单...`);
      console.log(`房间: ${feedback.roomNumber}, 状态: ${feedback.status}`);
      console.log(`内容: ${feedback.content}`);
      
      const result = await wechatService.sendNewFeedbackNotification(feedback);
      
      if (result.success) {
        console.log(`✅ 工单${i + 1}提醒发送成功！`);
        console.log(`发送给${result.receiverCount}个用户`);
        
        // 显示发送结果详情
        result.results.forEach((res, index) => {
          if (res.success) {
            console.log(`  用户${index + 1}: 发送成功 (${res.msgid})`);
          } else {
            console.log(`  用户${index + 1}: 发送失败 - ${res.error}`);
          }
        });
      } else {
        console.log(`❌ 工单${i + 1}提醒发送失败:`, result.error || result.message);
      }
      
      // 避免API限制，间隔2秒
      if (i < testFeedbacks.length - 1) {
        console.log('⏳ 等待2秒...');
        await new Promise(resolve => setTimeout(resolve, 2000));
      }
    }
    
    console.log('\n🎉 优化测试完成！');
    console.log('\n📋 验证要点:');
    console.log('1. 客户名称字段是否显示正确（未接单/处理人姓名）');
    console.log('2. 当前进度是否显示正确（待接单/处理中/已完成）');
    console.log('3. 产品名称是否显示为"富米酒店-房间号"');
    console.log('4. 点击是否跳转到管理员界面');
    console.log('\n✅ 请检查你的微信消息！');
    
  } catch (error) {
    console.error('❌ 测试失败:', error.message);
  }
}

if (require.main === module) {
  testOptimizedWechatNotification();
}

module.exports = testOptimizedWechatNotification; 