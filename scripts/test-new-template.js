// 测试新的微信模板格式 - 按需求文档设计
process.env.WECHAT_APP_ID = "wx87977770524c8d03";
process.env.WECHAT_APP_SECRET = "8197cb9a017a5b0d0991c61b4ddca599";
process.env.WECHAT_NOTIFICATION_ENABLED = "true";
process.env.WECHAT_ADMIN_OPENIDS = "opN8Q5_BzQt-7Muy-jtsUjpd-JSc";

const wechatService = require('../services/wechatService');

async function testNewTemplate() {
  console.log('🧪 测试新模板格式（按需求文档设计）');
  console.log('=====================================');
  
  try {
    console.log('🔑 获取 Access Token...');
    const token = await wechatService.getAccessToken();
    console.log('   ✅ 成功!', token.substring(0, 20) + '...');
    
    console.log('');
    console.log('📨 测试投诉建议通知模板...');
    
    // 按需求文档格式的模板数据
    const feedbackData = {
      id: 999,
      storeId: 1,
      storeName: '珠海鹏瑞店',
      roomNumber: 'TEST_ROOM_001', 
      contact: '13800138888',
      content: '房间空调温度过高，需要技术人员检查维修。希望尽快安排处理。',
      handlerName: '张三'
    };
    
    console.log('   📋 反馈数据:', JSON.stringify(feedbackData, null, 2));
    
    // 测试新的投诉通知
    const result = await wechatService.sendNewFeedbackNotification(feedbackData);
    
    console.log('   推送结果:', result.success ? '✅ 成功' : '❌ 失败');
    
    if (result.success) {
      console.log('   📱 接收者数量:', result.receiverCount);
      console.log('   📋 发送详情:', result.results);
      console.log('');
      console.log('🎉 投诉通知测试成功！');
      console.log('=====================================');
      console.log('📱 您应该收到一条"📢 投诉建议通知"消息');
      console.log('💬 消息格式:');
      console.log('   投诉人：珠海鹏瑞店-TEST_ROOM_001');
      console.log('   联系方式：13800138888');
      console.log('   提交时间：', new Date().toLocaleString('zh-CN'));
      console.log('   投诉内容：房间空调温度过高...');
      
      // 继续测试进度通知
      console.log('');
      console.log('📨 测试服务进度通知...');
      const progressResult = await wechatService.sendProgressNotification(feedbackData);
      console.log('   进度通知结果:', progressResult.success ? '✅ 成功' : '❌ 失败');
      
      // 继续测试完成通知
      console.log('');
      console.log('📨 测试服务完成通知...');
      const completionResult = await wechatService.sendCompletionNotification(feedbackData);
      console.log('   完成通知结果:', completionResult.success ? '✅ 成功' : '❌ 失败');
      
      if (progressResult.success && completionResult.success) {
        console.log('');
        console.log('🎉 所有三种通知模板测试成功！');
        console.log('=====================================');
        console.log('✅ Phase 1 消息模板系统完善 - 基本完成');
        console.log('📱 请检查微信中的三条不同类型通知');
        console.log('');
        console.log('🚀 下一步: Phase 2 状态变更交互功能');
      }
      
    } else {
      console.log('   ❌ 失败原因:', result.error || '未知错误');
      console.log('');
      console.log('🔧 可能的问题:');
      console.log('   1. 模板ID需要重新申请');
      console.log('   2. 模板参数格式仍需调整');
      console.log('   3. OpenID或公众号关注问题');
    }
    
  } catch (error) {
    console.error('❌ 测试失败:', error.message);
  }
}

testNewTemplate(); 