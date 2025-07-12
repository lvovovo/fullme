const { query } = require('../config/database');

async function setupTestRoom() {
  console.log('🏨 设置测试房间和二维码...');
  console.log('=====================================');

  try {
    // 1. 获取第一个门店
    console.log('🔍 获取现有门店...');
    const stores = await query('SELECT * FROM stores LIMIT 1');
    
    if (stores.length === 0) {
      console.log('❌ 没有找到门店，请先创建门店');
      return;
    }
    
    const store = stores[0];
    console.log('✅ 使用门店:', store.name, '(ID:', store.id + ')');

    // 2. 检查是否已存在测试房间
    console.log('🔍 检查测试房间...');
    let rooms = await query('SELECT * FROM rooms WHERE room_number = ? AND store_id = ?', ['TEST_ROOM_001', store.id]);
    
    let roomId;
    if (rooms.length === 0) {
      console.log('➕ 创建测试房间...');
      const roomResult = await query(`
        INSERT INTO rooms (store_id, room_number) 
        VALUES (?, ?)
      `, [store.id, 'TEST_ROOM_001']);
      roomId = roomResult.insertId;
      console.log('✅ 测试房间创建成功，ID:', roomId);
    } else {
      roomId = rooms[0].id;
      console.log('✅ 测试房间已存在，ID:', roomId);
    }

    // 3. 检查是否已存在ROOM001二维码
    console.log('🔍 检查二维码记录...');
    let qrcodes = await query('SELECT * FROM qr_codes WHERE qr_code = ?', ['ROOM001']);
    
    if (qrcodes.length === 0) {
      console.log('➕ 创建ROOM001二维码...');
      await query(`
        INSERT INTO qr_codes (qr_code, room_id, store_id, status, expires_at) 
        VALUES (?, ?, ?, ?, datetime('now', '+1 year'))
      `, ['ROOM001', roomId, store.id, 'active']);
      console.log('✅ ROOM001二维码创建成功');
    } else {
      console.log('✅ ROOM001二维码已存在');
      // 更新关联的房间和门店
      await query(`
        UPDATE qr_codes 
        SET room_id = ?, store_id = ?, status = 'active', expires_at = datetime('now', '+1 year')
        WHERE qr_code = ?
      `, [roomId, store.id, 'ROOM001']);
      console.log('✅ 已更新二维码关联和状态');
    }

    // 4. 验证设置
    console.log('');
    console.log('🔍 验证设置...');
    const verification = await query(`
      SELECT 
        qr.qr_code,
        qr.status as qr_status,
        qr.expires_at,
        r.room_number,
        s.name as store_name
      FROM qr_codes qr
      LEFT JOIN rooms r ON qr.room_id = r.id
      LEFT JOIN stores s ON qr.store_id = s.id
      WHERE qr.qr_code = 'ROOM001'
    `);

    if (verification.length > 0) {
      const info = verification[0];
      console.log('✅ 设置验证成功:');
      console.log('   🏪 门店:', info.store_name);
      console.log('   🏠 房间:', info.room_number);
      console.log('   📱 二维码:', info.qr_code);
      console.log('   📊 状态:', info.qr_status);
      console.log('   ⏰ 过期时间:', info.expires_at);
      
      console.log('');
      console.log('🎉 设置完成！');
      console.log('=====================================');
      console.log('🔗 现在可以使用以下链接测试:');
      console.log('   反馈页面: http://localhost:3000/public/feedback/ROOM001');
      console.log('   手机访问: 扫描生成的二维码');
      console.log('');
      console.log('🚀 运行测试:');
      console.log('   node scripts/test-complete-flow.js');
      
    } else {
      console.log('❌ 验证失败，请检查数据库');
    }

  } catch (error) {
    console.error('❌ 设置失败:', error.message);
    console.log('');
    console.log('🔧 可能的原因:');
    console.log('   1. 数据库连接问题');
    console.log('   2. 表结构不匹配');
    console.log('   3. 权限问题');
  }
}

setupTestRoom(); 