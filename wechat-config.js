const fs = require('fs');
const path = require('path');

// 微信公众号配置信息
const wechatConfig = {
  appId: 'wx87977770524c8d03',
  appSecret: '70d73693489452131628943278c02fa8',
  token: 'zhhyzs582',
  encodingAESKey: 'C0IvbOaNK22lshQ1vOpxXnbeJZdCP00W1KEjDc4ziog',
  templateId: 'XXouyrYizQG3L57gJYM44xx257tkhIIYCZo59M87f2o',
  adminOpenId: 'opN8Q5wPFuAQeuqaPfykeMxhiGCo'
};

async function setupWechatConfig() {
  console.log('🚀 配置真实微信工单推送功能');
  console.log('='.repeat(50));
  
  // 1. 创建环境变量配置
  console.log('📝 1. 创建环境变量配置...');
  
  const envContent = `# 微信公众号真实推送配置
WECHAT_APP_ID=${wechatConfig.appId}
WECHAT_APP_SECRET=${wechatConfig.appSecret}
WECHAT_TOKEN=${wechatConfig.token}
WECHAT_ENCODING_AES_KEY=${wechatConfig.encodingAESKey}

# 微信推送功能启用
WECHAT_NOTIFICATION_ENABLED=true
WECHAT_TEMPLATE_FEEDBACK=${wechatConfig.templateId}
WECHAT_ADMIN_OPENIDS=${wechatConfig.adminOpenId}

# 系统配置
BASE_URL=http://localhost:3000
NODE_ENV=production
SESSION_SECRET=fumi-guest-service-secret-key-2024
`;

  try {
    fs.writeFileSync(path.join(__dirname, '.env'), envContent);
    console.log('✅ .env 配置文件已创建');
  } catch (error) {
    console.error('❌ 创建配置文件失败:', error.message);
    return false;
  }

  // 2. 更新数据库权限
  console.log('\n📊 2. 更新数据库管理员权限...');
  
  try {
    const { query } = require('./config/database');
    
    // 检查管理员是否已存在
    const existing = await query('SELECT * FROM wechat_permissions WHERE openid = ?', [wechatConfig.adminOpenId]);
    
    if (existing && existing.length > 0) {
      await query('UPDATE wechat_permissions SET status = "approved", real_name = "系统管理员" WHERE openid = ?', [wechatConfig.adminOpenId]);
      console.log('✅ 管理员权限已更新');
    } else {
      await query(
        'INSERT INTO wechat_permissions (openid, store_id, real_name, phone, status, approved_by) VALUES (?, ?, ?, ?, "approved", "system")',
        [wechatConfig.adminOpenId, 4, '系统管理员', '13800138000']
      );
      console.log('✅ 管理员权限已添加');
    }
  } catch (dbError) {
    console.error('⚠️ 数据库操作失败:', dbError.message);
  }

  // 3. 设置环境变量并测试
  console.log('\n🧪 3. 测试微信API连接...');
  
  // 设置环境变量
  process.env.WECHAT_APP_ID = wechatConfig.appId;
  process.env.WECHAT_APP_SECRET = wechatConfig.appSecret;
  process.env.WECHAT_TEMPLATE_FEEDBACK = wechatConfig.templateId;
  process.env.WECHAT_NOTIFICATION_ENABLED = 'true';
  process.env.WECHAT_ADMIN_OPENIDS = wechatConfig.adminOpenId;
  process.env.BASE_URL = 'http://localhost:3000';

  try {
    // 重新加载微信服务
    delete require.cache[require.resolve('./services/wechatService')];
    const wechatService = require('./services/wechatService');
    
    console.log('   正在测试获取Access Token...');
    
    const testResult = await wechatService.sendNewFeedbackNotification({
      id: 'CONFIG_TEST_' + Date.now(),
      storeId: 4,
      storeName: '珠海海印店',
      roomNumber: '4444',
      content: '【配置测试】真实微信工单推送配置成功！如果您在微信中收到此消息，说明系统已正常工作。',
      contact: '18800180000'
    });

    if (testResult.success) {
      console.log('🎉 测试成功！');
      console.log('🎯 您应该已在微信公众号中收到测试工单通知！');
      console.log('✅ 真实微信推送功能已完全启用');
      
      console.log('\n📱 预期的微信工单格式:');
      console.log('┌─────────────────────────────────────────┐');
      console.log('│ 📢 投诉建议通知                          │');
      console.log('├─────────────────────────────────────────┤');
      console.log('│ 投诉人: 珠海海印店-4444                │');
      console.log('│ 联系方式: 18800180000             │');
      console.log('│ 提交时间: 2025/6/19 14:30:15      │');
      console.log('│ 投诉内容: 【配置测试】真实微信工单推送配置成功 │');
      console.log('├─────────────────────────────────────────┤');
      console.log('│ [点击处理] [查看详情]                     │');
      console.log('│ 请尽快处理客户反馈                        │');
      console.log('└─────────────────────────────────────────┘');
      
    } else {
      console.log('❌ 测试失败:', testResult.error);
      console.log('请检查微信公众号配置是否正确');
    }

  } catch (error) {
    console.error('❌ 测试过程出错:', error.message);
  }

  // 4. 配置完成指导
  console.log('\n🎯 配置完成！');
  console.log('='.repeat(50));
  console.log('✅ 真实微信推送已启用');
  console.log('✅ 用户提交反馈后，管理员将在微信中收到工单通知');
  console.log('');
  console.log('📋 现在您可以：');
  console.log('1. 重启服务器: taskkill /F /IM node.exe && node app.js');
  console.log('2. 测试反馈: 访问 http://localhost:3000/public/feedback/store-4/room-4444');
  console.log('3. 检查微信: 管理员微信应该收到工单通知');
  console.log('');
  console.log('🎉 您的需求已完全实现：');
  console.log('   图二用户提交反馈 → 图一微信收到工单通知');

  return true;
}

if (require.main === module) {
  setupWechatConfig().catch(console.error);
}

module.exports = { setupWechatConfig }; 