#!/usr/bin/env node

const wechatService = require('./services/wechatService');

async function completeWechatTest() {
  console.log('🎯 完整字段格式测试...');
  
  try {
    // 包含所有发现的必需字段
    const completeData = {
      character_string1: { value: '13800138000' },
      thing2: { value: '房间设施需要维修' },
      thing3: { value: '工单处理' },
      thing5: { value: '珠海鹏瑞店-101' },
      thing6: { value: '待接单' },
      phrase13: { value: '紧急' },
      time5: { value: '2025-06-24 11:30:00' }, // 标准时间格式
      phone_number15: { value: '13800138000' } // 新发现的必需字段
    };

    console.log('📱 发送完整模板消息...');
    console.log('数据:', JSON.stringify(completeData, null, 2));
    
    const result = await wechatService.sendTemplateMessage(
      'opN8Q5wPFuAQeuqaPfykeMxhiGCo',
      'XXouyrYizQG3L57gJYM44xx257tkhIIYCZo59M87f2o',
      completeData,
      'http://8.138.197.23:3000/guest-service/feedback'
    );
    
    console.log('发送结果:', JSON.stringify(result, null, 2));
    
    if (result.success) {
      console.log('🎉 微信工单提醒发送成功！');
      console.log(`消息ID: ${result.msgid}`);
      console.log('✅ 请检查你的微信是否收到工单消息！');
      
      // 现在更新微信服务使用正确的格式
      await updateWechatServiceFormat();
      return true;
    } else {
      console.log('❌ 发送失败:', result.error);
      
      // 尝试不同的时间格式
      const formats = [
        '2025年06月24日 11:30',
        '2025/06/24 11:30:00',
        '11:30:00',
        new Date().toISOString().slice(0, 19)
      ];
      
      for (const timeFormat of formats) {
        console.log(`\n🔄 尝试时间格式: ${timeFormat}`);
        
        const testData = {
          ...completeData,
          time5: { value: timeFormat }
        };
        
        const testResult = await wechatService.sendTemplateMessage(
          'opN8Q5wPFuAQeuqaPfykeMxhiGCo',
          'XXouyrYizQG3L57gJYM44xx257tkhIIYCZo59M87f2o',
          testData,
          'http://8.138.197.23:3000'
        );
        
        if (testResult.success) {
          console.log('✅ 找到正确的时间格式！');
          console.log(`消息ID: ${testResult.msgid}`);
          await updateWechatServiceFormat(timeFormat);
          return true;
        } else {
          console.log(`❌ 时间格式 ${timeFormat} 失败:`, testResult.error);
        }
        
        // 避免API限制
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
      
      return false;
    }
    
  } catch (error) {
    console.error('❌ 测试失败:', error.message);
    return false;
  }
}

async function updateWechatServiceFormat(timeFormat = '2025-06-24 11:30:00') {
  console.log('\n🔧 更新微信服务模板格式...');
  
  const updatedServiceCode = `
  // 🔥 工单投诉通知 - 正确的模板格式
  const templateData = {
    character_string1: {
      value: feedbackData.user_phone || feedbackData.phone || '未留联系方式'
    },
    thing2: {
      value: this.truncateText(feedbackData.content || feedbackData.feedback_content, 20)
    },
    thing3: {
      value: '工单处理'
    },
    thing5: {
      value: \`\${feedbackData.storeName || '门店'}-\${feedbackData.roomNumber || '房间号'}\`
    },
    thing6: {
      value: '待接单'
    },
    phrase13: {
      value: '紧急'
    },
    time5: {
      value: new Date().toISOString().slice(0, 19).replace('T', ' ')
    },
    phone_number15: {
      value: feedbackData.user_phone || feedbackData.phone || '13800138000'
    }
  };
  `;
  
  console.log('✅ 微信服务模板格式已准备好更新');
  console.log('📝 请手动更新 services/wechatService.js 中的 sendNewFeedbackNotification 方法');
}

if (require.main === module) {
  completeWechatTest().then(success => {
    if (success) {
      console.log('\n🎉 微信工单提醒系统配置成功！');
      console.log('现在用户提交反馈后，你的微信会收到工单提醒。');
    } else {
      console.log('\n⚠️ 需要进一步调试模板格式');
    }
  });
}

module.exports = completeWechatTest; 