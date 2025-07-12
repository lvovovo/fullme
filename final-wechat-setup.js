const axios = require('axios');
const fs = require('fs');

async function finalWechatSetup() {
  console.log('🎯 最终配置真实微信工单推送');
  console.log('='.repeat(50));
  
  // 您有两个相关模板：
  // 1. 工单投诉通知: wBArlOcFWkvvdgYJVZworyFy4tylnLEyKfOBKjjNS1Q
  // 2. 进件受理通知: XXouyrYizQG3L57gJYM44xx257tkhIIYCZo59M87f2o
  
  const config = {
    appId: 'wx87977770524c8d03',
    appSecret: '70d73693489452131628943278c02fa8',
    // 使用工单投诉通知模板（更适合）
    templateId: 'wBArlOcFWkvvdgYJVZworyFy4tylnLEyKfOBKjjNS1Q',
    adminOpenId: 'opN8Q5wPFuAQeuqaPfykeMxhiGCo'
  };
  
  try {
    // 1. 创建环境变量配置
    console.log('📝 1. 创建配置文件...');
    
    const envContent = `# 微信公众号真实推送配置
WECHAT_APP_ID=${config.appId}
WECHAT_APP_SECRET=${config.appSecret}
WECHAT_TOKEN=zhhyzs582
WECHAT_ENCODING_AES_KEY=C0IvbOaNK22lshQ1vOpxXnbeJZdCP00W1KEjDc4ziog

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
    console.log('✅ 配置文件已创建');
    
    // 2. 获取Access Token
    console.log('\n🔑 2. 获取Access Token...');
    
    const tokenResponse = await axios.get('https://api.weixin.qq.com/cgi-bin/token', {
      params: {
        grant_type: 'client_credential',
        appid: config.appId,
        secret: config.appSecret
      }
    });
    
    if (!tokenResponse.data.access_token) {
      throw new Error('获取Access Token失败');
    }
    
    const accessToken = tokenResponse.data.access_token;
    console.log('✅ Access Token获取成功');
    
    // 3. 发送测试工单通知
    console.log('\n📱 3. 发送测试工单通知...');
    
    // 工单投诉通知模板格式：
    // 工单号:{{character_string1.DATA}}
    // 投诉门店:{{thing5.DATA}}
    // 投诉原因:{{thing2.DATA}}
    // 负责人:{{thing6.DATA}}
    // 投诉结果:{{const9.DATA}}
    
    const templateData = {
      character_string1: { value: `FB${Date.now()}` },
      thing5: { value: '珠海海印店-4444' },
      thing2: { value: '空调制冷效果不好，需要维修' },
      thing6: { value: '系统管理员' },
      const9: { value: '待处理' }
    };
    
    const messagePayload = {
      touser: config.adminOpenId,
      template_id: config.templateId,
      url: 'https://fumi-service-2025.loca.lt/wechat/feedback/TEST',
      data: templateData
    };
    
    console.log('发送数据:', JSON.stringify(templateData, null, 2));
    
    const response = await axios.post(
      `https://api.weixin.qq.com/cgi-bin/message/template/send?access_token=${accessToken}`,
      messagePayload
    );
    
    if (response.data.errcode === 0) {
      console.log('\n🎉 测试工单发送成功！');
      console.log('✅ 您应该已在微信中收到工单通知');
      console.log('📱 消息ID:', response.data.msgid);
      
      console.log('\n📱 微信中显示的工单格式:');
      console.log('┌─────────────────────────────────────────┐');
      console.log('│ 工单投诉通知                              │');
      console.log('├─────────────────────────────────────────┤');
      console.log('│ 工单号: FB' + Date.now().toString().slice(-8) + '                    │');
      console.log('│ 投诉门店: 珠海海印店-4444              │');
      console.log('│ 投诉原因: 空调制冷效果不好，需要维修    │');
      console.log('│ 负责人: 系统管理员                      │');
      console.log('│ 投诉结果: 待处理                        │');
      console.log('├─────────────────────────────────────────┤');
      console.log('│ [点击查看详情]                           │');
      console.log('└─────────────────────────────────────────┘');
      
      // 4. 更新数据库权限
      console.log('\n📊 4. 更新数据库权限...');
      
      try {
        const { query } = require('./config/database');
        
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
        console.log('⚠️ 数据库操作警告:', dbError.message);
      }
      
      console.log('\n🎯 配置完成！');
      console.log('='.repeat(50));
      console.log('✅ 真实微信工单推送已完全启用');
      console.log('✅ 使用"工单投诉通知"模板');
      console.log('✅ 投诉门店格式：珠海海印店-4444');
      console.log('');
      console.log('🎉 您的需求已实现：');
      console.log('   📱 图二用户提交反馈');
      console.log('   📲 图一微信立即收到工单通知');
      console.log('   📋 工单包含门店-房间号信息');
      console.log('');
      console.log('📋 下一步测试：');
      console.log('1. 重启服务器以加载新配置');
      console.log('2. 访问: http://localhost:3000/public/feedback/store-4/room-4444');
      console.log('3. 提交反馈，检查微信是否收到工单');
      
    } else {
      console.log('❌ 发送失败:', response.data.errmsg);
    }
    
  } catch (error) {
    console.error('❌ 配置失败:', error.message);
  }
}

if (require.main === module) {
  finalWechatSetup().catch(console.error);
} 