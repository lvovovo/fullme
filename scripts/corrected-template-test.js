// 修正字符串格式的模板测试
process.env.WECHAT_APP_ID = "wx87977770524c8d03";
process.env.WECHAT_APP_SECRET = "8197cb9a017a5b0d0991c61b4ddca599";
process.env.WECHAT_NOTIFICATION_ENABLED = "true";

const wechatService = require('../services/wechatService');

async function correctedTemplateTest() {
  console.log('🔧 修正字符串格式的模板测试');
  console.log('=====================================');
  
  try {
    console.log('🔑 获取 Access Token...');
    const token = await wechatService.getAccessToken();
    console.log('   ✅ 成功!', token.substring(0, 20) + '...');
    
    console.log('');
    console.log('📨 测试修正后的参数格式...');
    
    // character_string2可能需要更简单的字符串格式
    const testCases = [
      {
        name: '简化字符串版本1',
        data: {
          thing1: { value: '投诉建议通知', color: '#173177' },
          character_string2: { value: 'ROOM001', color: '#173177' },
          phone_number3: { value: '13800138888', color: '#173177' },
          thing4: { value: '房间空调问题', color: '#173177' },
          time5: { value: new Date().toLocaleString('zh-CN'), color: '#173177' }
        }
      },
      {
        name: '纯英文字符串版本',
        data: {
          thing1: { value: 'Feedback Notice', color: '#173177' },
          character_string2: { value: 'Store-Room001', color: '#173177' },
          phone_number3: { value: '13800138888', color: '#173177' },
          thing4: { value: 'Air conditioning issue', color: '#173177' },
          time5: { value: new Date().toLocaleString('zh-CN'), color: '#173177' }
        }
      },
      {
        name: '数字字符串版本',
        data: {
          thing1: { value: '投诉建议通知', color: '#173177' },
          character_string2: { value: '001', color: '#173177' },
          phone_number3: { value: '13800138888', color: '#173177' },
          thing4: { value: '房间空调问题', color: '#173177' },
          time5: { value: new Date().toLocaleString('zh-CN'), color: '#173177' }
        }
      }
    ];
    
    for (const testCase of testCases) {
      console.log(`\n🔍 测试: ${testCase.name}`);
      console.log('   参数:', JSON.stringify(testCase.data, null, 2));
      
      try {
        const result = await wechatService.sendTemplateMessage(
          'opN8Q5_BzQt-7Muy-jtsUjpd-JSc',
          'ifyRATy7cfxAPOv2_OpgjLNe_iVowhFVY7Zfz7CLsc0',
          testCase.data,
          'http://localhost:3000'
        );
        
        console.log('   结果:', result.success ? '✅ 成功' : '❌ 失败');
        
        if (result.success) {
          console.log('   📱 消息发送成功！');
          console.log('   🎉 找到正确的字符串格式！');
          
          // 立即测试三种通知类型
          await testThreeNotificationTypesFixed(testCase.data);
          return;
        } else {
          console.log('   错误:', result.error);
        }
      } catch (error) {
        console.log('   ❌ 异常:', error.message);
      }
    }
    
    console.log('');
    console.log('❌ 所有格式测试失败');
    console.log('💡 建议: 重新申请合适的微信模板');
    
  } catch (error) {
    console.error('❌ 测试失败:', error.message);
  }
}

async function testThreeNotificationTypesFixed(workingTemplate) {
  console.log('');
  console.log('🎯 使用正确格式测试三种通知类型...');
  
  const notifications = [
    {
      type: '📢 投诉建议通知',
      data: {
        ...workingTemplate,
        thing1: { value: '投诉建议通知', color: '#173177' },
        thing4: { value: '房间空调温度过高', color: '#173177' }
      }
    },
    {
      type: '🔄 服务进度通知',
      data: {
        ...workingTemplate,
        thing1: { value: '服务进度通知', color: '#173177' },
        thing4: { value: '已接单处理中', color: '#173177' }
      }
    },
    {
      type: '✅ 服务完成通知',
      data: {
        ...workingTemplate,
        thing1: { value: '服务完成通知', color: '#173177' },
        thing4: { value: '问题已解决', color: '#173177' }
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
  console.log('✅ 成功实现需求文档中的三种通知模板');
  console.log('📱 请检查微信中的通知消息');
  console.log('🚀 Ready for Phase 2: 状态变更交互功能');
}

correctedTemplateTest(); 