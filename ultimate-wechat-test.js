#!/usr/bin/env node

const wechatService = require('./services/wechatService');

async function ultimateWechatTest() {
  console.log('🏆 终极完整字段测试...');
  
  try {
    // 包含到目前为止发现的所有必需字段
    const ultimateData = {
      character_string1: { value: '13800138000' },
      thing2: { value: '房间设施需要维修' },
      thing3: { value: '工单处理' },
      thing5: { value: '珠海鹏瑞店-101' },
      thing6: { value: '待接单' },
      thing12: { value: '维修工单' }, // 新发现的必需字段
      phrase13: { value: '紧急' },
      time5: { value: '2025-06-24 11:30' }, // 简化时间格式
      phone_number15: { value: '13800138000' }
    };

    console.log('📱 发送终极完整模板消息...');
    console.log('数据:', JSON.stringify(ultimateData, null, 2));
    
    const result = await wechatService.sendTemplateMessage(
      'opN8Q5wPFuAQeuqaPfykeMxhiGCo',
      'XXouyrYizQG3L57gJYM44xx257tkhIIYCZo59M87f2o',
      ultimateData,
      'http://8.138.197.23:3000/guest-service/feedback'
    );
    
    console.log('发送结果:', JSON.stringify(result, null, 2));
    
    if (result.success) {
      console.log('🎉 微信工单提醒发送成功！');
      console.log(`消息ID: ${result.msgid}`);
      console.log('✅ 请检查你的微信是否收到工单消息！');
      
      // 创建最终的微信服务更新脚本
      console.log('\n🔧 创建微信服务更新脚本...');
      await createWechatServiceUpdate();
      return true;
    } else {
      console.log('❌ 发送失败:', result.error);
      
      // 如果还有缺失的字段，再尝试添加更多可能的字段
      const extendedData = {
        ...ultimateData,
        thing1: { value: '新工单' },
        thing4: { value: '系统通知' },
        thing7: { value: '处理中' },
        thing8: { value: '富米酒店' },
        thing9: { value: '客房服务' },
        thing10: { value: '设施维修' },
        thing11: { value: '待确认' },
        character_string14: { value: 'SYSTEM' },
        number16: { value: '1' }
      };
      
      console.log('\n🔄 尝试扩展字段...');
      const extendedResult = await wechatService.sendTemplateMessage(
        'opN8Q5wPFuAQeuqaPfykeMxhiGCo',
        'XXouyrYizQG3L57gJYM44xx257tkhIIYCZo59M87f2o',
        extendedData,
        'http://8.138.197.23:3000'
      );
      
      console.log('扩展结果:', JSON.stringify(extendedResult, null, 2));
      return extendedResult.success;
    }
    
  } catch (error) {
    console.error('❌ 测试失败:', error.message);
    return false;
  }
}

async function createWechatServiceUpdate() {
  const updateScript = `#!/usr/bin/env node

// 更新 services/wechatService.js 中的 sendNewFeedbackNotification 方法

const fs = require('fs');

console.log('🔧 更新微信服务模板格式...');

// 正确的模板数据格式
const correctTemplateCode = \`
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
    value: \\\`\\\${feedbackData.storeName || '门店'}-\\\${feedbackData.roomNumber || '房间号'}\\\`
  },
  thing6: {
    value: '待接单'
  },
  thing12: {
    value: '维修工单'
  },
  phrase13: {
    value: '紧急'
  },
  time5: {
    value: new Date().toISOString().slice(0, 16).replace('T', ' ')
  },
  phone_number15: {
    value: feedbackData.user_phone || feedbackData.phone || '13800138000'
  }
};
\`;

console.log('✅ 正确的模板格式代码已生成');
console.log('📝 请替换 services/wechatService.js 第 134-150 行左右的 templateData 部分');
console.log('');
console.log(correctTemplateCode);
`;

  fs.writeFileSync('update-wechat-service.js', updateScript);
  console.log('✅ 微信服务更新脚本已创建: update-wechat-service.js');
}

if (require.main === module) {
  ultimateWechatTest().then(success => {
    if (success) {
      console.log('\n🎉 微信工单提醒系统配置成功！');
      console.log('🔥 现在用户提交反馈后，你的微信会收到工单提醒！');
      console.log('📱 请检查你的微信消息！');
    } else {
      console.log('\n⚠️ 需要检查模板ID是否正确或联系微信开发者');
    }
  });
}

module.exports = ultimateWechatTest; 