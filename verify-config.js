const axios = require('axios');

// 检查环境变量并测试工单发送
async function testConfig() {
  console.log('🔍 验证配置...');
  
  // 检查环境变量
  const requiredVars = [
    'WECHAT_APP_ID',
    'WECHAT_APP_SECRET', 
    'WECHAT_TEMPLATE_FEEDBACK',
    'WECHAT_ADMIN_OPENIDS',
    'WECHAT_NOTIFICATION_ENABLED'
  ];
  
  let allSet = true;
  for (const varName of requiredVars) {
    if (!process.env[varName]) {
      console.log(`❌ 缺少环境变量: ${varName}`);
      allSet = false;
    } else {
      console.log(`✅ ${varName}: ${process.env[varName]}`);
    }
  }
  
  if (!allSet) {
    console.log('🔧 请运行: node init-env-config.js');
    return;
  }
  
  // 测试微信API
  try {
    const tokenResponse = await axios.get('https://api.weixin.qq.com/cgi-bin/token', {
      params: {
        grant_type: 'client_credential',
        appid: process.env.WECHAT_APP_ID,
        secret: process.env.WECHAT_APP_SECRET
      }
    });
    
    if (tokenResponse.data.access_token) {
      console.log('✅ 微信API连接成功');
      
      // 发送测试工单
      const testData = {
        character_string1: { value: `CONFIG${Date.now()}` },
        thing5: { value: '配置验证测试' },
        thing2: { value: '环境变量配置验证' },
        thing6: { value: '系统管理员' }
      };
      
      const sendResponse = await axios.post(
        `https://api.weixin.qq.com/cgi-bin/message/template/send?access_token=${tokenResponse.data.access_token}`,
        {
          touser: process.env.WECHAT_ADMIN_OPENIDS,
          template_id: process.env.WECHAT_TEMPLATE_FEEDBACK,
          data: testData
        }
      );
      
      if (sendResponse.data.errcode === 0) {
        console.log(`🎉 配置验证成功！消息ID: ${sendResponse.data.msgid}`);
        console.log('📱 请检查微信是否收到配置验证消息');
      } else {
        console.log(`❌ 发送失败: ${sendResponse.data.errmsg}`);
      }
    }
  } catch (error) {
    console.log(`❌ 测试失败: ${error.message}`);
  }
}

testConfig();