// 生成有效的永久二维码
const { query } = require('../config/database');
const { v4: uuidv4 } = require('uuid');

async function generateValidQR() {
  console.log('🔧 生成有效的永久二维码');
  console.log('=====================================');
  
  try {
    // 获取第一个房间
    const rooms = await query(`
      SELECT r.*, s.name as store_name
      FROM rooms r
      INNER JOIN stores s ON r.store_id = s.id
      LIMIT 1
    `);
    
    if (rooms.length === 0) {
      console.log('❌ 没有找到房间');
      return;
    }
    
    const room = rooms[0];
    console.log(`为房间生成二维码: ${room.store_name}-${room.room_number} (ID: ${room.id})`);
    
    // 生成新的二维码
    const newQRCode = uuidv4();
    console.log(`新二维码: ${newQRCode}`);
    
    // 删除该房间的旧二维码
    await query('DELETE FROM qr_codes WHERE room_id = ?', [room.id]);
    
    // 插入新的永久二维码
    await query(`
      INSERT INTO qr_codes (qr_code, room_id, store_id, status, created_at, updated_at) 
      VALUES (?, ?, ?, 'active', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
    `, [newQRCode, room.id, room.store_id]);
    
    // 验证插入成功
    const verification = await query(`
      SELECT qr.*, r.room_number, s.name as store_name
      FROM qr_codes qr
      INNER JOIN rooms r ON qr.room_id = r.id
      INNER JOIN stores s ON r.store_id = s.id
      WHERE qr.qr_code = ?
    `, [newQRCode]);
    
    if (verification.length > 0) {
      console.log('✅ 二维码生成成功！');
      console.log('二维码详情:');
      console.log(JSON.stringify(verification[0], null, 2));
      
      const baseUrl = 'http://localhost:3000';
      const feedbackUrl = `${baseUrl}/public/feedback/${newQRCode}`;
      
      console.log('');
      console.log('🎯 测试链接:');
      console.log(`${feedbackUrl}`);
      console.log('');
      console.log('✅ 这个二维码是永久有效的，不会过期！');
      console.log('✅ 您可以用这个链接测试反馈功能');
      
      return {
        qrCode: newQRCode,
        url: feedbackUrl,
        room: verification[0]
      };
    } else {
      console.log('❌ 二维码生成失败');
    }
    
  } catch (error) {
    console.error('生成失败:', error.message);
  }
}

generateValidQR(); 