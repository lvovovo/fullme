/**
 * 测试反馈提交功能
 */

const { query } = require('./config/database');

async function testFeedbackSubmission() {
  try {
    console.log('🧪 测试反馈提交功能...');
    
    // 1. 检查数据库连接
    const testConnection = await query('SELECT 1 as test');
    if (testConnection) {
      console.log('✅ 数据库连接正常');
    }
    
    // 2. 检查门店和房间数据
    const stores = await query('SELECT * FROM stores LIMIT 3');
    console.log(`📊 找到 ${stores.length} 个门店:`);
    stores.forEach(store => {
      console.log(`   - ID: ${store.id}, 名称: ${store.name}`);
    });
    
    const rooms = await query('SELECT r.*, s.name as store_name FROM rooms r LEFT JOIN stores s ON r.store_id = s.id LIMIT 5');
    console.log(`📊 找到 ${rooms.length} 个房间:`);
    rooms.forEach(room => {
      console.log(`   - 房间: ${room.room_number}, 门店: ${room.store_name} (ID: ${room.store_id})`);
    });
    
    // 3. 生成测试URL
    if (rooms.length > 0) {
      const testRoom = rooms[0];
      const testUrl = `http://8.138.197.23:3000/public/feedback/store-${testRoom.store_id}/room-${testRoom.room_number}`;
      console.log('');
      console.log('🔗 测试URL:');
      console.log(testUrl);
      console.log('');
      console.log('📋 测试步骤:');
      console.log('1. 访问上述URL');
      console.log('2. 填写反馈内容');
      console.log('3. 提交反馈');
      console.log('4. 检查是否成功');
    }
    
  } catch (error) {
    console.error('❌ 测试失败:', error.message);
  }
}

testFeedbackSubmission();