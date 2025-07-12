const { query } = require('../config/database');

async function checkSchema() {
  console.log('🔍 检查数据库表结构...');
  console.log('=====================================');

  try {
    // 检查stores表结构
    console.log('📋 stores表结构:');
    const storesSchema = await query("PRAGMA table_info(stores)");
    console.log('   查询结果:', storesSchema);
    
    if (Array.isArray(storesSchema)) {
      storesSchema.forEach(col => {
        console.log(`   ${col.name} (${col.type}) ${col.notnull ? 'NOT NULL' : ''} ${col.pk ? 'PRIMARY KEY' : ''}`);
      });
    }

    console.log('');
    console.log('📋 rooms表结构:');
    const roomsSchema = await query("PRAGMA table_info(rooms)");
    roomsSchema.forEach(col => {
      console.log(`   ${col.name} (${col.type}) ${col.notnull ? 'NOT NULL' : ''} ${col.pk ? 'PRIMARY KEY' : ''}`);
    });

    console.log('');
    console.log('📋 qr_codes表结构:');
    const qrSchema = await query("PRAGMA table_info(qr_codes)");
    qrSchema.forEach(col => {
      console.log(`   ${col.name} (${col.type}) ${col.notnull ? 'NOT NULL' : ''} ${col.pk ? 'PRIMARY KEY' : ''}`);
    });

    console.log('');
    console.log('📊 现有数据:');
    const stores = await query('SELECT * FROM stores LIMIT 3');
    console.log('   stores表记录数:', stores.length);
    if (stores.length > 0) {
      console.log('   示例记录:', stores[0]);
    }

    // 检查是否存在ROOM001二维码
    console.log('');
    console.log('🔍 检查ROOM001二维码:');
    const qrcodes = await query('SELECT * FROM qr_codes WHERE qr_code = ?', ['ROOM001']);
    console.log('   ROOM001二维码记录数:', qrcodes.length);
    if (qrcodes.length > 0) {
      console.log('   二维码信息:', qrcodes[0]);
    }

  } catch (error) {
    console.error('❌ 检查失败:', error.message);
  }
}

checkSchema(); 