const sqlite3 = require('sqlite3').verbose();
const path = require('path');

console.log('🔍 检查反馈数据...');

// 连接数据库
const dbPath = path.join(__dirname, 'data', 'fumi.db');
const db = new sqlite3.Database(dbPath);

// 查询反馈数据
db.all(`
  SELECT f.*, 
         r.room_number, 
         s.name as store_name
  FROM feedback f
  INNER JOIN rooms r ON f.room_id = r.id
  INNER JOIN stores s ON r.store_id = s.id
  ORDER BY f.created_at DESC
  LIMIT 10
`, [], (err, rows) => {
  if (err) {
    console.error('查询失败:', err);
    return;
  }

  console.log(`\n📊 找到 ${rows.length} 条反馈记录:`);
  
  if (rows.length === 0) {
    console.log('❌ 没有找到任何反馈数据');
    
    // 检查表结构
    db.all("PRAGMA table_info(feedback)", [], (err, columns) => {
      if (err) {
        console.error('检查表结构失败:', err);
        return;
      }
      
      console.log('\n📋 feedback表结构:');
      columns.forEach(col => {
        console.log(`  ${col.name}: ${col.type} ${col.notnull ? 'NOT NULL' : ''} ${col.pk ? '(主键)' : ''}`);
      });
      
      // 检查是否有房间数据
      db.all("SELECT COUNT(*) as count FROM rooms", [], (err, roomCount) => {
        if (err) {
          console.error('检查房间数据失败:', err);
          return;
        }
        console.log(`\n🏠 房间数量: ${roomCount[0].count}`);
        
        // 检查是否有门店数据
        db.all("SELECT COUNT(*) as count FROM stores", [], (err, storeCount) => {
          if (err) {
            console.error('检查门店数据失败:', err);
            return;
          }
          console.log(`🏪 门店数量: ${storeCount[0].count}`);
          db.close();
        });
      });
    });
  } else {
    rows.forEach((row, index) => {
      console.log(`\n${index + 1}. 反馈ID: ${row.id}`);
      console.log(`   门店: ${row.store_name}`);
      console.log(`   房间: ${row.room_number}`);
      console.log(`   内容: ${row.content}`);
      console.log(`   联系方式: ${row.contact || '未提供'}`);
      console.log(`   状态: ${row.status}`);
      console.log(`   创建时间: ${row.created_at}`);
    });
    
    console.log('\n✅ 反馈数据正常');
    db.close();
  }
});

// 同时检查二维码数据
db.all(`
  SELECT qr.*, r.room_number, s.name as store_name
  FROM qr_codes qr
  INNER JOIN rooms r ON qr.room_id = r.id
  INNER JOIN stores s ON r.store_id = s.id
  WHERE qr.status = 'active'
  LIMIT 5
`, [], (err, qrRows) => {
  if (err) {
    console.error('查询二维码失败:', err);
    return;
  }

  console.log(`\n🔗 找到 ${qrRows.length} 个活跃二维码:`);
  qrRows.forEach((qr, index) => {
    console.log(`${index + 1}. ${qr.store_name} - ${qr.room_number}: ${qr.qr_code}`);
  });
});
