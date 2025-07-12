const { query } = require('./config/database');
const { v4: uuidv4 } = require('uuid');

async function quickGenerate() {
  try {
    const newQR = uuidv4();
    
    await query(`
      INSERT INTO qr_codes (qr_code, room_id, store_id, status, created_at) 
      VALUES (?, 1, 1, 'active', CURRENT_TIMESTAMP)
    `, [newQR]);
    
    console.log('✅ 新二维码生成成功！');
    console.log('二维码:', newQR);
    console.log('测试链接: http://localhost:3000/public/feedback/' + newQR);
    console.log('');
    console.log('🎯 请复制上面的链接在浏览器中打开');
    console.log('✅ 这个二维码是永久有效的，不会过期！');
    
  } catch (error) {
    console.error('生成失败:', error.message);
  }
}

quickGenerate(); 