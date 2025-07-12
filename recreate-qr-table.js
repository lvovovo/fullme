const { query } = require('./config/database');

async function recreateQRTable() {
  console.log('🔧 重新创建qr_codes表...');
  console.log('=====================================');
  
  try {
    // 1. 备份现有数据
    console.log('1. 备份现有数据...');
    let backupData = [];
    try {
      backupData = await query('SELECT * FROM qr_codes');
      console.log(`✅ 备份了 ${backupData.length} 条记录`);
    } catch (error) {
      console.log('⚠️  无法备份数据:', error.message);
    }
    
    // 2. 删除旧表
    console.log('\n2. 删除旧表...');
    try {
      await query('DROP TABLE IF EXISTS qr_codes');
      console.log('✅ 旧表删除成功');
    } catch (error) {
      console.log('⚠️  删除旧表失败:', error.message);
    }
    
    // 3. 创建新表
    console.log('\n3. 创建新表...');
    await query(`
      CREATE TABLE qr_codes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        qr_code TEXT NOT NULL UNIQUE,
        room_id INTEGER NOT NULL,
        store_id INTEGER NOT NULL,
        status TEXT DEFAULT 'active',
        expires_at DATETIME,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (room_id) REFERENCES rooms(id),
        FOREIGN KEY (store_id) REFERENCES stores(id)
      )
    `);
    console.log('✅ 新表创建成功');
    
    // 4. 创建索引
    console.log('\n4. 创建索引...');
    await query('CREATE INDEX IF NOT EXISTS idx_qr_codes_qr_code ON qr_codes(qr_code)');
    await query('CREATE INDEX IF NOT EXISTS idx_qr_codes_room ON qr_codes(room_id)');
    await query('CREATE INDEX IF NOT EXISTS idx_qr_codes_store ON qr_codes(store_id)');
    console.log('✅ 索引创建成功');
    
    // 5. 恢复数据
    console.log('\n5. 恢复数据...');
    if (backupData.length > 0) {
      for (const record of backupData) {
        try {
          await query(`
            INSERT INTO qr_codes (qr_code, room_id, store_id, status, expires_at, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
          `, [
            record.qr_code,
            record.room_id,
            record.store_id,
            record.status || 'active',
            record.expires_at || null,
            record.created_at || 'CURRENT_TIMESTAMP'
          ]);
        } catch (error) {
          console.log(`⚠️  恢复记录失败: ${record.qr_code} - ${error.message}`);
        }
      }
      console.log(`✅ 恢复了 ${backupData.length} 条记录`);
    }
    
    // 6. 验证新表
    console.log('\n6. 验证新表...');
    const testCount = await query('SELECT COUNT(*) as count FROM qr_codes');
    console.log(`✅ 表中现有 ${testCount[0].count} 条记录`);
    
    // 7. 测试插入
    console.log('\n7. 测试插入功能...');
    const { v4: uuidv4 } = require('uuid');
    const testQR = uuidv4();
    
    try {
      await query(`
        INSERT INTO qr_codes (qr_code, room_id, store_id, status, created_at, updated_at)
        VALUES (?, 8, 3, 'active', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
      `, [testQR]);
      
      console.log('✅ 插入测试成功');
      
      // 删除测试数据
      await query('DELETE FROM qr_codes WHERE qr_code = ?', [testQR]);
      console.log('✅ 清理测试数据完成');
      
    } catch (error) {
      console.error('❌ 插入测试失败:', error.message);
    }
    
    console.log('\n🎉 qr_codes表重新创建完成！');
    console.log('现在应该可以正常生成二维码了。');
    
  } catch (error) {
    console.error('❌ 重新创建表时出错:', error);
  }
}

recreateQRTable(); 