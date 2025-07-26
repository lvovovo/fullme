#!/usr/bin/env node

/**
 * 初始化微信用户管理数据库
 */

const { query } = require('../config/database');

async function initWechatUserTables() {
  try {
    console.log('🚀 开始初始化微信用户管理数据库...');

    // 创建微信用户管理表
    console.log('📋 创建 wechat_users 表...');
    await query(`
      CREATE TABLE IF NOT EXISTS wechat_users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        openid TEXT NOT NULL UNIQUE,
        nickname TEXT,
        avatar_url TEXT,
        real_name TEXT NOT NULL,
        phone TEXT NOT NULL,
        email TEXT,
        role TEXT DEFAULT 'user',
        status TEXT DEFAULT 'active',
        store_permissions TEXT DEFAULT '[]',
        receive_notifications BOOLEAN DEFAULT 1,
        notification_types TEXT DEFAULT '["feedback", "status_change"]',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        last_login_at DATETIME
      )
    `);

    // 创建微信用户操作日志表
    console.log('📋 创建 wechat_user_logs 表...');
    await query(`
      CREATE TABLE IF NOT EXISTS wechat_user_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        openid TEXT NOT NULL,
        action TEXT NOT NULL,
        details TEXT,
        operator_openid TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 创建消息发送记录表
    console.log('📋 创建 wechat_message_logs 表...');
    await query(`
      CREATE TABLE IF NOT EXISTS wechat_message_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        template_id TEXT,
        recipient_openid TEXT NOT NULL,
        message_type TEXT NOT NULL,
        message_data TEXT,
        send_status TEXT DEFAULT 'pending',
        error_message TEXT,
        sent_at DATETIME,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 插入默认超级管理员用户
    console.log('👤 插入默认用户...');
    await query(`
      INSERT OR IGNORE INTO wechat_users (
        openid, real_name, phone, role, status, store_permissions,
        notification_types, created_at
      ) VALUES 
      (
        'opN8Q5wPFuAQeuqaPfykeMxhiGCo', 
        '许勋翔', 
        '13800138001', 
        'super_admin', 
        'active',
        '[{"store_id": 1, "role": "admin"}, {"store_id": 2, "role": "admin"}]',
        '["feedback", "status_change", "system"]',
        CURRENT_TIMESTAMP
      ),
      (
        'opN8Q5_BzQt-7Muy-jtsUjpd-JSc', 
        '罗维', 
        '13800138002', 
        'admin', 
        'active',
        '[{"store_id": 1, "role": "admin"}]',
        '["feedback", "status_change"]',
        CURRENT_TIMESTAMP
      )
    `);

    // 创建索引
    console.log('🔍 创建索引...');
    await query('CREATE INDEX IF NOT EXISTS idx_wechat_users_openid ON wechat_users(openid)');
    await query('CREATE INDEX IF NOT EXISTS idx_wechat_users_status ON wechat_users(status)');
    await query('CREATE INDEX IF NOT EXISTS idx_wechat_users_role ON wechat_users(role)');
    await query('CREATE INDEX IF NOT EXISTS idx_wechat_user_logs_openid ON wechat_user_logs(openid)');
    await query('CREATE INDEX IF NOT EXISTS idx_wechat_message_logs_openid ON wechat_message_logs(recipient_openid)');

    // 验证数据
    console.log('✅ 验证数据...');
    const userCount = await query('SELECT COUNT(*) as count FROM wechat_users');
    console.log(`   - 用户数量: ${userCount[0].count}`);

    const users = await query('SELECT openid, real_name, role FROM wechat_users');
    console.log('   - 默认用户:');
    users.forEach(user => {
      console.log(`     * ${user.real_name} (${user.role})`);
    });

    console.log('\n🎉 微信用户管理数据库初始化完成！');
    return true;
  } catch (error) {
    console.error('❌ 初始化失败:', error);
    return false;
  }
}

// 如果直接运行此脚本
if (require.main === module) {
  initWechatUserTables()
    .then(success => {
      process.exit(success ? 0 : 1);
    })
    .catch(error => {
      console.error('脚本执行失败:', error);
      process.exit(1);
    });
}

module.exports = { initWechatUserTables };
