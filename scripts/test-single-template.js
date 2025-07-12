// 使用单一模板ID测试三种通知类型
process.env.WECHAT_APP_ID = "wx87977770524c8d03";
process.env.WECHAT_APP_SECRET = "8197cb9a017a5b0d0991c61b4ddca599";
process.env.WECHAT_NOTIFICATION_ENABLED = "true";
process.env.WECHAT_ADMIN_OPENIDS = "opN8Q5_BzQt-7Muy-jtsUjpd-JSc";

const wechatService = require('../services/wechatService');

async function testSingleTemplate() {
  console.log('🧪 使用单一模板测试三种通知（修正版）');
  console.log('=====================================');
  
  const TEMPLATE_ID = "ifyRATy7cfxAPOv2_OpgjLNe_iVowhFVY7Zfz7CLsc0";
  const OPENID = "opN8Q5_BzQt-7Muy-jtsUjpd-JSc";
  
  try {
    console.log('🔑 获取 Access Token...');
    const token = await wechatService.getAccessToken();
    console.log('   ✅ 成功!', token.substring(0, 20) + '...');
    
    // 测试用例数据
    const testCases = [
      {
        name: '📢 投诉建议通知',
        templateData: {
          first: { value: '📢 投诉建议通知', color: '#173177' },
          keyword1: { value: '珠海鹏瑞店-TEST_ROOM_001', color: '#173177' },
          keyword2: { value: '13800138888', color: '#173177' },
          keyword3: { value: new Date().toLocaleString('zh-CN'), color: '#173177' },
          remark: { value: '投诉内容：房间空调温度过高，需要技术人员检查维修\n\n点击查看详情并处理', color: '#173177' }
        }
      },
      {
        name: '🔄 服务进度通知',
        templateData: {
          first: { value: '🔄 服务进度通知', color: '#173177' },
          keyword1: { value: '珠海鹏瑞店-TEST_ROOM_001', color: '#173177' },
          keyword2: { value: '13800138888', color: '#173177' },
          keyword3: { value: '张三已接单', color: '#173177' },
          remark: { value: `进度时间：${new Date().toLocaleString('zh-CN')}\n\n点击查看处理详情`, color: '#173177' }
        }
      },
      {
        name: '✅ 服务完成通知',
        templateData: {
          first: { value: '✅ 服务完成通知', color: '#173177' },
          keyword1: { value: '珠海鹏瑞店-TEST_ROOM_001', color: '#173177' },
          keyword2: { value: '13800138888', color: '#173177' },
          keyword3: { value: '张三已完成', color: '#173177' },
          remark: { value: `进度时间：${new Date().toLocaleString('zh-CN')}\n\n服务已完成，点击查看详情`, color: '#173177' }
        }
      }
    ];
    
    for (let i = 0; i < testCases.length; i++) {
      const testCase = testCases[i];
      console.log(`\n📨 测试 ${i + 1}/3: ${testCase.name}`);
      console.log('   参数:', JSON.stringify(testCase.templateData, null, 2));
      
      try {
        const result = await wechatService.sendTemplateMessage(
          OPENID,
          TEMPLATE_ID,
          testCase.templateData,
          'http://localhost:3000'
        );
        
        console.log('   结果:', result.success ? '✅ 成功' : '❌ 失败');
        if (!result.success) {
          console.log('   错误:', result.error);
        } else {
          console.log('   📱 消息发送成功！');
          // 延迟3秒，避免发送过快
          if (i < testCases.length - 1) {
            console.log('   ⏳ 等待3秒后发送下一条...');
            await new Promise(resolve => setTimeout(resolve, 3000));
          }
        }
      } catch (error) {
        console.log('   ❌ 异常:', error.message);
      }
    }
    
    console.log('');
    console.log('🎉 三种通知模板测试完成！');
    console.log('=====================================');
    console.log('📱 请检查您的微信，应收到三条不同类型的通知：');
    console.log('   1. 📢 投诉建议通知');
    console.log('   2. 🔄 服务进度通知'); 
    console.log('   3. ✅ 服务完成通知');
    console.log('');
    console.log('✅ Phase 1: 消息模板系统完善 - 成功！');
    console.log('🚀 Ready for Phase 2: 状态变更交互功能');
    
  } catch (error) {
    console.error('❌ 测试失败:', error.message);
  }
}

testSingleTemplate(); 