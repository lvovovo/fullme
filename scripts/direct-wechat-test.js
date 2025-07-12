// 直接微信推送测试 - 绕过权限查询
process.env.WECHAT_APP_ID = "wx87977770524c8d03";
process.env.WECHAT_APP_SECRET = "8197cb9a017a5b0d0991c61b4ddca599";
process.env.WECHAT_TOKEN = "zhhyzs582";
process.env.WECHAT_TEMPLATE_FEEDBACK = "ifyRATy7cfxAPOv2_OpgjLNe_iVowhFVY7Zfz7CLsc0";
process.env.WECHAT_ADMIN_OPENIDS = "opN8Q5_BzQt-7Muy-jtsUjpd-JSc";
process.env.WECHAT_NOTIFICATION_ENABLED = "true";

const wechatService = require('../services/wechatService');

async function directWechatTest() {
  console.log('🎯 直接微信推送测试');
  console.log('=====================================');
  
  try {
    console.log('🔑 获取 Access Token...');
    const token = await wechatService.getAccessToken();
    console.log('   ✅ 成功!', token.substring(0, 20) + '...');
    
    console.log('');
    console.log('📨 直接发送模板消息...');
    
    // 准备模板数据 - 使用正确的参数名称
    const templateData = {
      thing1: { value: '客房反馈通知', color: '#173177' },
      character_string2: { value: '富米酒店总店-TEST房间', color: '#173177' },
      phone_number3: { value: '13800138888', color: '#173177' },
      time4: { value: new Date().toLocaleString('zh-CN'), color: '#173177' },
      thing5: { value: '🧪 这是微信推送测试消息！请立即查看处理。', color: '#173177' }
    };
    
    console.log('   📋 模板参数:', JSON.stringify(templateData, null, 2));
    
    // 直接调用发送方法
    const result = await wechatService.sendTemplateMessage(
      process.env.WECHAT_ADMIN_OPENIDS,
      process.env.WECHAT_TEMPLATE_FEEDBACK, 
      templateData,
      'http://localhost:3000'
    );
    
    console.log('   推送结果:', result.success ? '✅ 成功' : '❌ 失败');
    
    if (result.success) {
      console.log('   📱 消息ID:', result.messageId || '无');
      console.log('');
      console.log('🎉 测试成功！请立即检查您的微信！');
      console.log('=====================================');
      console.log('📱 您应该收到一条"客房反馈通知"消息');
      console.log('💬 消息内容包含测试信息');
      console.log('🕐 发送时间:', new Date().toLocaleString('zh-CN'));
      console.log('');
      console.log('✨ 现在可以测试完整流程:');
      console.log('   1. 在浏览器访问: http://localhost:3000/feedback/ROOM001');
      console.log('   2. 提交真实反馈');
      console.log('   3. 检查微信是否收到新的通知');
      
    } else {
      console.log('   ❌ 失败原因:', result.error || '未知错误');
      console.log('');
      console.log('🔧 可能的问题:');
      console.log('   1. OpenID 不正确或用户未关注公众号');
      console.log('   2. 模板消息ID错误');
      console.log('   3. 模板参数格式不匹配');
    }
    
  } catch (error) {
    console.error('❌ 测试失败:', error.message);
  }
}

directWechatTest(); 