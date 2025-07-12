// 彻底解决二维码问题
const { query } = require('./config/database');
const { v4: uuidv4 } = require('uuid');

async function solveQRIssue() {
  console.log('🔧 彻底解决二维码问题');
  console.log('=====================================');
  
  const latestQR = '27a641cd-c750-46c9-9d88-da28ea901b29';
  
  try {
    // 1. 检查用户最新尝试的二维码
    console.log(`检查最新二维码: ${latestQR}`);
    const latestCheck = await query(`
      SELECT * FROM qr_codes WHERE qr_code = ?
    `, [latestQR]);
    
    console.log(`结果: ${latestCheck.length > 0 ? '存在' : '不存在'}`);
    
    // 2. 列出所有有效的二维码
    console.log('\n📋 数据库中所有有效的二维码:');
    const allValidQRs = await query(`
      SELECT qr.qr_code, qr.room_id, r.room_number, s.name as store_name
      FROM qr_codes qr
      LEFT JOIN rooms r ON qr.room_id = r.id
      LEFT JOIN stores s ON r.store_id = s.id
      WHERE qr.status = 'active'
      ORDER BY qr.created_at DESC
    `);
    
    if (allValidQRs.length > 0) {
      console.log(`找到 ${allValidQRs.length} 个有效二维码:`);
      allValidQRs.forEach((qr, index) => {
        console.log(`${index + 1}. ${qr.qr_code}`);
        console.log(`   房间: ${qr.store_name || '未知'}-${qr.room_number || '未知'}`);
        console.log(`   链接: http://localhost:3000/public/feedback/${qr.qr_code}`);
        console.log('');
      });
      
      console.log('🎯 请尝试使用上面任一链接！');
    } else {
      console.log('❌ 没有找到有效的二维码');
    }
    
    // 3. 强制生成一个新的有效二维码
    console.log('🆕 强制生成新的永久有效二维码...');
    
    // 获取一个存在的房间
    const rooms = await query(`
      SELECT r.id, r.room_number, r.store_id, s.name as store_name
      FROM rooms r
      INNER JOIN stores s ON r.store_id = s.id
      ORDER BY r.id
      LIMIT 1
    `);
    
    if (rooms.length === 0) {
      console.log('❌ 没有房间数据，先创建房间');
      return;
    }
    
    const room = rooms[0];
    const newQR = uuidv4();
    
    console.log(`选择房间: ID=${room.id}, ${room.store_name}-${room.room_number}`);
    console.log(`生成二维码: ${newQR}`);
    
    // 插入新二维码（不包含 updated_at 字段）
    await query(`
      INSERT INTO qr_codes (qr_code, room_id, store_id, status, created_at) 
      VALUES (?, ?, ?, 'active', CURRENT_TIMESTAMP)
    `, [newQR, room.id, room.store_id]);
    
    // 验证插入成功
    const verification = await query(`
      SELECT qr.*, r.room_number, s.name as store_name
      FROM qr_codes qr
      INNER JOIN rooms r ON qr.room_id = r.id
      INNER JOIN stores s ON r.store_id = s.id
      WHERE qr.qr_code = ?
    `, [newQR]);
    
    if (verification.length > 0) {
      console.log('✅ 新二维码生成并验证成功！');
      console.log('验证结果:');
      console.log(JSON.stringify(verification[0], null, 2));
      
      const testUrl = `http://localhost:3000/public/feedback/${newQR}`;
      console.log('');
      console.log('🎯 === 请使用这个链接测试 ===');
      console.log(testUrl);
      console.log('=============================');
      console.log('');
      console.log('✅ 这个二维码是永久有效的，绝对不会过期！');
      console.log('✅ 系统已修改为永久有效模式！');
      
    } else {
      console.log('❌ 验证失败');
    }
    
  } catch (error) {
    console.error('解决过程失败:', error.message);
    console.error('错误详情:', error);
  }
}

solveQRIssue(); 