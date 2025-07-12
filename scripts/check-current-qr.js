// 检查当前尝试的二维码状态
const { query } = require('../config/database');
const { v4: uuidv4 } = require('uuid');

async function checkCurrentQR() {
  console.log('🔍 检查用户尝试的二维码状态');
  console.log('=====================================');
  
  const testQRs = [
    '979eec4b-662b-4c35-8931-1a159661fe5a',
    '491f360f-ff46-4c9c-86b4-143523ec259e'
  ];
  
  try {
    // 检查用户尝试的二维码
    for (const qr of testQRs) {
      console.log(`\n检查二维码: ${qr}`);
      const result = await query(`
        SELECT qr.*, r.room_number, s.name as store_name
        FROM qr_codes qr
        LEFT JOIN rooms r ON qr.room_id = r.id
        LEFT JOIN stores s ON r.store_id = s.id
        WHERE qr.qr_code = ?
      `, [qr]);
      
      if (result.length > 0) {
        console.log('✅ 找到二维码');
        console.log(JSON.stringify(result[0], null, 2));
      } else {
        console.log('❌ 二维码不存在');
      }
    }
    
    // 列出所有现有的有效二维码
    console.log('\n📋 数据库中现有的有效二维码:');
    const allQRs = await query(`
      SELECT qr.qr_code, qr.room_id, qr.status, r.room_number, s.name as store_name
      FROM qr_codes qr
      LEFT JOIN rooms r ON qr.room_id = r.id
      LEFT JOIN stores s ON r.store_id = s.id
      WHERE qr.status = 'active'
      ORDER BY qr.created_at DESC
    `);
    
    if (allQRs.length > 0) {
      allQRs.forEach((qr, index) => {
        console.log(`${index + 1}. ${qr.qr_code}`);
        console.log(`   房间: ${qr.store_name || '未知门店'}-${qr.room_number || '未知房间'}`);
        console.log(`   测试链接: http://localhost:3000/public/feedback/${qr.qr_code}`);
        console.log('');
      });
    } else {
      console.log('❌ 没有找到有效的二维码');
    }
    
    // 为第一个房间生成新的二维码
    console.log('🔧 为您生成新的永久有效二维码...');
    
    const rooms = await query(`
      SELECT r.*, s.name as store_name
      FROM rooms r
      INNER JOIN stores s ON r.store_id = s.id
      LIMIT 1
    `);
    
    if (rooms.length > 0) {
      const room = rooms[0];
      const newQRCode = uuidv4();
      
      // 删除该房间的旧二维码
      await query('DELETE FROM qr_codes WHERE room_id = ?', [room.id]);
      
      // 插入新的永久二维码
      await query(`
        INSERT INTO qr_codes (qr_code, room_id, store_id, status, created_at, updated_at) 
        VALUES (?, ?, ?, 'active', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
      `, [newQRCode, room.id, room.store_id]);
      
      console.log('✅ 新二维码生成成功！');
      console.log(`房间: ${room.store_name}-${room.room_number}`);
      console.log(`二维码: ${newQRCode}`);
      console.log(`测试链接: http://localhost:3000/public/feedback/${newQRCode}`);
      console.log('');
      console.log('🎯 请复制上面的测试链接在浏览器中打开');
      console.log('✅ 这个二维码是永久有效的，不会过期！');
      
    } else {
      console.log('❌ 没有找到房间数据');
    }
    
  } catch (error) {
    console.error('检查失败:', error.message);
  }
}

checkCurrentQR(); 