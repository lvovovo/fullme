const { query } = require('../config/database');

async function createQrTable() {
  console.log('📋 创建二维码表...');
  console.log('=====================================');

  try {
    // 创建qr_codes表
    await query(`
      CREATE TABLE IF NOT EXISTS qr_codes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        qr_code TEXT NOT NULL UNIQUE,
        room_id INTEGER NOT NULL,
        store_id INTEGER NOT NULL,
        status TEXT DEFAULT 'active',
        expires_at DATETIME,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (room_id) REFERENCES rooms(id),
        FOREIGN KEY (store_id) REFERENCES stores(id)
      )
    `);
    
    console.log('✅ qr_codes表创建成功');

    // 创建索引
    await query('CREATE INDEX IF NOT EXISTS idx_qr_codes_qr_code ON qr_codes(qr_code)');
    await query('CREATE INDEX IF NOT EXISTS idx_qr_codes_room ON qr_codes(room_id)');
    await query('CREATE INDEX IF NOT EXISTS idx_qr_codes_store ON qr_codes(store_id)');
    
    console.log('✅ 索引创建成功');

    // 验证表创建
    const tables = await query("SELECT name FROM sqlite_master WHERE type='table' AND name='qr_codes'");
    if (tables.length > 0) {
      console.log('✅ 表验证成功');
      
      console.log('');
      console.log('🎉 二维码表创建完成！');
      console.log('=====================================');
      console.log('🚀 现在可以运行:');
      console.log('   node scripts/setup-test-room.js');
    } else {
      console.log('❌ 表验证失败');
    }

  } catch (error) {
    console.error('❌ 创建失败:', error.message);
  }
}

createQrTable(); 