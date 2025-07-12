const { query } = require('./config/database');

async function fixCloudDatabase() {
  console.log('🔧 修复云端数据库...');
  console.log('=' * 50);

  try {
    // 1. 创建qr_codes表
    console.log('1. 创建qr_codes表...');
    await query(`
      CREATE TABLE IF NOT EXISTS qr_codes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        qr_code TEXT UNIQUE NOT NULL,
        room_id INTEGER NOT NULL,
        store_id INTEGER NOT NULL,
        status TEXT DEFAULT 'active',
        expires_at DATETIME,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE,
        FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE
      )
    `);
    console.log('✅ qr_codes表创建成功');

    // 2. 创建索引
    console.log('2. 创建索引...');
    await query('CREATE INDEX IF NOT EXISTS idx_qr_codes_qr_code ON qr_codes(qr_code)');
    await query('CREATE INDEX IF NOT EXISTS idx_qr_codes_room ON qr_codes(room_id)');
    await query('CREATE INDEX IF NOT EXISTS idx_qr_codes_store ON qr_codes(store_id)');
    console.log('✅ 索引创建成功');

    // 3. 检查现有房间
    console.log('3. 检查现有房间...');
    const rooms = await query(`
      SELECT r.*, s.name as store_name 
      FROM rooms r 
      INNER JOIN stores s ON r.store_id = s.id
    `);
    console.log(`找到 ${rooms.length} 个房间`);

    // 4. 为每个房间生成二维码
    console.log('4. 为房间生成二维码...');
    const { v4: uuidv4 } = require('uuid');
    
    for (const room of rooms) {
      // 检查是否已有二维码
      const existingQR = await query('SELECT id FROM qr_codes WHERE room_id = ?', [room.id]);
      
      if (existingQR.length === 0) {
        const qrCodeData = uuidv4();
        await query(`
          INSERT INTO qr_codes (qr_code, room_id, store_id, status, created_at, updated_at) 
          VALUES (?, ?, ?, 'active', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
        `, [qrCodeData, room.id, room.store_id]);
        
        // 更新房间表
        await query(`
          UPDATE rooms 
          SET qr_code_data = ?, updated_at = CURRENT_TIMESTAMP 
          WHERE id = ?
        `, [qrCodeData, room.id]);
        
        console.log(`  ✅ 为房间 ${room.store_name}-${room.room_number} 生成二维码: ${qrCodeData}`);
      } else {
        console.log(`  ✅ 房间 ${room.store_name}-${room.room_number} 已有二维码`);
      }
    }

    // 5. 验证修复结果
    console.log('5. 验证修复结果...');
    const qrCount = await query('SELECT COUNT(*) as count FROM qr_codes');
    const roomCount = await query('SELECT COUNT(*) as count FROM rooms');
    
    console.log(`  房间总数: ${roomCount[0].count}`);
    console.log(`  二维码总数: ${qrCount[0].count}`);
    
    if (qrCount[0].count === roomCount[0].count) {
      console.log('  ✅ 所有房间都有对应的二维码');
    } else {
      console.log('  ⚠️ 房间和二维码数量不匹配');
    }

    console.log('\n🎉 数据库修复完成！');
    console.log('=' * 50);

  } catch (error) {
    console.error('❌ 修复失败:', error.message);
    console.error(error);
  }
}

// 运行修复
fixCloudDatabase();
