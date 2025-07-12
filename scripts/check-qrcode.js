// 检查二维码状态
const { query } = require('../config/database');

async function checkQRCode() {
  console.log('🔍 检查二维码状态');
  console.log('=====================================');
  
  const qrcode = '24608fb3-4d1f-46d8-b248-089ab633741';
  
  try {
    // 检查这个特定的二维码
    const qrData = await query(`
      SELECT qr.*, r.room_number, s.name as store_name
      FROM qr_codes qr
      LEFT JOIN rooms r ON qr.room_id = r.id
      LEFT JOIN stores s ON r.store_id = s.id
      WHERE qr.qr_code = ?
    `, [qrcode]);
    
    console.log(`检查二维码: ${qrcode}`);
    console.log(`查询结果数量: ${qrData.length}`);
    
    if (qrData.length > 0) {
      console.log('二维码详情:');
      console.log(JSON.stringify(qrData[0], null, 2));
    } else {
      console.log('❌ 该二维码在数据库中不存在！');
      
      // 列出所有现有的二维码
      const allQRs = await query('SELECT qr_code, room_id, status FROM qr_codes ORDER BY created_at DESC LIMIT 5');
      console.log('\n现有的二维码:');
      allQRs.forEach((qr, index) => {
        console.log(`${index + 1}. ${qr.qr_code} (房间ID:${qr.room_id}, 状态:${qr.status})`);
      });
    }
    
    // 检查控制器逻辑是否会正确处理
    console.log('\n🔧 检查控制器逻辑...');
    const testResult = await query(`
      SELECT r.*, s.name as store_name
      FROM qr_codes qr
      INNER JOIN rooms r ON qr.room_id = r.id
      INNER JOIN stores s ON r.store_id = s.id
      WHERE qr.qr_code = ? AND qr.status = 'active'
    `, [qrcode]);
    
    console.log(`控制器查询结果: ${testResult.length} 条记录`);
    
    if (testResult.length === 0) {
      console.log('❌ 控制器查询无结果，会显示"反馈链接无效"');
    } else {
      console.log('✅ 控制器查询正常');
    }
    
  } catch (error) {
    console.error('检查失败:', error.message);
  }
}

checkQRCode(); 