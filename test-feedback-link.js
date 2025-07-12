const sqlite3 = require('sqlite3').verbose();
const path = require('path');

console.log('获取测试反馈链接...');

// 连接数据库
const dbPath = path.join(__dirname, 'data', 'fumi.db');
const db = new sqlite3.Database(dbPath);

// 查询第一个房间的二维码
db.get(`
  SELECT qr.qr_code, r.room_number, s.name as store_name, r.id as room_id
  FROM qr_codes qr
  INNER JOIN rooms r ON qr.room_id = r.id
  INNER JOIN stores s ON r.store_id = s.id
  WHERE qr.status = 'active'
  LIMIT 1
`, [], (err, row) => {
  if (err) {
    console.error('查询失败:', err);
    return;
  }

  if (row) {
    const feedbackUrl = `http://localhost:8001/public/feedback/${row.qr_code}`;
    console.log('✅ 找到测试房间:');
    console.log(`门店: ${row.store_name}`);
    console.log(`房间: ${row.room_number}`);
    console.log(`房间ID: ${row.room_id}`);
    console.log(`二维码: ${row.qr_code}`);
    console.log(`反馈链接: ${feedbackUrl}`);
    console.log('');
    console.log('🔗 请在浏览器中打开以下链接测试反馈功能:');
    console.log(feedbackUrl);
    
    // 同时测试固定格式的链接
    const fixedUrl = `http://localhost:8001/public/feedback/store-1/room-${row.room_number}`;
    console.log('');
    console.log('🔗 固定格式链接:');
    console.log(fixedUrl);
  } else {
    console.log('❌ 没有找到活跃的二维码');
    
    // 查看是否有房间
    db.all("SELECT r.id, r.room_number, s.name as store_name FROM rooms r INNER JOIN stores s ON r.store_id = s.id", [], (err, rooms) => {
      if (err) {
        console.error('查询房间失败:', err);
        return;
      }
      
      if (rooms.length > 0) {
        console.log('发现房间但没有二维码，尝试生成...');
        const room = rooms[0];
        
        // 生成二维码
        const { v4: uuidv4 } = require('uuid');
        const qrCodeData = uuidv4();
        
        db.run(`
          INSERT INTO qr_codes (qr_code, room_id, store_id, status, created_at, updated_at) 
          VALUES (?, ?, ?, 'active', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
        `, [qrCodeData, room.id, 1], function(err) {
          if (err) {
            console.error('生成二维码失败:', err);
          } else {
            const feedbackUrl = `http://localhost:8001/public/feedback/${qrCodeData}`;
            console.log('✅ 二维码生成成功!');
            console.log(`反馈链接: ${feedbackUrl}`);
          }
          db.close();
        });
      } else {
        console.log('❌ 数据库中没有房间数据');
        db.close();
      }
    });
  }
  
  if (row) {
    db.close();
  }
});
