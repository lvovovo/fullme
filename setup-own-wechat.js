const fs = require('fs');
const path = require('path');

/**
 * 自己公众号配置工具
 * 替换现有的满房宝公众号配置
 */

console.log('📱 自己公众号配置工具');
console.log('='.repeat(50));

// 备份当前配置
function backupCurrentConfig() {
  const envPath = path.join(__dirname, '.env');
  const backupPath = path.join(__dirname, '.env.backup');
  
  if (fs.existsSync(envPath)) {
    fs.copyFileSync(envPath, backupPath);
    console.log('✅ 已备份当前配置到 .env.backup');
  }
}

// 更新配置文件
function updateWechatConfig(appId, appSecret, token, encodingAESKey, templateId, openId) {
  const envPath = path.join(__dirname, '.env');
  
  try {
    // 读取现有配置
    let content = fs.readFileSync(envPath, 'utf8');
    
    // 更新微信相关配置
    content = updateEnvValue(content, 'WECHAT_APP_ID', appId);
    content = updateEnvValue(content, 'WECHAT_APP_SECRET', appSecret);
    content = updateEnvValue(content, 'WECHAT_TOKEN', token);
    content = updateEnvValue(content, 'WECHAT_ENCODING_AES_KEY', encodingAESKey);
    content = updateEnvValue(content, 'WECHAT_TEMPLATE_FEEDBACK', templateId);
    content = updateEnvValue(content, 'WECHAT_ADMIN_OPENIDS', openId);
    
    // 确保推送启用
    content = updateEnvValue(content, 'WECHAT_NOTIFICATION_ENABLED', 'true');
    
    // 写入文件
    fs.writeFileSync(envPath, content);
    
    console.log('✅ 配置文件更新成功！');
    return true;
  } catch (error) {
    console.error('❌ 配置更新失败:', error.message);
    return false;
  }
}

// 更新环境变量值
function updateEnvValue(content, key, value) {
  const regex = new RegExp(`^${key}=.*$`, 'm');
  const newLine = `${key}=${value}`;
  
  if (regex.test(content)) {
    return content.replace(regex, newLine);
  } else {
    return content + `\n${newLine}`;
  }
}

// 验证配置格式
function validateConfig(appId, appSecret, token, encodingAESKey, templateId, openId) {
  const errors = [];
  
  if (!appId || appId.length < 10) {
    errors.push('AppID格式不正确（应该是18位字符）');
  }
  
  if (!appSecret || appSecret.length !== 32) {
    errors.push('AppSecret格式不正确（应该是32位字符）');
  }
  
  if (!token || token.length < 3) {
    errors.push('Token不能少于3个字符');
  }
  
  if (!encodingAESKey || encodingAESKey.length !== 43) {
    errors.push('EncodingAESKey格式不正确（应该是43位字符）');
  }
  
  if (!templateId || templateId.length < 20) {
    errors.push('模板ID格式不正确');
  }
  
  if (!openId || openId.length < 20) {
    errors.push('OpenID格式不正确');
  }
  
  return errors;
}

// 创建测试脚本
function createTestScript(appId) {
  const testContent = `require('dotenv').config();
const wechatService = require('./services/wechatService');

async function testOwnWechat() {
  console.log('🧪 测试您自己的公众号配置...');
  console.log('AppID:', process.env.WECHAT_APP_ID);
  
  try {
    const result = await wechatService.sendFeedbackNotification({
      roomNumber: '测试房间',
      content: '这是来自您自己公众号的测试消息',
      contact: '测试联系方式',
      storeName: '您的酒店名称'
    });
    
    console.log('📱 测试结果:', result.success ? '✅ 成功' : '❌ 失败');
    if (result.results) {
      result.results.forEach(r => {
        console.log(\`推送到 \${r.openId.slice(0,8)}...: \${r.success ? '✅' : '❌'}\`);
        if (!r.success) console.log('错误:', r.error);
      });
    }
    
    if (result.success) {
      console.log('🎉 恭喜！您的公众号配置成功！');
      console.log('📱 请检查您的微信是否收到测试消息');
    }
  } catch (error) {
    console.error('💥 测试失败:', error.message);
  }
}

testOwnWechat();`;

  fs.writeFileSync(path.join(__dirname, 'test-own-wechat.js'), testContent);
  console.log('✅ 已创建测试脚本 test-own-wechat.js');
}

// 显示配置向导
function showGuide() {
  console.log('\n📖 配置步骤：');
  console.log('1. 登录您的公众号后台：https://mp.weixin.qq.com');
  console.log('2. 获取基本配置信息（AppID、AppSecret等）');
  console.log('3. 申请模板消息，获取模板ID');
  console.log('4. 获取您自己的OpenID');
  console.log('5. 运行配置命令');
  console.log('\n💡 详细教程请查看：自己公众号配置指南.md');
  console.log('\n⚡ 配置命令格式：');
  console.log('node setup-own-wechat.js <AppID> <AppSecret> <Token> <EncodingAESKey> <模板ID> <您的OpenID>');
  console.log('\n📝 示例：');
  console.log('node setup-own-wechat.js wx1234567890abcdef abcdef1234567890abcdef1234567890 mytoken123 ABCdef123456789ABCdef123456789ABCdef123456789 AbCdEfGhIjKlMnOpQrStUvWxYz1234567890 opABC123_defGHIjklMNOpqrSTUvwXyz');
}

// 显示配置对比
function showConfigComparison() {
  console.log('\n📊 配置对比：');
  console.log('┌─────────────────┬──────────────────────┬──────────────────────┐');
  console.log('│     配置项      │      当前配置        │      您的配置        │');
  console.log('├─────────────────┼──────────────────────┼──────────────────────┤');
  console.log('│ 公众号名称      │       满房宝         │     您的公众号       │');
  console.log('│ 消息来源        │     第三方公众号     │     您的专属品牌     │');
  console.log('│ 自定义程度      │        受限          │      完全自定义      │');
  console.log('│ 安全性          │        一般          │        更高          │');
  console.log('│ 专业性          │        一般          │        更专业        │');
  console.log('└─────────────────┴──────────────────────┴──────────────────────┘');
}

// 命令行参数处理
const args = process.argv.slice(2);

if (args.length === 0) {
  showGuide();
  showConfigComparison();
} else if (args.length === 6) {
  const [appId, appSecret, token, encodingAESKey, templateId, openId] = args;
  
  console.log('🔍 验证配置参数...');
  const errors = validateConfig(appId, appSecret, token, encodingAESKey, templateId, openId);
  
  if (errors.length > 0) {
    console.log('❌ 配置验证失败：');
    errors.forEach(error => console.log(`   • ${error}`));
    console.log('\n💡 请检查参数格式是否正确');
    process.exit(1);
  }
  
  console.log('✅ 参数验证通过！');
  
  // 备份并更新配置
  backupCurrentConfig();
  
  if (updateWechatConfig(appId, appSecret, token, encodingAESKey, templateId, openId)) {
    console.log('\n🎉 配置替换成功！');
    console.log('📝 配置摘要：');
    console.log(`   AppID: ${appId}`);
    console.log(`   Token: ${token}`);
    console.log(`   模板ID: ${templateId}`);
    console.log(`   OpenID: ${openId.slice(0,8)}...`);
    
    createTestScript(appId);
    
    console.log('\n🧪 下一步：运行测试');
    console.log('node test-own-wechat.js');
    console.log('\n📱 如果测试成功，您将收到来自您自己公众号的推送消息！');
  }
} else {
  console.log('❌ 参数数量不正确！');
  console.log('需要6个参数：AppID AppSecret Token EncodingAESKey 模板ID OpenID');
  showGuide();
} 