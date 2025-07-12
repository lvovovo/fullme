const fs = require('fs');
const path = require('path');
const { query } = require('./config/database');

async function rollbackToV211() {
  console.log('🔄 回滚到 v2.1.1 - 添加管理员功能重构版...');
  
  try {
    // 1. 重建数据库表
    console.log('📊 重建数据库表...');
    
    // 删除旧表
    await query('DROP TABLE IF EXISTS wechat_permissions');
    
    // 创建新表（v2.1.1版本的表结构）
    const createTableSQL = `
      CREATE TABLE wechat_permissions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        openid TEXT NOT NULL UNIQUE,
        
        -- 微信用户信息（可选）
        avatar_url TEXT,
        gender INTEGER DEFAULT 0,
        city TEXT,
        province TEXT,
        country TEXT,
        
        -- 申请信息
        store_id INTEGER NOT NULL,
        real_name TEXT NOT NULL,
        phone TEXT NOT NULL,
        reason TEXT,
        
        -- 状态信息
        status TEXT DEFAULT 'pending',
        applied_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        approved_at DATETIME,
        approved_by TEXT,
        
        FOREIGN KEY (store_id) REFERENCES stores(id)
      )
    `;
    
    await query(createTableSQL);
    
    // 创建索引
    await query('CREATE INDEX IF NOT EXISTS idx_wechat_permissions_openid ON wechat_permissions(openid)');
    await query('CREATE INDEX IF NOT EXISTS idx_wechat_permissions_store ON wechat_permissions(store_id)');
    await query('CREATE INDEX IF NOT EXISTS idx_wechat_permissions_status ON wechat_permissions(status)');
    
    // 2. 添加测试数据
    console.log('📝 添加测试管理员数据...');
    
    const testManagers = [
      {
        openid: 'opN8Q5wPFuAQeuqaPfykeMxhiGCo',
        real_name: '许勋翔',
        store_id: 1,
        phone: '未提供',
        reason: '管理员直接添加',
        status: 'approved'
      },
      {
        openid: 'opN8Q5_BzQt-7Muy-jtsUjpd-JSc',
        real_name: '罗威',
        store_id: 13,
        phone: '未提供',
        reason: '管理员直接添加',
        status: 'approved'
      }
    ];
    
    for (const manager of testManagers) {
      await query(`
        INSERT INTO wechat_permissions (
          openid, avatar_url, gender, city, province, country,
          store_id, real_name, phone, reason, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        manager.openid, null, null, null, null, null,
        manager.store_id, manager.real_name, manager.phone, manager.reason, manager.status
      ]);
    }
    
    console.log('✅ 回滚完成！');
    console.log('');
    console.log('📋 当前版本功能：');
    console.log('- ✅ 直接输入OpenID添加管理员');
    console.log('- ✅ 简化的添加管理员界面');
    console.log('- ✅ 重复添加检查');
    console.log('- ✅ 完整的错误处理');
    console.log('');
    console.log('🌐 访问地址：');
    console.log('- 添加管理员：http://localhost:8001/admin/add-manager');
    console.log('- 管理员列表：http://localhost:8001/admin/managers');
    
  } catch (error) {
    console.error('❌ 回滚失败:', error.message);
  }
}

// 如果直接运行此脚本
if (require.main === module) {
  rollbackToV211();
}

module.exports = rollbackToV211;
