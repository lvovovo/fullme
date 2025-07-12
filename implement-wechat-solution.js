const fs = require('fs');
const path = require('path');
const readline = require('readline');
const { query } = require('./config/database');

// 创建命令行输入接口
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

// Promise化的问答函数
function askQuestion(question) {
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      resolve(answer.trim());
    });
  });
}

async function implementWechatSolution() {
  console.log('🚀 微信工单推送 - 永久解决方案实施');
  console.log('='.repeat(50));
  console.log('这个脚本将帮助您配置真实的微信公众号推送功能');
  console.log();

  try {
    // 1. 检查当前配置
    console.log('📋 1. 检查当前配置状态...');
    
    const currentConfig = {
      appId: process.env.WECHAT_APP_ID,
      appSecret: process.env.WECHAT_APP_SECRET,
      templateId: process.env.WECHAT_TEMPLATE_FEEDBACK,
      enabled: process.env.WECHAT_NOTIFICATION_ENABLED,
      baseUrl: process.env.BASE_URL
    };

    console.log('当前环境变量配置:');
    console.log(`   AppID: ${currentConfig.appId || '未配置'}`);
    console.log(`   AppSecret: ${currentConfig.appSecret ? '已配置' : '未配置'}`);
    console.log(`   模板ID: ${currentConfig.templateId || '未配置'}`);
    console.log(`   推送启用: ${currentConfig.enabled || '未配置'}`);
    console.log(`   基础URL: ${currentConfig.baseUrl || '未配置'}`);
    console.log();

    // 2. 引导用户配置
    console.log('🔧 2. 开始配置微信公众号信息...');
    console.log('请准备以下信息:');
    console.log('   - 微信公众号 AppID');
    console.log('   - 微信公众号 AppSecret');
    console.log('   - 模板消息ID');
    console.log('   - 管理员微信OpenID');
    console.log();

    const proceed = await askQuestion('是否现在开始配置？(y/n): ');
    if (proceed.toLowerCase() !== 'y') {
      console.log('配置已取消。');
      rl.close();
      return;
    }

    // 3. 收集配置信息
    console.log('\n📝 3. 请输入配置信息:');
    
    const config = {};
    
    config.appId = await askQuestion('请输入微信公众号 AppID: ');
    if (!config.appId) {
      console.log('❌ AppID 不能为空');
      rl.close();
      return;
    }

    config.appSecret = await askQuestion('请输入微信公众号 AppSecret: ');
    if (!config.appSecret) {
      console.log('❌ AppSecret 不能为空');
      rl.close();
      return;
    }

    config.templateId = await askQuestion('请输入模板消息ID: ');
    if (!config.templateId) {
      console.log('❌ 模板ID 不能为空');
      rl.close();
      return;
    }

    config.adminOpenId = await askQuestion('请输入管理员微信OpenID: ');
    if (!config.adminOpenId) {
      console.log('❌ 管理员OpenID 不能为空');
      rl.close();
      return;
    }

    config.adminName = await askQuestion('请输入管理员姓名 (默认: 系统管理员): ') || '系统管理员';
    config.adminPhone = await askQuestion('请输入管理员手机号 (默认: 13800138000): ') || '13800138000';

    // 4. 创建环境变量文件
    console.log('\n⚙️ 4. 创建环境变量配置...');
    
    const envContent = `# 微信公众号配置 - 由实施脚本生成
WECHAT_APP_ID=${config.appId}
WECHAT_APP_SECRET=${config.appSecret}
WECHAT_TOKEN=fumi_wechat_token_2024
WECHAT_ENCODING_AES_KEY=

# 微信推送配置
WECHAT_NOTIFICATION_ENABLED=true
WECHAT_TEMPLATE_FEEDBACK=${config.templateId}
WECHAT_ADMIN_OPENIDS=${config.adminOpenId}

# 基础URL配置
BASE_URL=https://fumi-service-2025.loca.lt

# 其他配置
NODE_ENV=production
SESSION_SECRET=fumi-guest-service-secret-key-2024
`;

    // 保存到 .env 文件
    fs.writeFileSync(path.join(__dirname, '.env'), envContent);
    console.log('✅ 环境变量配置已保存到 .env 文件');

    // 5. 更新数据库权限表
    console.log('\n📊 5. 更新数据库权限表...');
    
    try {
      // 检查管理员是否已存在
      const existingAdmin = await query(
        'SELECT * FROM wechat_permissions WHERE openid = ?',
        [config.adminOpenId]
      );

      if (existingAdmin && existingAdmin.length > 0) {
        console.log('⚠️ 管理员已存在，更新信息...');
        await query(
          'UPDATE wechat_permissions SET real_name = ?, phone = ?, status = "approved" WHERE openid = ?',
          [config.adminName, config.adminPhone, config.adminOpenId]
        );
      } else {
        console.log('➕ 添加新管理员...');
        await query(
          'INSERT INTO wechat_permissions (openid, store_id, real_name, phone, status, approved_by) VALUES (?, ?, ?, ?, "approved", "system")',
          [config.adminOpenId, 4, config.adminName, config.adminPhone]
        );
      }
      
      console.log('✅ 管理员权限配置完成');
    } catch (dbError) {
      console.error('❌ 数据库操作失败:', dbError.message);
    }

    // 6. 测试微信API连接
    console.log('\n🧪 6. 测试微信API连接...');
    
    // 临时设置环境变量进行测试
    process.env.WECHAT_APP_ID = config.appId;
    process.env.WECHAT_APP_SECRET = config.appSecret;
    process.env.WECHAT_TEMPLATE_FEEDBACK = config.templateId;
    process.env.WECHAT_NOTIFICATION_ENABLED = 'true';
    process.env.WECHAT_ADMIN_OPENIDS = config.adminOpenId;

    try {
      const wechatService = require('./services/wechatService');
      
      // 测试获取Access Token
      console.log('   测试获取Access Token...');
      const testResult = await wechatService.sendNewFeedbackNotification({
        id: 'TEST_' + Date.now(),
        storeId: 4,
        storeName: '珠海海印店',
        roomNumber: '4444',
        content: '这是配置测试消息，请忽略。',
        contact: config.adminPhone
      });

      if (testResult.success) {
        console.log('✅ 微信API测试成功！');
        console.log('✅ 管理员应该已收到测试消息');
      } else {
        console.log('⚠️ 微信API测试失败，但配置已保存');
        console.log('   错误信息:', testResult.error);
        console.log('   请检查AppID、AppSecret和模板ID是否正确');
      }
    } catch (testError) {
      console.log('⚠️ 微信API测试出现异常:', testError.message);
      console.log('   配置已保存，请手动验证');
    }

    // 7. 生成验证脚本
    console.log('\n📋 7. 生成验证和测试脚本...');
    
    const verifyScript = `// 微信配置验证脚本
const wechatService = require('./services/wechatService');

async function verifyWechatConfig() {
  console.log('🔍 验证微信配置...');
  
  const testData = {
    id: 'VERIFY_' + Date.now(),
    storeId: 4,
    storeName: '珠海海印店',
    roomNumber: '4444',
    content: '这是验证配置的测试消息，配置成功！',
    contact: '${config.adminPhone}'
  };

  try {
    const result = await wechatService.sendNewFeedbackNotification(testData);
    
    if (result.success) {
      console.log('✅ 验证成功！微信推送正常工作');
      console.log('✅ 管理员应该收到了测试工单');
    } else {
      console.log('❌ 验证失败:', result.error);
    }
  } catch (error) {
    console.log('❌ 验证出错:', error.message);
  }
}

verifyWechatConfig().catch(console.error);
`;

    fs.writeFileSync(path.join(__dirname, 'verify-wechat.js'), verifyScript);
    console.log('✅ 验证脚本已生成: verify-wechat.js');

    // 8. 提供下一步指导
    console.log('\n🎉 8. 配置完成！');
    console.log('='.repeat(50));
    console.log('✅ 微信公众号配置已完成');
    console.log('✅ 环境变量已保存到 .env 文件');
    console.log('✅ 管理员权限已添加到数据库');
    console.log('✅ 验证脚本已生成');
    console.log();
    console.log('📋 下一步操作:');
    console.log('1. 重启服务器以加载新配置:');
    console.log('   taskkill /F /IM node.exe');
    console.log('   node app.js');
    console.log();
    console.log('2. 运行验证脚本测试配置:');
    console.log('   node verify-wechat.js');
    console.log();
    console.log('3. 提交测试反馈验证完整流程:');
    console.log('   访问: http://localhost:3000/public/feedback/store-4/room-4444');
    console.log();
    console.log('🎯 预期效果:');
    console.log('   - 用户提交反馈后，管理员微信立即收到工单通知');
    console.log('   - 工单格式: 珠海海印店-4444');
    console.log('   - 点击链接可直接处理工单');

  } catch (error) {
    console.error('❌ 配置过程出错:', error.message);
  } finally {
    rl.close();
  }
}

// 如果直接运行此脚本
if (require.main === module) {
  implementWechatSolution().catch(console.error);
}

module.exports = { implementWechatSolution }; 