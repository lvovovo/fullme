const axios = require('axios');

async function testWechatNotification() {
  console.log('🧪 测试微信工单提醒功能...\n');
  
  // 您提供的微信配置
  const config = {
    appId: 'wx87977770524c8d03',
    appSecret: '70d73693489452131628943278c02fa8',
    templateId: 'wBArlOcFWkvvdgYJVZworyFy4tylnLEyKfOBKjjNS1Q',
    adminOpenIds: ['opN8Q5wPFuAQeuqaPfykeMxhiGCo', 'opN8Q5_BzQt-7Muy-jtsUjpd-JSc']
  };
  
  try {
    // 1. 获取Access Token
    console.log('🔑 1. 获取微信Access Token...');
    const tokenResponse = await axios.get(`https://api.weixin.qq.com/cgi-bin/token`, {
      params: {
        grant_type: 'client_credential',
        appid: config.appId,
        secret: config.appSecret
      },
      timeout: 10000
    });
    
    if (tokenResponse.data.errcode) {
      throw new Error(`获取Token失败: ${tokenResponse.data.errmsg}`);
    }
    
    const accessToken = tokenResponse.data.access_token;
    console.log('✅ Access Token获取成功');
    
    // 2. 发送测试工单通知
    console.log('\n📱 2. 发送测试工单通知...');
    
    // 使用您提供的模板格式
    const templateData = {
      character_string1: { value: `FB${Date.now()}` }, // 工单号
      thing5: { value: '珠海海印店-1001' }, // 投诉门店
      thing2: { value: '空调制冷效果不好，需要维修' }, // 投诉原因
      thing6: { value: '系统管理员' } // 负责人
    };
    
    console.log('📋 模板数据:', JSON.stringify(templateData, null, 2));
    
    // 向每个管理员发送通知
    for (let i = 0; i < config.adminOpenIds.length; i++) {
      const openId = config.adminOpenIds[i];
      console.log(`\n📨 发送给管理员 ${i + 1}: ${openId}`);
      
      const messagePayload = {
        touser: openId,
        template_id: config.templateId,
        url: 'https://fumi-service-2025.loca.lt/guest-service/feedback',
        data: templateData
      };
      
      try {
        const sendResponse = await axios.post(
          `https://api.weixin.qq.com/cgi-bin/message/template/send?access_token=${accessToken}`,
          messagePayload,
          {
            timeout: 10000,
            headers: {
              'Content-Type': 'application/json'
            }
          }
        );
        
        if (sendResponse.data.errcode === 0) {
          console.log(`✅ 发送成功! 消息ID: ${sendResponse.data.msgid}`);
        } else {
          console.log(`❌ 发送失败: ${sendResponse.data.errmsg} (错误码: ${sendResponse.data.errcode})`);
        }
        
        // 等待1秒再发送下一条
        if (i < config.adminOpenIds.length - 1) {
          await new Promise(resolve => setTimeout(resolve, 1000));
        }
        
      } catch (sendError) {
        console.log(`❌ 发送异常: ${sendError.message}`);
      }
    }
    
    console.log('\n✅ 测试完成！');
    console.log('\n📋 配置总结:');
    console.log('='.repeat(50));
    console.log(`AppID: ${config.appId}`);
    console.log(`模板ID: ${config.templateId}`);
    console.log(`管理员数量: ${config.adminOpenIds.length}`);
    console.log(`服务器URL: https://fumi-service-2025.loca.lt/wechat`);
    console.log('='.repeat(50));
    
    console.log('\n🔧 下一步操作:');
    console.log('1. 检查您的微信是否收到工单通知');
    console.log('2. 如果收到通知，说明配置成功');
    console.log('3. 现在用户扫码提交反馈时会自动发送通知');
    console.log('4. 通知会发送给配置的所有管理员OpenID');
    
  } catch (error) {
    console.error('❌ 测试失败:', error.message);
    
    if (error.response) {
      console.error('响应数据:', error.response.data);
    }
  }
}

testWechatNotification();
