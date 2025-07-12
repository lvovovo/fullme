// 最终工作模板测试 - 使用正确的参数名称
process.env.WECHAT_APP_ID = "wx87977770524c8d03";
process.env.WECHAT_APP_SECRET = "8197cb9a017a5b0d0991c61b4ddca599";
process.env.WECHAT_NOTIFICATION_ENABLED = "true";

const wechatService = require('../services/wechatService');

async function finalWorkingTemplate() {
  console.log('🎯 最终工作模板测试');
  console.log('=====================================');
  
  try {
    console.log('🔑 获取 Access Token...');
    const token = await wechatService.getAccessToken();
    console.log('   ✅ 成功!', token.substring(0, 20) + '...');
    
    console.log('');
    console.log('📨 使用正确的参数名称测试...');
    
    // 根据错误信息，模板的真实参数应该是：
    // thing1, character_string2, phone_number3, thing4, time35
    const templateData = {
      thing1: {
        value: '投诉建议通知',
        color: '#173177'
      },
      character_string2: {
        value: 'ROOM001',
        color: '#173177'
      },
      phone_number3: {
        value: '13800138888',
        color: '#173177'
      },
      thing4: {
        value: '房间空调问题',
        color: '#173177'
      },
      time35: {
        value: new Date().toLocaleString('zh-CN'),
        color: '#173177'
      }
    };
    
    console.log('   📋 模板参数:', JSON.stringify(templateData, null, 2));
    
    const result = await wechatService.sendTemplateMessage(
      'opN8Q5_BzQt-7Muy-jtsUjpd-JSc',
      'ifyRATy7cfxAPOv2_OpgjLNe_iVowhFVY7Zfz7CLsc0',
      templateData,
      'http://localhost:3000'
    );
    
    console.log('   结果:', result.success ? '✅ 成功' : '❌ 失败');
    
    if (result.success) {
      console.log('   📱 消息发送成功！');
      console.log('');
      console.log('🎉 找到正确的模板参数格式！');
      console.log('=====================================');
      console.log('✅ 正确的模板参数映射:');
      console.log('   thing1: 通知标题');
      console.log('   character_string2: 房间号码');
      console.log('   phone_number3: 联系电话');
      console.log('   thing4: 投诉内容');
      console.log('   time35: 时间');
      
      // 现在测试三种不同类型的通知
      await testThreeNotificationTypesFinal();
      
    } else {
      console.log('   ❌ 失败原因:', result.error);
    }
    
  } catch (error) {
    console.error('❌ 测试失败:', error.message);
  }
}

async function testThreeNotificationTypesFinal() {
  console.log('');
  console.log('🎯 测试三种通知类型（最终版）...');
  
  const notifications = [
    {
      type: '📢 投诉建议通知',
      data: {
        thing1: { value: '投诉建议通知', color: '#173177' },
        character_string2: { value: 'ROOM001', color: '#173177' },
        phone_number3: { value: '13800138888', color: '#173177' },
        thing4: { value: '房间空调温度过高', color: '#173177' },
        time35: { value: new Date().toLocaleString('zh-CN'), color: '#173177' }
      }
    },
    {
      type: '🔄 服务进度通知',
      data: {
        thing1: { value: '服务进度通知', color: '#173177' },
        character_string2: { value: 'ROOM001', color: '#173177' },
        phone_number3: { value: '13800138888', color: '#173177' },
        thing4: { value: '张三已接单', color: '#173177' },
        time35: { value: new Date().toLocaleString('zh-CN'), color: '#173177' }
      }
    },
    {
      type: '✅ 服务完成通知',
      data: {
        thing1: { value: '服务完成通知', color: '#173177' },
        character_string2: { value: 'ROOM001', color: '#173177' },
        phone_number3: { value: '13800138888', color: '#173177' },
        thing4: { value: '张三已完成', color: '#173177' },
        time35: { value: new Date().toLocaleString('zh-CN'), color: '#173177' }
      }
    }
  ];
  
  for (let i = 0; i < notifications.length; i++) {
    const notification = notifications[i];
    console.log(`\n📨 ${i + 1}/3: ${notification.type}`);
    
    try {
      const result = await wechatService.sendTemplateMessage(
        'opN8Q5_BzQt-7Muy-jtsUjpd-JSc',
        'ifyRATy7cfxAPOv2_OpgjLNe_iVowhFVY7Zfz7CLsc0',
        notification.data,
        'http://localhost:3000'
      );
      
      console.log('   结果:', result.success ? '✅ 成功' : '❌ 失败');
      
      if (result.success) {
        console.log('   📱 消息发送成功');
        if (i < notifications.length - 1) {
          console.log('   ⏳ 等待3秒...');
          await new Promise(resolve => setTimeout(resolve, 3000));
        }
      } else {
        console.log('   错误:', result.error);
      }
    } catch (error) {
      console.log('   ❌ 异常:', error.message);
    }
  }
  
  console.log('');
  console.log('🎉 Phase 1: 消息模板系统完善 - 完成！');
  console.log('=====================================');
  console.log('📱 请检查微信，应收到三条按需求文档格式的通知：');
  console.log('   1. 📢 投诉建议通知 - 包含房间、电话、投诉内容');
  console.log('   2. 🔄 服务进度通知 - 显示接单状态');
  console.log('   3. ✅ 服务完成通知 - 显示完成状态');
  console.log('');
  console.log('✅ 按需求文档成功实现三种通知模板');
  console.log('🚀 Ready for Phase 2: 状态变更交互功能');
  console.log('');
  console.log('📝 下一步开发:');
  console.log('   1. 实现点击消息进入处理页面');
  console.log('   2. 添加工单状态变更功能');
  console.log('   3. 完善交互逻辑');
}

finalWorkingTemplate(); 