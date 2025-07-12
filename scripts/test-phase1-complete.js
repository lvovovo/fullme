// Phase 1 完成测试 - 三种通知模板
process.env.WECHAT_APP_ID = "wx87977770524c8d03";
process.env.WECHAT_APP_SECRET = "8197cb9a017a5b0d0991c61b4ddca599";
process.env.WECHAT_NOTIFICATION_ENABLED = "true";
process.env.WECHAT_ADMIN_OPENIDS = "opN8Q5_BzQt-7Muy-jtsUjpd-JSc";
process.env.WECHAT_TEMPLATE_FEEDBACK = "ifyRATy7cfxAPOv2_OpgjLNe_iVowhFVY7Zfz7CLsc0";

const wechatService = require('../services/wechatService');

async function testPhase1Complete() {
  console.log('🎯 Phase 1 完成测试：消息模板系统');
  console.log('=====================================');
  console.log('按需求文档测试三种通知模板：');
  console.log('   1. 📢 投诉建议通知');
  console.log('   2. 🔄 服务进度通知');
  console.log('   3. ✅ 服务完成通知');
  console.log('');

  try {
    // 模拟反馈数据
    const feedbackData = {
      id: 999,
      storeId: 1,
      storeName: '珠海鹏瑞店',
      roomNumber: 'ROOM001',
      contact: '13800138888',
      content: '房间空调温度过高，需要技术人员检查维修。希望尽快安排处理。',
      handlerName: '张三'
    };

    console.log('📋 测试数据:');
    console.log('   门店:', feedbackData.storeName);
    console.log('   房间:', feedbackData.roomNumber);
    console.log('   联系方式:', feedbackData.contact);
    console.log('   投诉内容:', feedbackData.content);
    console.log('   处理人:', feedbackData.handlerName);
    console.log('');

    // 测试1: 投诉建议通知
    console.log('📨 测试 1/3: 投诉建议通知...');
    const newFeedbackResult = await wechatService.sendNewFeedbackNotification(feedbackData);
    console.log('   结果:', newFeedbackResult.success ? '✅ 成功' : '❌ 失败');
    if (newFeedbackResult.success) {
      console.log('   📱 接收者数量:', newFeedbackResult.receiverCount);
      console.log('   ⏳ 等待3秒后发送下一条...');
      await new Promise(resolve => setTimeout(resolve, 3000));
    } else {
      console.log('   错误:', newFeedbackResult.error);
    }

    // 测试2: 服务进度通知
    console.log('');
    console.log('📨 测试 2/3: 服务进度通知...');
    const progressResult = await wechatService.sendProgressNotification(feedbackData);
    console.log('   结果:', progressResult.success ? '✅ 成功' : '❌ 失败');
    if (progressResult.success) {
      console.log('   📱 接收者数量:', progressResult.receiverCount);
      console.log('   ⏳ 等待3秒后发送下一条...');
      await new Promise(resolve => setTimeout(resolve, 3000));
    } else {
      console.log('   错误:', progressResult.error);
    }

    // 测试3: 服务完成通知
    console.log('');
    console.log('📨 测试 3/3: 服务完成通知...');
    const completionResult = await wechatService.sendCompletionNotification(feedbackData);
    console.log('   结果:', completionResult.success ? '✅ 成功' : '❌ 失败');
    if (completionResult.success) {
      console.log('   📱 接收者数量:', completionResult.receiverCount);
    } else {
      console.log('   错误:', completionResult.error);
    }

    // 汇总结果
    console.log('');
    console.log('📊 测试结果汇总:');
    console.log('=====================================');
    const allSuccess = newFeedbackResult.success && progressResult.success && completionResult.success;
    
    if (allSuccess) {
      console.log('🎉 Phase 1: 消息模板系统完善 - 完成！');
      console.log('');
      console.log('✅ 成功实现需求文档中的三种通知模板:');
      console.log('   📢 投诉建议通知 - 包含投诉人（门店+房间号）、联系方式、时间、投诉内容');
      console.log('   🔄 服务进度通知 - 包含投诉人、用户手机、服务阶段、进度时间');
      console.log('   ✅ 服务完成通知 - 包含投诉人、用户手机、服务阶段、进度时间');
      console.log('');
      console.log('📱 请检查您的微信，应该收到三条不同类型的通知消息');
      console.log('');
      console.log('🚀 Ready for Phase 2: 状态变更交互功能');
      console.log('=====================================');
      console.log('📝 下一步开发计划:');
      console.log('   1. 实现点击消息进入处理页面');
      console.log('   2. 添加工单状态变更功能');
      console.log('   3. 完善交互逻辑');
      console.log('   4. 集成权限管理系统');
      
    } else {
      console.log('❌ 部分测试失败，需要继续调试');
      console.log('   投诉通知:', newFeedbackResult.success ? '✅' : '❌');
      console.log('   进度通知:', progressResult.success ? '✅' : '❌');
      console.log('   完成通知:', completionResult.success ? '✅' : '❌');
    }

  } catch (error) {
    console.error('❌ 测试失败:', error.message);
  }
}

testPhase1Complete(); 