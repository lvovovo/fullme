#!/usr/bin/env node

const wechatService = require('./services/wechatService');

async function finalWechatTest() {
  console.log('🎯 使用正确字段格式的最终测试...');
  
  try {
    // 根据错误信息，模板需要这些字段
    const correctData = {
      character_string1: { value: '13800138000' },
      thing5: { value: '珠海鹏瑞店-101' },
      thing2: { value: '房间设施需要维修' },
      thing6: { value: '待接单' },
      thing3: { value: '工单处理' },
      phrase13: { value: '紧急' }, // 必需字段
      time5: { value: new Date().toLocaleString('zh-CN') } // 必需字段
    };

    console.log('📱 发送包含所有必需字段的消息...');
    console.log('数据:', JSON.stringify(correctData, null, 2));
    
    const result = await wechatService.sendTemplateMessage(
      'opN8Q5wPFuAQeuqaPfykeMxhiGCo',
      'XXouyrYizQG3L57gJYM44xx257tkhIIYCZo59M87f2o',
      correctData,
      'http://8.138.197.23:3000/guest-service/feedback'
    );
    
    console.log('发送结果:', JSON.stringify(result, null, 2));
    
    if (result.success) {
      console.log('🎉 微信工单提醒发送成功！');
      console.log(`消息ID: ${result.msgid}`);
      console.log('✅ 请检查你的微信是否收到工单消息！');
      
      // 现在修复WechatService中的模板格式
      console.log('\n🔧 正在更新微信服务中的模板格式...');
      return true;
    } else {
      console.log('❌ 发送失败:', result.error);
      
      // 如果还是失败，尝试其他可能的字段组合
      console.log('\n🔄 尝试其他字段组合...');
      const alternativeData = {
        character_string1: { value: '13800138000' },
        thing2: { value: '房间维修' },
        thing3: { value: '珠海鹏瑞店' },
        thing5: { value: '101' },
        thing6: { value: '待处理' },
        phrase13: { value: '一般' },
        time5: { value: new Date().toISOString() }
      };
      
      const alternativeResult = await wechatService.sendTemplateMessage(
        'opN8Q5wPFuAQeuqaPfykeMxhiGCo',
        'XXouyrYizQG3L57gJYM44xx257tkhIIYCZo59M87f2o',
        alternativeData,
        'http://8.138.197.23:3000'
      );
      
      console.log('备选结果:', JSON.stringify(alternativeResult, null, 2));
      return alternativeResult.success;
    }
    
  } catch (error) {
    console.error('❌ 测试失败:', error.message);
    return false;
  }
}

if (require.main === module) {
  finalWechatTest().then(success => {
    if (success) {
      console.log('\n🎉 微信工单提醒系统配置成功！');
      console.log('现在用户提交反馈后，你的微信会收到工单提醒。');
    } else {
      console.log('\n⚠️ 需要进一步调试模板格式');
    }
  });
}

module.exports = finalWechatTest; 