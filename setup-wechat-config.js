#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { query } = require('./config/database');

console.log('🔧 配置微信公众号工单提醒系统...\n');

// 用户提供的微信配置信息
const wechatConfig = {
  appId: 'wx87977770524c8d03',
  appSecret: '70d73693489452131628943278c02fa8',
  token: 'zhhyzs582',
  encodingAESKey: 'C0IvbOaNK22lshQ1vOpxXnbeJZdCP00W1KEjDc4ziog',
  serverUrl: 'https://fumi-service-2025.loca.lt/wechat',
  templateId: 'XXouyrYizQG3L57gJYM44xx257tkhIIYCZo59M87f2o',
  adminOpenId: 'opN8Q5wPFuAQeuqaPfykeMxhiGCo'
};

async function setupWechatConfig() {
  try {
    console.log('📋 微信配置信息:');
    console.log(`AppID: ${wechatConfig.appId}`);
    console.log(`Token: ${wechatConfig.token}`);
    console.log(`服务器URL: ${wechatConfig.serverUrl}`);
    console.log(`模板ID: ${wechatConfig.templateId}`);
    console.log(`管理员OpenID: ${wechatConfig.adminOpenId}\n`);

    // 1. 创建/更新 .env 文件
    console.log('🔑 创建环境变量配置...');
    const envContent = `# 微信公众号配置
WECHAT_APP_ID=${wechatConfig.appId}
WECHAT_APP_SECRET=${wechatConfig.appSecret}
WECHAT_TOKEN=${wechatConfig.token}
WECHAT_ENCODING_AES_KEY=${wechatConfig.encodingAESKey}
WECHAT_SERVER_URL=${wechatConfig.serverUrl}

# 微信模板消息ID配置
WECHAT_TEMPLATE_NEW_FEEDBACK=${wechatConfig.templateId}
WECHAT_TEMPLATE_FEEDBACK=${wechatConfig.templateId}
WECHAT_TEMPLATE_PROGRESS_UPDATE=${wechatConfig.templateId}
WECHAT_TEMPLATE_COMPLETION=${wechatConfig.templateId}
WECHAT_TEMPLATE_PERMISSION_REQUEST=${wechatConfig.templateId}
WECHAT_TEMPLATE_PERMISSION_RESULT=${wechatConfig.templateId}

# 微信推送配置
WECHAT_NOTIFICATION_ENABLED=true
WECHAT_ADMIN_OPENIDS=${wechatConfig.adminOpenId}
WECHAT_PERMISSION_ENABLED=true
WECHAT_AUTO_APPROVE=false

# 服务器配置
BASE_URL=http://8.138.197.23:3000
PORT=3000
NODE_ENV=production

# 数据库配置
DB_TYPE=sqlite
`;

    fs.writeFileSync('.env', envContent);
    console.log('✅ .env 文件创建成功');

    // 2. 创建优化的微信配置文件
    console.log('\n📱 更新微信配置文件...');
    const configContent = `/**
 * 微信公众号配置 - 已配置完成
 */

module.exports = {
  // 微信公众号基本配置
  appId: '${wechatConfig.appId}',
  appSecret: '${wechatConfig.appSecret}',
  token: '${wechatConfig.token}',
  encodingAESKey: '${wechatConfig.encodingAESKey}',
  
  // 服务器配置
  serverUrl: '${wechatConfig.serverUrl}',
  
  // 模板消息ID配置
  templates: {
    // 统一使用同一个模板ID
    newFeedback: '${wechatConfig.templateId}',
    progressUpdate: '${wechatConfig.templateId}',
    completion: '${wechatConfig.templateId}',
    permissionRequest: '${wechatConfig.templateId}',
    permissionResult: '${wechatConfig.templateId}',
    feedbackNotice: '${wechatConfig.templateId}',
  },
  
  // 消息推送配置
  notification: {
    // 接收消息的超级管理员微信openid列表
    adminOpenIds: ['${wechatConfig.adminOpenId}'],
    
    // 启用推送
    enabled: true,
    
    // 权限管理配置
    permissions: {
      enabled: true,
      autoApprove: false,
    }
  },
  
  // API配置
  api: {
    timeout: 30000,
    retry: 3,
  },
  
  // 微信网页配置
  web: {
    authDomain: 'http://8.138.197.23:3000',
    oauth: {
      redirectUri: 'http://8.138.197.23:3000/wechat/callback',
      scope: 'snsapi_userinfo',
    }
  }
};`;

    fs.writeFileSync('config/wechat.js', configContent);
    console.log('✅ 微信配置文件更新成功');

    // 3. 设置数据库中的微信权限
    console.log('\n🗄️ 配置微信权限数据...');
    
    // 检查wechat_permissions表是否存在
    try {
      await query("CREATE TABLE IF NOT EXISTS wechat_permissions (id INTEGER PRIMARY KEY AUTOINCREMENT, openid TEXT NOT NULL, real_name TEXT, phone TEXT, store_id INTEGER, status TEXT DEFAULT 'approved', created_at DATETIME DEFAULT CURRENT_TIMESTAMP, updated_at DATETIME DEFAULT CURRENT_TIMESTAMP)");
      
      // 插入管理员权限
      await query(`
        INSERT OR REPLACE INTO wechat_permissions 
        (openid, real_name, phone, store_id, status, created_at, updated_at) 
        VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
      `, [wechatConfig.adminOpenId, '系统管理员', '', 0, 'approved']);
      
      console.log('✅ 微信权限配置完成');
    } catch (error) {
      console.log('⚠️ 微信权限配置失败:', error.message);
    }

    // 4. 创建微信测试脚本
    console.log('\n🧪 创建微信测试脚本...');
    const testScript = `#!/usr/bin/env node

const WechatService = require('./services/wechatService');
const wechatService = new WechatService();

async function testWechatNotification() {
  console.log('🧪 测试微信工单提醒...');
  
  try {
    // 测试数据
    const testFeedback = {
      id: 1,
      content: '测试工单内容：房间设施需要维修',
      phone: '13800138000',
      storeId: 1,
      storeName: '珠海鹏瑞店',
      roomNumber: '101',
      user_phone: '13800138000',
      feedback_content: '测试工单内容：房间设施需要维修'
    };
    
    console.log('📱 发送测试工单通知...');
    const result = await wechatService.sendNewFeedbackNotification(testFeedback);
    
    if (result.success) {
      console.log('✅ 微信工单提醒测试成功！');
      console.log(\`通知已发送给 \${result.receiverCount} 个用户\`);
    } else {
      console.log('❌ 微信工单提醒测试失败:', result.error || result.message);
    }
    
  } catch (error) {
    console.error('❌ 测试失败:', error.message);
  }
}

if (require.main === module) {
  testWechatNotification();
}

module.exports = testWechatNotification;`;

    fs.writeFileSync('test-wechat-notification.js', testScript);
    console.log('✅ 测试脚本创建成功');

    console.log('\n🎉 微信公众号工单提醒系统配置完成！');
    console.log('\n📋 配置摘要:');
    console.log(`✅ AppID: ${wechatConfig.appId}`);
    console.log(`✅ 模板ID: ${wechatConfig.templateId}`);
    console.log(`✅ 管理员OpenID: ${wechatConfig.adminOpenId}`);
    console.log(`✅ 服务器URL: ${wechatConfig.serverUrl}`);
    console.log(`✅ 微信推送: 已启用`);
    
    console.log('\n🚀 接下来的步骤:');
    console.log('1. 重启服务器应用');
    console.log('2. 运行测试脚本验证配置');
    console.log('3. 用户提交反馈后即可收到微信工单提醒');

  } catch (error) {
    console.error('❌ 配置过程中出错:', error.message);
  }
}

if (require.main === module) {
  setupWechatConfig();
}

module.exports = setupWechatConfig; 