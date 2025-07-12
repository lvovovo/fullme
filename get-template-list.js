const axios = require('axios');

console.log('🔍 获取微信公众号模板列表');
console.log('='.repeat(50));

// 微信配置
const wechatConfig = {
  appId: 'wx87977770524c8d03',
  appSecret: '70d73693489452131628943278c02fa8'
};

async function getAccessToken() {
  try {
    console.log('📱 获取微信Access Token...');
    const response = await axios.get('https://api.weixin.qq.com/cgi-bin/token', {
      params: {
        grant_type: 'client_credential',
        appid: wechatConfig.appId,
        secret: wechatConfig.appSecret
      }
    });

    if (response.data.access_token) {
      console.log(`✅ Access Token获取成功: ${response.data.access_token.substr(0, 20)}...`);
      return response.data.access_token;
    } else {
      throw new Error(response.data.errmsg || '获取Token失败');
    }
  } catch (error) {
    console.error('❌ 获取Access Token失败:', error.message);
    throw error;
  }
}

async function getTemplateList() {
  try {
    const accessToken = await getAccessToken();

    console.log('\n📋 获取模板消息列表...');
    const response = await axios.get(
      `https://api.weixin.qq.com/cgi-bin/template/get_all_private_template?access_token=${accessToken}`
    );

    console.log('\n📄 模板列表响应:');
    console.log(JSON.stringify(response.data, null, 2));

    if (response.data.errcode === 0 || response.data.template_list) {
      console.log('\n✅ 模板列表获取成功:');
      console.log('=' .repeat(50));
      
      const templates = response.data.template_list || [];
      
      if (templates.length === 0) {
        console.log('⚠️ 当前没有可用的模板消息');
        console.log('');
        console.log('💡 请在微信公众平台添加模板消息:');
        console.log('   1. 登录微信公众平台');
        console.log('   2. 功能 -> 模板消息');
        console.log('   3. 添加功能插件');
        console.log('   4. 选择合适的模板');
      } else {
        templates.forEach((template, index) => {
          console.log(`${index + 1}. 模板ID: ${template.template_id}`);
          console.log(`   标题: ${template.title}`);
          console.log(`   主要行业: ${template.primary_industry}`);
          console.log(`   副行业: ${template.deputy_industry}`);
          console.log(`   内容: ${template.content}`);
          console.log(`   示例: ${template.example}`);
          console.log('-'.repeat(50));
        });
        
        console.log('\n🎯 建议使用的模板:');
        const feedbackTemplate = templates.find(t => 
          t.title.includes('反馈') || 
          t.title.includes('投诉') || 
          t.title.includes('建议') ||
          t.content.includes('反馈') ||
          t.content.includes('投诉')
        );
        
        if (feedbackTemplate) {
          console.log(`✅ 推荐模板ID: ${feedbackTemplate.template_id}`);
          console.log(`   标题: ${feedbackTemplate.title}`);
        }
      }
    } else {
      console.log('❌ 获取模板列表失败');
      console.log(`错误码: ${response.data.errcode}`);
      console.log(`错误信息: ${response.data.errmsg}`);
    }

  } catch (error) {
    console.error('❌ 获取模板列表失败:', error.message);
    if (error.response) {
      console.error('响应数据:', error.response.data);
    }
  }
}

// 同时发送一个简单的文本消息测试
async function sendSimpleMessage() {
  try {
    const accessToken = await getAccessToken();
    const xukaimingOpenid = 'opN8Q5wPFuAQeuqaPfykeMxhiGCo';

    console.log('\n📱 尝试发送客服消息测试...');
    
    const messageData = {
      touser: xukaimingOpenid,
      msgtype: 'text',
      text: {
        content: '🔔 测试消息：许勋翔，您好！这是微信通知功能测试。如果您收到这条消息，说明系统正常工作。'
      }
    };

    const response = await axios.post(
      `https://api.weixin.qq.com/cgi-bin/message/custom/send?access_token=${accessToken}`,
      messageData
    );

    console.log('客服消息发送结果:', response.data);

    if (response.data.errcode === 0) {
      console.log('✅ 客服消息发送成功！');
    } else {
      console.log('❌ 客服消息发送失败');
      console.log(`错误码: ${response.data.errcode}`);
      console.log(`错误信息: ${response.data.errmsg}`);
    }

  } catch (error) {
    console.error('❌ 客服消息发送失败:', error.message);
  }
}

async function main() {
  await getTemplateList();
  await sendSimpleMessage();
}

main(); 