const axios = require('axios');

async function testWechatOnAliyun() {
  console.log('🧪 阿里云服务器微信工单提醒测试...\n');
  
  // 您提供的微信配置
  const config = {
    appId: 'wx87977770524c8d03',
    appSecret: '70d73693489452131628943278c02fa8',
    templateId: 'wBArlOcFWkvvdgYJVZworyFy4tylnLEyKfOBKjjNS1Q',
    adminOpenIds: ['opN8Q5wPFuAQeuqaPfykeMxhiGCo', 'opN8Q5_BzQt-7Muy-jtsUjpd-JSc'],
    serverUrl: 'http://8.138.197.23:3000'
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
    const results = [];
    for (let i = 0; i < config.adminOpenIds.length; i++) {
      const openId = config.adminOpenIds[i];
      console.log(`\n📨 发送给管理员 ${i + 1}: ${openId}`);
      
      const messagePayload = {
        touser: openId,
        template_id: config.templateId,
        url: `${config.serverUrl}/guest-service/feedback`,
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
          results.push({ openId, success: true, msgid: sendResponse.data.msgid });
        } else {
          console.log(`❌ 发送失败: ${sendResponse.data.errmsg} (错误码: ${sendResponse.data.errcode})`);
          results.push({ openId, success: false, error: sendResponse.data.errmsg });
        }
        
        // 等待1秒再发送下一条
        if (i < config.adminOpenIds.length - 1) {
          await new Promise(resolve => setTimeout(resolve, 1000));
        }
        
      } catch (sendError) {
        console.log(`❌ 发送异常: ${sendError.message}`);
        results.push({ openId, success: false, error: sendError.message });
      }
    }
    
    // 3. 测试系统集成
    console.log('\n🔧 3. 测试系统集成...');
    try {
      const testResponse = await axios.get(`${config.serverUrl}/api/test`, {
        timeout: 5000
      });
      console.log('✅ 系统API响应正常');
    } catch (apiError) {
      console.log('⚠️ 系统API测试失败，但不影响微信功能');
    }
    
    // 4. 输出测试结果
    console.log('\n📊 测试结果汇总:');
    console.log('='.repeat(50));
    const successCount = results.filter(r => r.success).length;
    console.log(`✅ 成功发送: ${successCount}/${results.length}`);
    console.log(`❌ 发送失败: ${results.length - successCount}/${results.length}`);
    
    results.forEach((result, index) => {
      const status = result.success ? '✅' : '❌';
      const detail = result.success ? `消息ID: ${result.msgid}` : `错误: ${result.error}`;
      console.log(`  ${status} 管理员${index + 1}: ${detail}`);
    });
    
    console.log('\n🎯 配置验证:');
    console.log('='.repeat(50));
    console.log(`AppID: ${config.appId}`);
    console.log(`模板ID: ${config.templateId}`);
    console.log(`服务器: ${config.serverUrl}`);
    console.log(`管理员数量: ${config.adminOpenIds.length}`);
    
    if (successCount > 0) {
      console.log('\n🎉 微信工单提醒功能配置成功！');
      console.log('\n📋 功能说明:');
      console.log('- 用户扫码提交反馈时会自动发送微信通知');
      console.log('- 通知会发送给所有配置的管理员');
      console.log('- 通知包含工单号、门店、原因、负责人信息');
      console.log('- 点击通知可直接跳转到反馈管理页面');
    } else {
      console.log('\n❌ 微信工单提醒功能配置失败');
      console.log('请检查微信公众号配置和网络连接');
    }
    
  } catch (error) {
    console.error('\n❌ 测试失败:', error.message);
    
    if (error.response) {
      console.error('响应数据:', error.response.data);
    }
    
    console.log('\n💡 可能的解决方案:');
    console.log('1. 检查微信公众号AppID和AppSecret');
    console.log('2. 确认模板ID是否正确');
    console.log('3. 验证OpenID是否有效');
    console.log('4. 检查服务器网络连接');
  }
}

// 如果直接运行此脚本
if (require.main === module) {
  testWechatOnAliyun();
}

module.exports = testWechatOnAliyun;
