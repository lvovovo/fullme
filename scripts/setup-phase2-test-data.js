// Phase 2 测试数据准备脚本
const { query } = require('../config/database');

async function setupPhase2TestData() {
  console.log('🛠️ 准备 Phase 2 测试数据...');
  
  try {
    // 1. 检查并创建测试门店
    console.log('📍 检查测试门店...');
    const stores = await query('SELECT * FROM stores WHERE id = 1');
    
    if (stores.length === 0) {
      console.log('   创建测试门店...');
      await query(`
        INSERT INTO stores (id, name, address, created_at, updated_at) 
        VALUES (1, '珠海鹏瑞店', '珠海市香洲区', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
      `);
      console.log('   ✅ 测试门店创建成功');
    } else {
      console.log('   ✅ 测试门店已存在');
    }

    // 2. 检查并创建测试房间
    console.log('🏠 检查测试房间...');
    const testRoomNumber = 'PHASE2_TEST_001';
    const rooms = await query('SELECT * FROM rooms WHERE room_number = ?', [testRoomNumber]);
    
    let roomId;
    if (rooms.length === 0) {
      console.log('   创建测试房间...');
      const result = await query(`
        INSERT INTO rooms (room_number, store_id, created_at, updated_at) 
        VALUES (?, 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
      `, [testRoomNumber]);
      roomId = result.insertId;
      console.log('   ✅ 测试房间创建成功，ID:', roomId);
    } else {
      roomId = rooms[0].id;
      console.log('   ✅ 测试房间已存在，ID:', roomId);
    }

    // 3. 验证数据结构
    console.log('🔍 验证数据结构...');
    const roomInfo = await query(`
      SELECT r.*, s.name as store_name 
      FROM rooms r 
      JOIN stores s ON r.store_id = s.id 
      WHERE r.id = ?
    `, [roomId]);
    
    if (roomInfo.length > 0) {
      console.log('   ✅ 数据结构验证成功');
      console.log('   📋 房间信息:');
      console.log('       房间号:', roomInfo[0].room_number);
      console.log('       门店名:', roomInfo[0].store_name);
      console.log('       门店ID:', roomInfo[0].store_id);
      console.log('       房间ID:', roomInfo[0].id);
    }

    console.log('');
    console.log('🎯 Phase 2 测试数据准备完成！');
    console.log('现在可以运行测试: node scripts/test-phase2-complete.js');

    return {
      roomId: roomId,
      storeId: 1,
      roomNumber: testRoomNumber,
      storeName: '珠海鹏瑞店'
    };

  } catch (error) {
    console.error('❌ 测试数据准备失败:', error);
    throw error;
  }
}

// 运行测试数据准备
if (require.main === module) {
  setupPhase2TestData().then((result) => {
    console.log('📊 返回数据:', result);
    process.exit(0);
  }).catch(error => {
    console.error('💥 执行失败:', error);
    process.exit(1);
  });
}

module.exports = setupPhase2TestData; 