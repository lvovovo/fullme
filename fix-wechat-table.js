const { query } = require('./config/database');

async function fixWechatTable() {
  try {
    console.log('🔧 修复wechat_permissions表...');
    
    // 删除旧表
    await query('DROP TABLE IF EXISTS wechat_permissions');
    console.log('✅ 删除旧表');
    
    // 创建新表（不包含nickname列）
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
    console.log('✅ 创建新表');
    
    // 创建索引
    await query('CREATE INDEX IF NOT EXISTS idx_wechat_permissions_openid ON wechat_permissions(openid)');
    await query('CREATE INDEX IF NOT EXISTS idx_wechat_permissions_store ON wechat_permissions(store_id)');
    await query('CREATE INDEX IF NOT EXISTS idx_wechat_permissions_status ON wechat_permissions(status)');
    console.log('✅ 创建索引');
    
    console.log('🎉 表修复完成！');
    
  } catch (error) {
    console.error('❌ 修复失败:', error.message);
  }
}

fixWechatTable();
