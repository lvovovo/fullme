const { query } = require('./config/database');

async function checkRoomTokens() {
  console.log('🔍 检查数据库中的房间Token');
  console.log('='.repeat(40));

  try {
    // 查询所有房间信息
    const rooms = await query(`
      SELECT r.id, r.room_number, r.token, s.name as store_name 
      FROM rooms r 
      LEFT JOIN stores s ON r.store_id = s.id 
      ORDER BY r.id
    `);

    console.log(`找到 ${rooms.length} 个房间:`);
    console.log();

    rooms.forEach((room, index) => {
      console.log(`${index + 1}. 房间 ${room.room_number} (${room.store_name || '未知门店'})`);
      console.log(`   ID: ${room.id}`);
      console.log(`   Token: ${room.token}`);
      console.log(`   反馈链接: http://localhost:3000/public/feedback/${room.token}`);
      console.log();
    });

    // 特别查找房间4444
    const room4444 = rooms.find(r => r.room_number === '4444');
    if (room4444) {
      console.log('✅ 找到房间4444:');
      console.log(`   Token: ${room4444.token}`);
      console.log(`   门店: ${room4444.store_name}`);
      console.log(`   测试链接: http://localhost:3000/public/feedback/${room4444.token}`);
      
      return room4444.token;
    } else {
      console.log('❌ 未找到房间4444');
      
      // 如果没有房间4444，使用第一个可用房间
      if (rooms.length > 0) {
        console.log(`使用第一个可用房间: ${rooms[0].room_number}`);
        return rooms[0].token;
      }
    }

  } catch (error) {
    console.error('❌ 查询失败:', error.message);
  }

  return null;
}

// 如果直接运行此脚本
if (require.main === module) {
  checkRoomTokens().then(token => {
    if (token) {
      console.log(`\n🎯 请使用这个Token进行测试: ${token}`);
    }
  }).catch(console.error);
}

module.exports = { checkRoomTokens }; 