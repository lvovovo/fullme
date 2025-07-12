const { query } = require('./config/database');

async function checkData() {
  console.log('🔍 检查数据库数据...');
  console.log('=====================================');
  
  try {
    // 检查反馈数据
    console.log('\n1. 检查反馈数据...');
    const feedback = await query(`
      SELECT f.*, r.room_number, s.name as store_name
      FROM feedback f
      LEFT JOIN rooms r ON f.room_id = r.id
      LEFT JOIN stores s ON r.store_id = s.id
      ORDER BY f.id
      LIMIT 5
    `);
    
    console.log(`找到 ${feedback.length} 条反馈记录:`);
    feedback.forEach((item, index) => {
      console.log(`${index + 1}. ID: ${item.id}, 房间: ${item.store_name || '未知'}-${item.room_number || '未知'}, 内容: ${item.content || '无内容'}`);
    });
    
    // 检查房间数据
    console.log('\n2. 检查房间数据...');
    const rooms = await query(`
      SELECT r.*, s.name as store_name
      FROM rooms r
      LEFT JOIN stores s ON r.store_id = s.id
      ORDER BY r.id
      LIMIT 5
    `);
    
    console.log(`找到 ${rooms.length} 个房间:`);
    rooms.forEach((item, index) => {
      console.log(`${index + 1}. ID: ${item.id}, 房间: ${item.store_name || '未知'}-${item.room_number || '未知'}`);
    });
    
    // 检查门店数据
    console.log('\n3. 检查门店数据...');
    const stores = await query('SELECT * FROM stores ORDER BY id LIMIT 5');
    console.log(`找到 ${stores.length} 个门店:`);
    stores.forEach((item, index) => {
      console.log(`${index + 1}. ID: ${item.id}, 名称: ${item.name}`);
    });
    
    // 检查二维码数据
    console.log('\n4. 检查二维码数据...');
    const qrcodes = await query(`
      SELECT qr.*, r.room_number, s.name as store_name
      FROM qr_codes qr
      LEFT JOIN rooms r ON qr.room_id = r.id
      LEFT JOIN stores s ON r.store_id = s.id
      ORDER BY qr.id
      LIMIT 5
    `);
    
    console.log(`找到 ${qrcodes.length} 个二维码:`);
    qrcodes.forEach((item, index) => {
      console.log(`${index + 1}. 二维码: ${item.qr_code}, 房间: ${item.store_name || '未知'}-${item.room_number || '未知'}`);
    });
    
  } catch (error) {
    console.error('❌ 检查数据时出错:', error);
  }
}

checkData(); 