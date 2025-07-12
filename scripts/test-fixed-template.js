// 修正微信模板参数测试
process.env.WECHAT_APP_ID = "wx87977770524c8d03";
process.env.WECHAT_APP_SECRET = "8197cb9a017a5b0d0991c61b4ddca599";
process.env.WECHAT_NOTIFICATION_ENABLED = "true";

const wechatService = require('../services/wechatService');

async function testFixedTemplate() {
  console.log('🔧 修正模板参数测试');
  console.log('=====================================');
  
  const TEMPLATE_ID = "ifyRATy7cfxAPOv2_OpgjLNe_iVowhFVY7Zfz7CLsc0";
  const OPENID = "opN8Q5_BzQt-7Muy-jtsUjpd-JSc";
  
  try {
    console.log('🔑 获取 Access Token...');
    const token = await wechatService.getAccessToken();
    console.log('   ✅ 成功!', token.substring(0, 20) + '...');
    
    console.log('');
    console.log('📨 测试修正后的模板参数...');
    
    // 尝试不同的参数组合，包含thing4
    const testCases = [
      {
        name: '组合1: first + keyword1-3 + thing4 + remark',
        data: {
          first: { value: '📢 投诉建议通知', color: '#173177' },
          keyword1: { value: '珠海鹏瑞店-TEST_ROOM_001', color: '#173177' },
          keyword2: { value: '13800138888', color: '#173177' },
          keyword3: { value: new Date().toLocaleString('zh-CN'), color: '#173177' },
          thing4: { value: '房间空调温度过高', color: '#173177' },
          remark: { value: '点击查看详情并处理', color: '#173177' }
        }
      },
      {
        name: '组合2: thing1-5',
        data: {
          thing1: { value: '📢 投诉建议通知', color: '#173177' },
          thing2: { value: '珠海鹏瑞店-TEST_ROOM_001', color: '#173177' },
          phone_number3: { value: '13800138888', color: '#173177' },
          thing4: { value: '房间空调温度过高', color: '#173177' },
          time5: { value: new Date().toLocaleString('zh-CN'), color: '#173177' }
        }
      },
      {
        name: '组合3: 标准keyword格式',
        data: {
          first: { value: '📢 投诉建议通知', color: '#173177' },
          keyword1: { value: '珠海鹏瑞店-TEST_ROOM_001', color: '#173177' },
          keyword2: { value: '13800138888', color: '#173177' },
          keyword3: { value: '房间空调温度过高', color: '#173177' },
          keyword4: { value: new Date().toLocaleString('zh-CN'), color: '#173177' },
          remark: { value: '点击查看详情并处理', color: '#173177' }
        }
      }
    ];
    
    for (const testCase of testCases) {
      console.log(`\n🔍 测试: ${testCase.name}`);
      console.log('   参数:', JSON.stringify(testCase.data, null, 2));
      
      try {
        const result = await wechatService.sendTemplateMessage(
          OPENID,
          TEMPLATE_ID,
          testCase.data,
          'http://localhost:3000'
        );
        
        console.log('   结果:', result.success ? '✅ 成功' : '❌ 失败');
        if (!result.success) {
          console.log('   错误:', result.error);
        } else {
          console.log('   🎉 找到正确的参数组合！');
          console.log('   📱 消息发送成功，请检查微信');
          
          // 成功后立即测试三种通知类型
          await testAllNotifications(testCase.data);
          break;
        }
      } catch (error) {
        console.log('   ❌ 异常:', error.message);
      }
    }
    
  } catch (error) {
    console.error('❌ 测试失败:', error.message);
  }
}

async function testAllNotifications(workingFormat) {
  console.log('');
  console.log('🎯 使用正确格式测试三种通知类型...');
  
  const notifications = [
    {
      type: '📢 投诉建议通知',
      data: { ...workingFormat, first: { value: '📢 投诉建议通知', color: '#173177' } }
    },
    {
      type: '🔄 服务进度通知', 
      data: { ...workingFormat, first: { value: '🔄 服务进度通知', color: '#173177' } }
    },
    {
      type: '✅ 服务完成通知',
      data: { ...workingFormat, first: { value: '✅ 服务完成通知', color: '#173177' } }
    }
  ];
  
  for (const notification of notifications) {
    console.log(`\n📨 发送 ${notification.type}...`);
    try {
      const result = await wechatService.sendTemplateMessage(
        'opN8Q5_BzQt-7Muy-jtsUjpd-JSc',
        'ifyRATy7cfxAPOv2_OpgjLNe_iVowhFVY7Zfz7CLsc0',
        notification.data,
        'http://localhost:3000'
      );
      
      console.log('   结果:', result.success ? '✅ 成功' : '❌ 失败');
      if (result.success) {
        await new Promise(resolve => setTimeout(resolve, 2000)); // 延迟2秒
      }
    } catch (error) {
      console.log('   ❌ 异常:', error.message);
    }
  }
  
  console.log('');
  console.log('🎉 Phase 1 消息模板系统测试完成！');
  console.log('=====================================');
  console.log('✅ 按需求文档实现的三种通知模板');
  console.log('📱 请检查微信中的通知消息');
}

testFixedTemplate(); 