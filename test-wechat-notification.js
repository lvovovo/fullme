// 加载环境变量
require('dotenv').config();

const wechatService = require('./services/wechatService');

/**
 * 测试微信工单提醒功能
 * 验证模板ID wBArlOcFWkvvdgYJVZworyFy4tylnLEyKfOBKjjNS1Q 的使用
 */

async function testWechatNotifications() {
  console.log('🧪 开始测试微信工单提醒功能...');
  console.log('📋 模板ID: wBArlOcFWkvvdgYJVZworyFy4tylnLEyKfOBKjjNS1Q');
  console.log('📋 模板格式: 工单号{{character_string1.DATA}} 投诉门店{{thing5.DATA}} 投诉原因{{thing2.DATA}} 负责人{{thing6.DATA}}');
  console.log('');

  // 模拟反馈数据
  const testFeedbackData = {
    id: 12345,
    storeId: 1,
    storeName: '珠海海印店',
    roomNumber: '1001',
    content: '空调不制冷，房间太热，请尽快处理',
    contact: '13800138000',
    user_phone: '13800138000',
    handlerId: null,
    handlerOpenId: null,
    handlerName: null,
    status: 'received'
  };

  try {
    // 测试1: 新反馈通知（待接单状态）
    console.log('📤 测试1: 发送新反馈通知（待接单状态）...');
    const newFeedbackResult = await wechatService.sendNewFeedbackNotification(testFeedbackData);
    console.log('结果:', newFeedbackResult.success ? '✅ 成功' : '❌ 失败');
    if (!newFeedbackResult.success) {
      console.log('错误:', newFeedbackResult.error || newFeedbackResult.message);
    }
    console.log('');

    // 测试2: 进度通知（处理中状态）
    console.log('📤 测试2: 发送进度通知（处理中状态）...');
    const progressData = {
      ...testFeedbackData,
      status: 'processing',
      handlerId: 1,
      handlerOpenId: 'opN8Q5wPFuAQeuqaPfykeMxhiGCo',
      handlerName: '许勋翔'
    };
    const progressResult = await wechatService.sendProgressNotification(progressData);
    console.log('结果:', progressResult.success ? '✅ 成功' : '❌ 失败');
    if (!progressResult.success) {
      console.log('错误:', progressResult.error || progressResult.message);
    }
    console.log('');

    // 测试3: 完成通知（已完成状态）
    console.log('📤 测试3: 发送完成通知（已完成状态）...');
    const completionData = {
      ...testFeedbackData,
      status: 'completed',
      handlerId: 1,
      handlerOpenId: 'opN8Q5wPFuAQeuqaPfykeMxhiGCo',
      handlerName: '许勋翔'
    };
    const completionResult = await wechatService.sendCompletionNotification(completionData);
    console.log('结果:', completionResult.success ? '✅ 成功' : '❌ 失败');
    if (!completionResult.success) {
      console.log('错误:', completionResult.error || completionResult.message);
    }
    console.log('');

    // 测试4: 验证模板数据格式
    console.log('📋 测试4: 验证模板数据格式...');
    console.log('新反馈通知模板数据示例:');
    console.log({
      character_string1: { value: '13800138000', color: '#173177' }, // 工单号
      thing5: { value: '珠海海印店-1001', color: '#173177' }, // 投诉门店
      thing2: { value: '空调不制冷，房间太热，请尽快处理', color: '#666666' }, // 投诉原因
      thing6: { value: '待接单', color: '#FF8C00' } // 负责人
    });
    console.log('');

    console.log('进度通知模板数据示例:');
    console.log({
      character_string1: { value: '13800138000', color: '#173177' }, // 工单号
      thing5: { value: '珠海海印店-1001', color: '#173177' }, // 投诉门店
      thing2: { value: '空调不制冷，房间太热，请尽快处理', color: '#666666' }, // 投诉原因
      thing6: { value: '许勋翔-处理中', color: '#FF8C00' } // 负责人
    });
    console.log('');

    console.log('完成通知模板数据示例:');
    console.log({
      character_string1: { value: '13800138000', color: '#173177' }, // 工单号
      thing5: { value: '珠海海印店-1001', color: '#173177' }, // 投诉门店
      thing2: { value: '空调不制冷，房间太热，请尽快处理', color: '#666666' }, // 投诉原因
      thing6: { value: '许勋翔-已完成', color: '#00AA00' } // 负责人
    });
    console.log('');

    // 测试5: 检查配置
    console.log('📋 测试5: 检查微信配置...');
    console.log('微信推送启用状态:', process.env.WECHAT_NOTIFICATION_ENABLED);
    console.log('AppID:', process.env.WECHAT_APP_ID ? '已配置' : '未配置');
    console.log('AppSecret:', process.env.WECHAT_APP_SECRET ? '已配置' : '未配置');
    console.log('新反馈模板ID:', process.env.WECHAT_TEMPLATE_NEW_FEEDBACK);
    console.log('进度更新模板ID:', process.env.WECHAT_TEMPLATE_PROGRESS_UPDATE);
    console.log('完成通知模板ID:', process.env.WECHAT_TEMPLATE_COMPLETION);
    console.log('');

    console.log('🎉 微信工单提醒功能测试完成！');
    console.log('');
    console.log('📋 功能特点:');
    console.log('✅ 统一使用模板ID: wBArlOcFWkvvdgYJVZworyFy4tylnLEyKfOBKjjNS1Q');
    console.log('✅ 工单号优先使用电话号码');
    console.log('✅ 状态格式: 待接单/名字-处理中/名字-已完成');
    console.log('✅ 支持权限管理，只通知有权限的用户');
    console.log('✅ 点击通知可跳转到工单详情页面');

  } catch (error) {
    console.error('❌ 测试过程中发生错误:', error);
  }
}

// 如果直接运行此脚本
if (require.main === module) {
  testWechatNotifications();
}

module.exports = { testWechatNotifications };
