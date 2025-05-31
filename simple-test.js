const axios = require('axios');

const config = {
  appId: 'wx87977770524c8d03',
  appSecret: '8197cb9a017a5b0d0991c61b4ddca599',
  templateId: 'ifyRATy7cfxAPOv2_OpgjLNe_iVowhFVY7Zfz7CLsc0',
  openId: 'opN8Q5_BzQt-7Muy-jtsUjpd-JSc'
};

async function sendSimpleTest() {
  console.log('🧪 发送简单测试消息...');
  
  try {
    // 获取Access Token
    const tokenResponse = await axios.get(`https://api.weixin.qq.com/cgi-bin/token?grant_type=client_credential&appid=${config.appId}&secret=${config.appSecret}`);
    const accessToken = tokenResponse.data.access_token;
    console.log('✅ Access Token获取成功');
    
    // 发送最简单的消息，避免特殊字符
    const url = `https://api.weixin.qq.com/cgi-bin/message/template/send?access_token=${accessToken}`;
    
    const message = {
      touser: config.openId,
      template_id: config.templateId,
      data: {
        thing1: { value: '客房反馈' },
        character_string2: { value: '101' },
        time35: { value: new Date().toLocaleString('zh-CN') },
        thing4: { value: '13800138001' },
        thing5: { value: '富米酒店' },
        thing9: { value: '这是一条简单的测试消息' }
      }
    };
    
    console.log('📤 正在发送消息...');
    const response = await axios.post(url, message);
    
    console.log('📨 微信API响应:', JSON.stringify(response.data, null, 2));
    
    if (response.data.errcode === 0) {
      console.log('✅ 简单测试消息发送成功!');
      console.log(`📨 消息ID: ${response.data.msgid}`);
      console.log('\n📱 请现在立即查看您的微信！');
      console.log('如果您收到了这条简单消息，我们就知道推送功能是正常的。');
    } else {
      console.log('❌ 发送失败:', response.data.errmsg);
      console.log('错误代码:', response.data.errcode);
    }
    
  } catch (error) {
    console.error('💥 错误详情:', error.response?.data || error.message);
  }
}

sendSimpleTest(); 