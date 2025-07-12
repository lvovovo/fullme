// 测试微信模板参数
process.env.WECHAT_APP_ID = "wx87977770524c8d03";
process.env.WECHAT_APP_SECRET = "8197cb9a017a5b0d0991c61b4ddca599";
process.env.WECHAT_NOTIFICATION_ENABLED = "true";

const wechatService = require('../services/wechatService');

async function testTemplateParams() {
  console.log('🧪 测试微信模板参数组合');
  console.log('=====================================');
  
  const testCases = [
    {
      name: '标准参数组合',
      data: {
        thing1: { value: '客房反馈通知', color: '#173177' },
        character_string2: { value: '富米酒店-TEST房间', color: '#173177' },
        phone_number3: { value: '13800138888', color: '#173177' },
        thing4: { value: '房间空调问题', color: '#173177' },
        time5: { value: new Date().toLocaleString('zh-CN'), color: '#173177' }
      }
    },
    {
      name: '备选参数组合1',
      data: {
        thing1: { value: '客房反馈通知', color: '#173177' },
        character_string2: { value: '富米酒店-TEST房间', color: '#173177' },
        phone_number3: { value: '13800138888', color: '#173177' },
        time4: { value: new Date().toLocaleString('zh-CN'), color: '#173177' },
        thing5: { value: '房间空调问题', color: '#173177' }
      }
    },
    {
      name: '备选参数组合2',
      data: {
        first: { value: '客房反馈通知', color: '#173177' },
        keyword1: { value: '富米酒店-TEST房间', color: '#173177' },
        keyword2: { value: '13800138888', color: '#173177' },
        keyword3: { value: '房间空调问题', color: '#173177' },
        remark: { value: new Date().toLocaleString('zh-CN'), color: '#173177' }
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
      if (!result.success) {
        console.log('   错误:', result.error);
      } else {
        console.log('   🎉 找到正确的参数组合！');
        break;
      }
    } catch (error) {
      console.log('   ❌ 异常:', error.message);
    }
  }
}

testTemplateParams(); 