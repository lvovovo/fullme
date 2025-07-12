const fs = require('fs');
const path = require('path');

/**
 * 初始化环境变量配置
 * 解决环境变量丢失问题，确保微信工单功能正常
 */
function initEnvConfig() {
  console.log('🔧 初始化环境变量配置');
  console.log('='.repeat(60));
  console.log('🎯 目标：解决环境变量丢失导致的工单接收问题');
  console.log('='.repeat(60));

  // 1. 创建 .env 文件
  const envContent = `# 微信公众号配置 - 用户工单接收功能
WECHAT_APP_ID=wx87977770524c8d03
WECHAT_APP_SECRET=70d73693489452131628943278c02fa8
WECHAT_TOKEN=zhhyzs582
WECHAT_ENCODING_AES_KEY=C0IvbOaNK22lshQ1vOpxXnbeJZdCP00W1KEjDc4ziog

# 微信模板配置 - 用户提供的工单投诉通知模板
WECHAT_TEMPLATE_FEEDBACK=wBArlOcFWkvvdgYJVZworyFy4tylnLEyKfOBKjjNS1Q
WECHAT_TEMPLATE_NEW_FEEDBACK=wBArlOcFWkvvdgYJVZworyFy4tylnLEyKfOBKjjNS1Q

# 推送配置
WECHAT_NOTIFICATION_ENABLED=true
WECHAT_ADMIN_OPENIDS=opN8Q5_BzQt-7Muy-jtsUjpd-JSc

# 系统配置
BASE_URL=http://localhost:3000
NODE_ENV=development
PORT=3000
SESSION_SECRET=fumi-guest-service-secret-key-2024

# 数据库配置
DB_TYPE=sqlite
DB_PATH=./data/fumi.db`;

  try {
    // 创建 .env 文件
    fs.writeFileSync('.env', envContent);
    console.log('✅ .env 文件已创建');
  } catch (error) {
    console.log('⚠️ .env 文件创建失败，使用备用方法');
  }

  // 2. 设置当前会话环境变量
  process.env.WECHAT_APP_ID = 'wx87977770524c8d03';
  process.env.WECHAT_APP_SECRET = '70d73693489452131628943278c02fa8';
  process.env.WECHAT_TOKEN = 'zhhyzs582';
  process.env.WECHAT_TEMPLATE_FEEDBACK = 'wBArlOcFWkvvdgYJVZworyFy4tylnLEyKfOBKjjNS1Q';
  process.env.WECHAT_TEMPLATE_NEW_FEEDBACK = 'wBArlOcFWkvvdgYJVZworyFy4tylnLEyKfOBKjjNS1Q';
  process.env.WECHAT_ADMIN_OPENIDS = 'opN8Q5_BzQt-7Muy-jtsUjpd-JSc';
  process.env.WECHAT_NOTIFICATION_ENABLED = 'true';
  process.env.BASE_URL = 'http://localhost:3000';

  console.log('✅ 当前会话环境变量已设置');

  // 3. 创建配置验证脚本
  const configTestScript = `const axios = require('axios');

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
      console.log(\`❌ 缺少环境变量: \${varName}\`);
      allSet = false;
    } else {
      console.log(\`✅ \${varName}: \${process.env[varName]}\`);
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
        character_string1: { value: \`CONFIG\${Date.now()}\` },
        thing5: { value: '配置验证测试' },
        thing2: { value: '环境变量配置验证' },
        thing6: { value: '系统管理员' }
      };
      
      const sendResponse = await axios.post(
        \`https://api.weixin.qq.com/cgi-bin/message/template/send?access_token=\${tokenResponse.data.access_token}\`,
        {
          touser: process.env.WECHAT_ADMIN_OPENIDS,
          template_id: process.env.WECHAT_TEMPLATE_FEEDBACK,
          data: testData
        }
      );
      
      if (sendResponse.data.errcode === 0) {
        console.log(\`🎉 配置验证成功！消息ID: \${sendResponse.data.msgid}\`);
        console.log('📱 请检查微信是否收到配置验证消息');
      } else {
        console.log(\`❌ 发送失败: \${sendResponse.data.errmsg}\`);
      }
    }
  } catch (error) {
    console.log(\`❌ 测试失败: \${error.message}\`);
  }
}

testConfig();`;

  fs.writeFileSync('verify-config.js', configTestScript);
  console.log('✅ 配置验证脚本已创建');

  // 4. 创建启动脚本
  const startupScript = `#!/bin/bash
# 启动脚本 - 确保环境变量正确加载

echo "🚀 启动富米内部系统"
echo "🔧 初始化环境配置..."

# 初始化环境变量
node init-env-config.js

echo "✅ 环境配置完成"
echo "🎯 启动应用..."

# 启动应用
npm run dev`;

  fs.writeFileSync('startup.sh', startupScript);
  console.log('✅ 启动脚本已创建');

  // 5. 创建 Windows 启动脚本
  const windowsStartupScript = `@echo off
echo 🚀 启动富米内部系统
echo 🔧 初始化环境配置...

REM 初始化环境变量
node init-env-config.js

echo ✅ 环境配置完成
echo 🎯 启动应用...

REM 启动应用
npm run dev`;

  fs.writeFileSync('startup.bat', windowsStartupScript);
  console.log('✅ Windows启动脚本已创建');

  // 6. 验证配置
  console.log('\n🔍 验证当前配置...');
  console.log(`AppID: ${process.env.WECHAT_APP_ID}`);
  console.log(`模板ID: ${process.env.WECHAT_TEMPLATE_FEEDBACK}`);
  console.log(`管理员OpenID: ${process.env.WECHAT_ADMIN_OPENIDS}`);
  console.log(`推送启用: ${process.env.WECHAT_NOTIFICATION_ENABLED}`);

  console.log('\n🎯 解决方案总结');
  console.log('='.repeat(60));
  console.log('✅ 问题根源：环境变量没有持久化保存');
  console.log('✅ 解决方法：创建.env文件和配置脚本');
  console.log('');
  console.log('🔧 使用方法：');
  console.log('1. 运行：node init-env-config.js （每次启动前）');
  console.log('2. 或使用：./startup.bat （Windows）');
  console.log('3. 验证：node verify-config.js');
  console.log('');
  console.log('📱 现在可以测试工单接收功能了！');
}

// 运行初始化
if (require.main === module) {
  initEnvConfig();
  
  // 立即验证
  setTimeout(() => {
    console.log('\n🔍 立即验证配置...');
    require('./verify-config.js');
  }, 1000);
}

module.exports = initEnvConfig; 