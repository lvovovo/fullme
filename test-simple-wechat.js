require('dotenv').config();

// 直接测试微信通知
const axios = require('axios');

async function testWechatNotification() {
  try {
    console.log('🧪 直接测试微信模板消息...');
    
    // 获取access_token
    const tokenResponse = await axios.get('https://api.weixin.qq.com/cgi-bin/token', {
      params: {
        grant_type: 'client_credential',
        appid: process.env.WECHAT_APP_ID,
        secret: process.env.WECHAT_APP_SECRET
      }
    });

    if (tokenResponse.data.errcode) {
      throw new Error('获取access_token失败: ' + tokenResponse.data.errmsg);
    }

    const accessToken = tokenResponse.data.access_token;
    console.log('✅ Access Token获取成功');

    // 发送模板消息
    const templateData = {
      touser: 'opN8Q5wPFuAQeuqaPfykeMxhiGCo',
      template_id: 'wBArlOcFWkvvdgYJVZworyFy4tylnLEyKfOBKjjNS1Q',
      url: 'http://8.138.197.23:3000/wechat/feedback-detail/999?openid=opN8Q5wPFuAQeuqaPfykeMxhiGCo',
      data: {
        character_string1: {
          value: '13800138000', // 联系方式
          color: '#173177'
        },
        thing5: {
          value: '测试酒店-1001', // 投诉门店
          color: '#173177'
        },
        thing2: {
          value: '测试新格式微信通知', // 投诉原因
          color: '#666666'
        },
        thing6: {
          value: '未接单', // 订单状态
          color: '#FF8C00'
        }
      }
    };

    console.log('📤 发送模板消息...');

    const result = await axios.post(`https://api.weixin.qq.com/cgi-bin/message/template/send?access_token=${accessToken}`, templateData);
    
    console.log('✅ 发送结果:', result.data);
  } catch (error) {
    console.error('❌ 测试失败:', error.message);
  }
}

testWechatNotification();
