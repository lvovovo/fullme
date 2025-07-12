// 验证修复结果
const { query } = require('../config/database');

async function verifyFix() {
  console.log('🔍 验证修复结果');
  console.log('=====================================');
  
  try {
    // 检查feedback表
    const feedbackProblems = await query(`
      SELECT COUNT(*) as count 
      FROM feedback 
      WHERE created_at LIKE '%06:%' 
         OR updated_at LIKE '%06:%' 
         OR handled_at LIKE '%06:%'
    `);
    
    console.log(`反馈表剩余问题: ${feedbackProblems[0].count} 条`);
    
    // 显示最新记录
    const latestFeedback = await query(`
      SELECT id, created_at, updated_at, handled_at
      FROM feedback 
      ORDER BY id DESC 
      LIMIT 3
    `);
    
    console.log('最新反馈记录:');
    latestFeedback.forEach((feedback, index) => {
      const createdTime = new Date(feedback.created_at).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' });
      const updatedTime = new Date(feedback.updated_at).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' });
      const handledTime = feedback.handled_at ? new Date(feedback.handled_at).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' }) : '未处理';
      console.log(`${index + 1}. ID:${feedback.id}`);
      console.log(`   创建: ${createdTime}`);
      console.log(`   更新: ${updatedTime}`);
      console.log(`   处理: ${handledTime}`);
    });
    
    // 检查二维码
    const qrCount = await query('SELECT COUNT(*) as count FROM qr_codes');
    console.log(`二维码总数: ${qrCount[0].count}`);
    
    if (feedbackProblems[0].count === 0) {
      console.log('');
      console.log('🎉 所有时间问题已修复！');
    } else {
      console.log('');
      console.log('⚠️ 还有时间问题需要处理');
    }
    
  } catch (error) {
    console.error('验证失败:', error.message);
  }
}

verifyFix(); 