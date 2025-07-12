// 查找问题记录
const { query } = require('../config/database');

async function findProblem() {
  console.log('正在查找问题记录...');
  
  try {
    const problems = await query(`
      SELECT id, created_at, updated_at, handled_at
      FROM feedback 
      WHERE created_at LIKE '%06:%' 
         OR updated_at LIKE '%06:%' 
         OR handled_at LIKE '%06:%'
    `);
    
    console.log('问题记录数量:', problems.length);
    console.log('问题记录:');
    console.log(JSON.stringify(problems, null, 2));
    
    // 修复这些记录
    for (const record of problems) {
      let createdFixed = record.created_at;
      let updatedFixed = record.updated_at;
      let handledFixed = record.handled_at;
      
      if (record.created_at && record.created_at.includes('06:')) {
        createdFixed = record.created_at.replace(/06:(\d{2}:\d{2})/, '14:$1');
      }
      
      if (record.updated_at && record.updated_at.includes('06:')) {
        updatedFixed = record.updated_at.replace(/06:(\d{2}:\d{2})/, '14:$1');
      }
      
      if (record.handled_at && record.handled_at.includes('06:')) {
        handledFixed = record.handled_at.replace(/06:(\d{2}:\d{2})/, '14:$1');
      }
      
      console.log(`修复ID:${record.id}`);
      console.log(`创建: ${record.created_at} → ${createdFixed}`);
      console.log(`更新: ${record.updated_at} → ${updatedFixed}`);
      console.log(`处理: ${record.handled_at} → ${handledFixed}`);
      
      await query(`
        UPDATE feedback 
        SET created_at = ?, updated_at = ?, handled_at = ?
        WHERE id = ?
      `, [createdFixed, updatedFixed, handledFixed, record.id]);
    }
    
    console.log(`修复了 ${problems.length} 条记录`);
    
  } catch (error) {
    console.error('查找失败:', error.message);
  }
}

findProblem(); 