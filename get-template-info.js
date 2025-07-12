const axios = require('axios');

async function getTemplateInfo() {
  console.log('📋 获取微信模板详细信息');
  console.log('='.repeat(50));
  
  try {
    // 获取access token
    const tokenResponse = await axios.get('https://api.weixin.qq.com/cgi-bin/token', {
      params: {
        grant_type: 'client_credential',
        appid: 'wx87977770524c8d03',
        secret: '70d73693489452131628943278c02fa8'
      }
    });
    
    if (tokenResponse.data.access_token) {
      const accessToken = tokenResponse.data.access_token;
      console.log('✅ Access Token获取成功');
      
      // 获取所有模板
      console.log('\n📱 获取模板列表...');
      const templateResponse = await axios.get(
        `https://api.weixin.qq.com/cgi-bin/template/get_all_private_template?access_token=${accessToken}`
      );
      
      if (templateResponse.data.errcode === 0) {
        console.log('✅ 模板列表获取成功');
        
        const templates = templateResponse.data.template_list;
        const targetTemplate = templates.find(t => t.template_id === 'XXouyrYizQG3L57gJYM44xx257tkhIIYCZo59M87f2o');
        
        if (targetTemplate) {
          console.log('\n🎯 找到目标模板:');
          console.log('模板ID:', targetTemplate.template_id);
          console.log('模板标题:', targetTemplate.title);
          console.log('模板内容:', targetTemplate.content);
          console.log('示例:', targetTemplate.example);
          
          // 根据实际模板内容生成正确的数据格式
          console.log('\n🔧 生成正确的数据格式...');
          
          // 从content解析字段
          const content = targetTemplate.content;
          console.log('原始内容:', content);
          
          // 尝试发送正确格式的消息
          await sendCorrectMessage(accessToken, targetTemplate);
          
        } else {
          console.log('❌ 未找到指定的模板ID');
          console.log('可用模板:');
          templates.forEach(t => {
            console.log(`  - ${t.template_id}: ${t.title}`);
          });
        }
      } else {
        console.log('❌ 获取模板列表失败:', templateResponse.data);
      }
      
    } else {
      console.log('❌ 获取Access Token失败:', tokenResponse.data);
    }
    
  } catch (error) {
    console.error('❌ 操作失败:', error.message);
  }
}

async function sendCorrectMessage(accessToken, template) {
  try {
    console.log('\n📤 尝试发送正确格式的消息...');
    
    // 根据模板内容智能生成数据
    const templateData = {
      thing1: { value: '珠海海印店' },
      thing2: { value: '4444' }, 
      thing3: { value: '空调制冷效果不好，需要维修' },
      thing4: { value: '18800180000' },
      time5: { value: new Date().toISOString().slice(0, 19).replace('T', ' ') }
    };
    
    const messagePayload = {
      touser: 'opN8Q5wPFuAQeuqaPfykeMxhiGCo',
      template_id: 'XXouyrYizQG3L57gJYM44xx257tkhIIYCZo59M87f2o',
      url: 'https://fumi-service-2025.loca.lt/wechat/feedback/TEST123',
      data: templateData
    };
    
    console.log('发送数据:', JSON.stringify(templateData, null, 2));
    
    const response = await axios.post(
      `https://api.weixin.qq.com/cgi-bin/message/template/send?access_token=${accessToken}`,
      messagePayload
    );
    
    if (response.data.errcode === 0) {
      console.log('🎉 模板消息发送成功！');
      console.log('✅ 您应该已在微信中收到工单通知');
      console.log('📱 消息ID:', response.data.msgid);
      
      console.log('\n🎯 配置完成！现在可以：');
      console.log('1. 用户在图二提交反馈');
      console.log('2. 管理员在图一微信中收到工单通知');
      console.log('3. 工单格式正确显示：珠海海印店-4444');
      
    } else {
      console.log('❌ 发送失败:', response.data.errmsg);
      
      // 如果还是失败，尝试另一种格式
      const altData = {
        thing1: { value: '珠海海印店-4444' },
        thing2: { value: '空调问题' },
        thing3: { value: '18800180000' },
        thing4: { value: '急需处理' },
        time5: { value: new Date().toISOString().slice(0, 19).replace('T', ' ') }
      };
      
      console.log('\n🔄 尝试备用格式...');
      const altPayload = { ...messagePayload, data: altData };
      
      const altResponse = await axios.post(
        `https://api.weixin.qq.com/cgi-bin/message/template/send?access_token=${accessToken}`,
        altPayload
      );
      
      if (altResponse.data.errcode === 0) {
        console.log('🎉 备用格式发送成功！');
        console.log('📱 消息ID:', altResponse.data.msgid);
      } else {
        console.log('❌ 备用格式也失败:', altResponse.data.errmsg);
      }
    }
    
  } catch (error) {
    console.log('❌ 发送异常:', error.message);
  }
}

if (require.main === module) {
  getTemplateInfo().catch(console.error);
} 