const axios = require('axios');

const config = {
  appId: 'wx87977770524c8d03',
  appSecret: '8197cb9a017a5b0d0991c61b4ddca599',
  templateId: 'ifyRATy7cfxAPOv2_OpgjLNe_iVowhFVY7Zfz7CLsc0',
  openId: 'opN8Q5_BzQt-7Muy-jtsUjpd-JSc'
};

async function sendVerificationMessage() {
  console.log('🔍 发送验证消息确认推送是否正常...');
  console.log('如果您收到这条消息，说明推送功能正常工作！');
  
  try {
    // 获取Access Token
    const tokenResponse = await axios.get(`https://api.weixin.qq.com/cgi-bin/token?grant_type=client_credential&appid=${config.appId}&secret=${config.appSecret}`);
    const accessToken = tokenResponse.data.access_token;
    
    // 发送一条特殊的验证消息
    const url = `https://api.weixin.qq.com/cgi-bin/message/template/send?access_token=${accessToken}`;
    
    const message = {
      touser: config.openId,
      template_id: config.templateId,
      data: {
        thing1: { value: '🔔 推送测试验证' },
        character_string2: { value: '999' },
        time35: { value: new Date().toLocaleString('zh-CN') },
        thing4: { value: '系统验证' },
        thing5: { value: '富米酒店' },
        thing9: { value: '❗❗如果您看到这条消息，说明推送功能正常！请回复确认❗❗' }
      }
    };
    
    const response = await axios.post(url, message);
    
    if (response.data.errcode === 0) {
      console.log('✅ 验证消息发送成功!');
      console.log(`📨 消息ID: ${response.data.msgid}`);
      console.log('\n🔔 请立即查看您的微信：');
      console.log('1. 打开微信');
      console.log('2. 查看聊天列表');
      console.log('3. 寻找您的公众号推送消息');
      console.log('4. 应该能看到"推送测试验证"的消息');
      console.log('\n💡 如果您看到了这条验证消息，说明之前的10条消息也应该已经发送成功！');
    } else {
      console.log('❌ 验证消息发送失败:', response.data.errmsg);
    }
    
  } catch (error) {
    console.error('💥 验证过程出错:', error.message);
  }
}

sendVerificationMessage(); 