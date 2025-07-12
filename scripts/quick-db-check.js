const { query } = require('../config/database');

async function checkDatabase() {
  console.log('🔍 数据库快速检查');
  console.log('================');
  
  try {
    // 检查所有表
    const tables = await query("SELECT name FROM sqlite_master WHERE type='table'");
    console.log('📋 数据库表:', tables.map(t => t.name));
    
    // 检查rooms表
    const rooms = await query('SELECT COUNT(*) as count FROM rooms');
    console.log('🏠 房间数量:', rooms[0].count);
    
    if (rooms[0].count === 0) {
      console.log('⚠️ 房间表为空，插入测试数据...');
      await query('INSERT INTO rooms (id, store_id, room_number, room_type) VALUES (1, 1, "A-001", "标准间")');
      console.log('✅ 测试房间数据已插入');
    }
    
    // 检查stores表 
    const stores = await query('SELECT COUNT(*) as count FROM stores');
    console.log('🏪 门店数量:', stores[0].count);
    
    if (stores[0].count === 0) {
      console.log('⚠️ 门店表为空，插入测试数据...');
      await query('INSERT INTO stores (id, name, address, phone) VALUES (1, "珠海鹏瑞店", "珠海市", "13800138000")');
      console.log('✅ 测试门店数据已插入');
    }
    
    console.log('✅ 数据库检查完成');
    
  } catch (error) {
    console.error('❌ 数据库检查失败:', error.message);
  }
}

checkDatabase(); 