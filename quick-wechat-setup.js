const readline = require('readline');
const fs = require('fs');
const path = require('path');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function askQuestion(question) {
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      resolve(answer.trim());
    });
  });
}

async function quickWechatSetup() {
  console.log('🚀 快速配置真实微信公众号推送');
  console.log('='.repeat(50));
  console.log('目标：实现图一中的微信工单通知功能');
  console.log();
  
  console.log('📋 您需要以下信息 (从微信公众平台获取):');
  console.log('   1. AppID - 在 mp.weixin.qq.com → 开发 → 基本配置');
  console.log('   2. AppSecret - 在基本配置页面点击查看/重置');
  console.log('   3. 模板ID - 在功能 → 模板消息 中申请');
  console.log('   4. 管理员微信OpenID - 管理员关注公众号后获取');
  console.log();

  // 检查是否已有配置
  if (fs.existsSync('.env')) {
    console.log('⚠️ 发现已有 .env 配置文件');
    const replace = await askQuestion('是否要重新配置？(y/n): ');
    if (replace.toLowerCase() !== 'y') {
      console.log('配置取消');
      rl.close();
      return;
    }
  }

  console.log('📝 请输入微信公众号配置信息:');
  console.log();

  // 收集配置信息
  const config = {};
  
  config.appId = await askQuestion('🔑 微信公众号 AppID: ');
  if (!config.appId) {
    console.log('❌ AppID 不能为空');
    rl.close();
    return;
  }

  config.appSecret = await askQuestion('🔐 微信公众号 AppSecret: ');
  if (!config.appSecret) {
    console.log('❌ AppSecret 不能为空');
    rl.close();
    return;
  }

  config.templateId = await askQuestion('📧 模板消息ID: ');
  if (!config.templateId) {
    console.log('❌ 模板ID 不能为空');
    rl.close();
    return;
  }

  config.adminOpenId = await askQuestion('👤 管理员微信OpenID: ');
  if (!config.adminOpenId) {
    console.log('❌ 管理员OpenID 不能为空');
    rl.close();
    return;
  }

  // 创建环境变量配置
  console.log('\n⚙️ 生成配置文件...');
  
  const envContent = `# 微信公众号真实推送配置
WECHAT_APP_ID=${config.appId}
WECHAT_APP_SECRET=${config.appSecret}
WECHAT_TOKEN=fumi_wechat_token_2024
WECHAT_ENCODING_AES_KEY=

# 微信推送功能启用
WECHAT_NOTIFICATION_ENABLED=true
WECHAT_TEMPLATE_FEEDBACK=${config.templateId}
WECHAT_ADMIN_OPENIDS=${config.adminOpenId}

# 系统配置
BASE_URL=https://fumi-service-2025.loca.lt
NODE_ENV=production
SESSION_SECRET=fumi-guest-service-secret-key-2024
`;

  fs.writeFileSync('.env', envContent);
  console.log('✅ 配置文件已生成');

  // 更新数据库权限
  console.log('\n📊 更新数据库权限...');
  try {
    const { query } = require('./config/database');
    
    // 检查管理员是否存在
    const existing = await query('SELECT * FROM wechat_permissions WHERE openid = ?', [config.adminOpenId]);
    
    if (existing && existing.length > 0) {
      await query('UPDATE wechat_permissions SET status = "approved" WHERE openid = ?', [config.adminOpenId]);
      console.log('✅ 管理员权限已更新');
    } else {
      await query(
        'INSERT INTO wechat_permissions (openid, store_id, real_name, phone, status, approved_by) VALUES (?, ?, ?, ?, "approved", "system")',
        [config.adminOpenId, 4, '系统管理员', '13800138000']
      );
      console.log('✅ 管理员权限已添加');
    }
  } catch (dbError) {
    console.log('⚠️ 数据库操作失败:', dbError.message);
  }

  // 测试微信API
  console.log('\n🧪 测试微信API连接...');
  
  // 设置环境变量
  process.env.WECHAT_APP_ID = config.appId;
  process.env.WECHAT_APP_SECRET = config.appSecret;
  process.env.WECHAT_TEMPLATE_FEEDBACK = config.templateId;
  process.env.WECHAT_NOTIFICATION_ENABLED = 'true';
  process.env.WECHAT_ADMIN_OPENIDS = config.adminOpenId;

  try {
    // 重新加载wechat服务
    delete require.cache[require.resolve('./services/wechatService')];
    const wechatService = require('./services/wechatService');
    
    const testResult = await wechatService.sendNewFeedbackNotification({
      id: 'TEST_' + Date.now(),
      storeId: 4,
      storeName: '珠海海印店',
      roomNumber: '4444',
      content: '这是配置测试消息 - 如果您收到此消息说明配置成功！',
      contact: '18800180000'
    });

    if (testResult.success) {
      console.log('🎉 测试成功！您应该已在微信中收到测试工单！');
      console.log('✅ 真实微信推送功能已启用');
    } else {
      console.log('❌ 测试失败:', testResult.error);
      console.log('请检查配置信息是否正确');
    }

  } catch (error) {
    console.log('❌ 测试过程出错:', error.message);
  }

  console.log('\n🎯 配置完成！');
  console.log('='.repeat(50));
  console.log('✅ 真实微信推送已启用');
  console.log('✅ 用户提交反馈后，管理员将在微信中收到工单通知');
  console.log('');
  console.log('📋 下一步：');
  console.log('1. 重启服务器: taskkill /F /IM node.exe 然后 node app.js');
  console.log('2. 测试反馈: 访问 http://localhost:3000/public/feedback/store-4/room-4444');
  console.log('3. 检查微信: 管理员微信应该收到工单通知');

  rl.close();
}

if (require.main === module) {
  quickWechatSetup().catch(console.error);
} 