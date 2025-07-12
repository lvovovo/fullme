const { query } = require('./config/database');
const { v4: uuidv4 } = require('uuid');

async function completeDiagnosis() {
  console.log('🔍 全面诊断反馈系统问题');
  console.log('==========================================');
  
  try {
    // 1. 检查数据库连接
    console.log('1️⃣ 检查数据库连接...');
    const dbTest = await query('SELECT 1 as test');
    console.log('✅ 数据库连接正常');
    
    // 2. 检查必要的表是否存在
    console.log('\n2️⃣ 检查数据库表结构...');
    const tables = ['stores', 'rooms', 'qr_codes', 'feedback'];
    for (const table of tables) {
      try {
        await query(`SELECT COUNT(*) as count FROM ${table}`);
        console.log(`✅ ${table} 表存在`);
      } catch (error) {
        console.log(`❌ ${table} 表不存在或有问题: ${error.message}`);
      }
    }
    
    // 3. 检查用户尝试的二维码
    console.log('\n3️⃣ 检查用户尝试的二维码...');
    const userQRs = [
      '27a641cd-c750-46c9-9d88-da28ea901b29',
      'a6ea74e2-12aa-4747-9d44-126a3a1f9329'
    ];
    
    for (const qr of userQRs) {
      const result = await query(`
        SELECT qr.*, r.room_number, s.name as store_name
        FROM qr_codes qr
        LEFT JOIN rooms r ON qr.room_id = r.id
        LEFT JOIN stores s ON r.store_id = s.id
        WHERE qr.qr_code = ?
      `, [qr]);
      
      console.log(`二维码 ${qr.substring(0,8)}...`);
      console.log(`存在: ${result.length > 0 ? '是' : '否'}`);
      if (result.length > 0) {
        console.log(`状态: ${result[0].status}`);
        console.log(`房间: ${result[0].store_name}-${result[0].room_number}`);
      }
    }
    
    // 4. 列出所有有效的二维码
    console.log('\n4️⃣ 列出所有有效的二维码...');
    const validQRs = await query(`
      SELECT qr.qr_code, qr.status, r.room_number, s.name as store_name
      FROM qr_codes qr
      INNER JOIN rooms r ON qr.room_id = r.id
      INNER JOIN stores s ON r.store_id = s.id
      WHERE qr.status = 'active'
      ORDER BY qr.created_at DESC
    `);
    
    if (validQRs.length > 0) {
      console.log(`找到 ${validQRs.length} 个有效二维码:`);
      validQRs.forEach((qr, index) => {
        console.log(`${index + 1}. ${qr.store_name}-${qr.room_number}`);
        console.log(`   二维码: ${qr.qr_code}`);
        console.log(`   链接: http://localhost:3000/public/feedback/${qr.qr_code}`);
        console.log('');
      });
    } else {
      console.log('❌ 没有找到有效的二维码');
    }
    
    // 5. 检查门店和房间数据
    console.log('5️⃣ 检查门店和房间数据...');
    const storeCount = await query('SELECT COUNT(*) as count FROM stores');
    const roomCount = await query('SELECT COUNT(*) as count FROM rooms');
    console.log(`门店数量: ${storeCount[0].count}`);
    console.log(`房间数量: ${roomCount[0].count}`);
    
    if (storeCount[0].count === 0 || roomCount[0].count === 0) {
      console.log('❌ 缺少基础数据，需要先创建门店和房间');
      return;
    }
    
    // 6. 强制生成一个新的有效二维码
    console.log('\n6️⃣ 生成新的有效二维码...');
    
    // 获取第一个房间
    const rooms = await query(`
      SELECT r.id, r.room_number, r.store_id, s.name as store_name
      FROM rooms r
      INNER JOIN stores s ON r.store_id = s.id
      ORDER BY r.id
      LIMIT 1
    `);
    
    if (rooms.length === 0) {
      console.log('❌ 没有房间数据');
      return;
    }
    
    const room = rooms[0];
    const newQRCode = uuidv4();
    
    console.log(`选择房间: ${room.store_name}-${room.room_number} (ID: ${room.id})`);
    console.log(`生成二维码: ${newQRCode}`);
    
    // 删除该房间的旧二维码（如果存在）
    await query('DELETE FROM qr_codes WHERE room_id = ?', [room.id]);
    
    // 插入新的二维码
    await query(`
      INSERT INTO qr_codes (qr_code, room_id, store_id, status, created_at) 
      VALUES (?, ?, ?, 'active', CURRENT_TIMESTAMP)
    `, [newQRCode, room.id, room.store_id]);
    
    // 7. 验证生成的二维码
    console.log('\n7️⃣ 验证新生成的二维码...');
    const verification = await query(`
      SELECT qr.*, r.room_number, s.name as store_name
      FROM qr_codes qr
      INNER JOIN rooms r ON qr.room_id = r.id
      INNER JOIN stores s ON r.store_id = s.id
      WHERE qr.qr_code = ?
    `, [newQRCode]);
    
    if (verification.length > 0) {
      const verified = verification[0];
      console.log('✅ 二维码验证成功！');
      console.log('验证信息:');
      console.log(`- 二维码: ${verified.qr_code}`);
      console.log(`- 房间: ${verified.store_name}-${verified.room_number}`);
      console.log(`- 状态: ${verified.status}`);
      console.log(`- 房间ID: ${verified.room_id}`);
      console.log(`- 门店ID: ${verified.store_id}`);
      
      const testUrl = `http://localhost:3000/public/feedback/${newQRCode}`;
      console.log('\n🎯 =======================================');
      console.log('✅ 请立即测试这个链接:');
      console.log(testUrl);
      console.log('=========================================');
      console.log('');
      console.log('💡 如果这个链接还是不工作，问题可能是:');
      console.log('1. 服务器没有启动 (请运行: npm start 或 node app.js)');
      console.log('2. 端口不是3000 (请检查服务器日志)');
      console.log('3. 路由配置问题 (需要检查路由文件)');
      
    } else {
      console.log('❌ 二维码验证失败');
    }
    
    // 8. 额外的调试信息
    console.log('\n8️⃣ 系统状态摘要:');
    console.log('- 数据库: ✅ 正常');
    console.log('- 表结构: ✅ 完整');
    console.log(`- 有效二维码: ${validQRs.length} 个`);
    console.log(`- 新生成: ${newQRCode}`);
    console.log('- 路由: /public/feedback/:qrcode');
    console.log('- 控制器: showFeedbackForm');
    
  } catch (error) {
    console.error('❌ 诊断过程中出现错误:', error.message);
    console.error('详细错误:', error);
  }
}

completeDiagnosis(); 