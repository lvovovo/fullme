require('dotenv').config();

async function verifyOpenID(testOpenId) {
  console.log('🔍 验证OpenID:', testOpenId);
  
  try {
    const wechatService = require('./services/wechatService');
    
    // 获取access token测试
    const token = await wechatService.getAccessToken();
    console.log('✅ Access Token获取成功');
    
    // 测试推送到指定OpenID
    const result = await wechatService.sendTemplateMessage(
      testOpenId,
      process.env.WECHAT_TEMPLATE_FEEDBACK_NOTICE,
      {
        thing1: { value: 'OpenID验证测试', color: '#173177' },
        character_string2: { value: '验证房间', color: '#173177' },
        time35: { value: new Date().toLocaleString('zh-CN'), color: '#173177' },
        thing4: { value: '系统验证联系方式', color: '#173177' },
        thing5: { value: '富米酒店OpenID验证', color: '#173177' },
        thing9: { value: '如果您收到此消息，说明OpenID正确', color: '#173177' }
      },
      ''
    );
    
    console.log('\n📱 推送结果:');
    console.log('成功状态:', result.success);
    console.log('消息ID:', result.msgid);
    
    if (result.success) {
      console.log('\n✅ OpenID验证成功！');
      console.log('🎯 如果您的微信收到了"OpenID验证测试"消息，说明配置正确');
      console.log('❌ 如果没收到，说明这个OpenID不是您的真实OpenID');
    } else {
      console.log('\n❌ OpenID验证失败:', result.error);
      console.log('🔧 请重新获取您的真实OpenID');
    }
    
  } catch (error) {
    console.log('💥 验证出错:', error.message);
  }
}

// 检查命令行参数
const args = process.argv.slice(2);
if (args[0]) {
  verifyOpenID(args[0]);
} else {
  console.log('🎯 OpenID验证工具');
  console.log('用法: node verify-openid.js <要验证的OpenID>');
  console.log('\n当前配置的OpenID:');
  
  // 显示当前配置
  const fs = require('fs');
  try {
    require('dotenv').config();
    const currentIds = process.env.WECHAT_ADMIN_OPENIDS || '';
    if (currentIds) {
      currentIds.split(',').forEach((id, index) => {
        console.log(`${index + 1}. ${id.trim()}`);
      });
      console.log(`\n💡 验证示例: node verify-openid.js ${currentIds.split(',')[0].trim()}`);
    } else {
      console.log('❌ 未配置任何OpenID');
    }
  } catch (e) {
    console.log('❌ 无法读取配置');
  }
} 