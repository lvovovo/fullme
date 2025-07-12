#!/usr/bin/env node

const wechatService = require('./services/wechatService');

async function testCorrectTemplateFormat() {
  console.log('🧪 测试正确的微信模板格式...');
  
  try {
    // 使用简化的模板数据格式
    const templateData = {
      // 根据你的模板ID，尝试常见的模板字段
      first: {
        value: '您有新的工单需要处理',
        color: '#173177'
      },
      keyword1: {
        value: '珠海鹏瑞店-101',
        color: '#173177'
      },
      keyword2: {
        value: '13800138000',
        color: '#173177'  
      },
      keyword3: {
        value: '测试工单内容：房间设施需要维修',
        color: '#173177'
      },
      keyword4: {
        value: new Date().toLocaleString('zh-CN'),
        color: '#173177'
      },
      remark: {
        value: '请及时处理，点击查看详情',
        color: '#666666'
      }
    };

    console.log('📱 使用修正的模板格式发送消息...');
    console.log('模板数据:', JSON.stringify(templateData, null, 2));
    
    // 直接调用sendTemplateMessage方法，避免复杂的数据处理
    const result = await wechatService.sendTemplateMessage(
      'opN8Q5wPFuAQeuqaPfykeMxhiGCo', // 你的OpenID
      'XXouyrYizQG3L57gJYM44xx257tkhIIYCZo59M87f2o', // 你的模板ID
      templateData,
      'http://8.138.197.23:3000/guest-service/feedback' // 跳转链接
    );
    
    console.log('发送结果:', JSON.stringify(result, null, 2));
    
    if (result.success) {
      console.log('✅ 微信模板消息发送成功！');
      console.log(`消息ID: ${result.msgid}`);
    } else {
      console.log('❌ 微信模板消息发送失败:', result.error);
      
      // 如果还是失败，尝试最简单的格式
      console.log('\n🔄 尝试最简单的模板格式...');
      const simpleData = {
        keyword1: { value: '珠海鹏瑞店-101' },
        keyword2: { value: '房间设施维修' },
        keyword3: { value: new Date().toLocaleString('zh-CN') }
      };
      
      const simpleResult = await wechatService.sendTemplateMessage(
        'opN8Q5wPFuAQeuqaPfykeMxhiGCo',
        'XXouyrYizQG3L57gJYM44xx257tkhIIYCZo59M87f2o',
        simpleData,
        'http://8.138.197.23:3000'
      );
      
      console.log('简单格式结果:', JSON.stringify(simpleResult, null, 2));
    }
    
  } catch (error) {
    console.error('❌ 测试失败:', error.message);
  }
}

if (require.main === module) {
  testCorrectTemplateFormat();
}

module.exports = testCorrectTemplateFormat; 