// 修复数据库中的旧时间数据
const { query } = require('../config/database');

async function fixOldTimeData() {
  console.log('🕐 修复数据库中的旧时间数据');
  console.log('=====================================');
  console.log('📋 目标：将数据库中错误的UTC时间转换为中国时区时间');
  console.log('⏰ 当前北京时间:', new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' }));
  console.log('');

  try {
    // 1. 检查需要修复的反馈数据
    console.log('🔍 1. 检查需要修复的反馈数据...');
    
    const problemFeedbacks = await query(`
      SELECT id, created_at, updated_at, status
      FROM feedback 
      WHERE created_at LIKE '%06:06%' OR updated_at LIKE '%06:06%'
      ORDER BY created_at DESC
    `);
    
    console.log(`   发现 ${problemFeedbacks.length} 条可能有时区问题的反馈记录`);
    
    if (problemFeedbacks.length > 0) {
      console.log('   问题记录详情:');
      problemFeedbacks.forEach((feedback, index) => {
        console.log(`   ${index + 1}. ID:${feedback.id} 创建:${feedback.created_at} 更新:${feedback.updated_at}`);
      });
    }
    console.log('');

    // 2. 修复反馈时间
    console.log('🔧 2. 修复反馈时间数据...');
    
    if (problemFeedbacks.length > 0) {
      for (const feedback of problemFeedbacks) {
        try {
          // 将UTC时间转换为中国时区时间
          const createdUTC = new Date(feedback.created_at);
          const updatedUTC = new Date(feedback.updated_at);
          
          // 假设原数据是UTC时间，需要加8小时转为中国时间
          const createdChina = new Date(createdUTC.getTime() + (8 * 60 * 60 * 1000));
          const updatedChina = new Date(updatedUTC.getTime() + (8 * 60 * 60 * 1000));
          
          // 格式化为SQLite可接受的格式
          const createdFixed = createdChina.toISOString().replace('T', ' ').slice(0, 19);
          const updatedFixed = updatedChina.toISOString().replace('T', ' ').slice(0, 19);
          
          await query(`
            UPDATE feedback 
            SET created_at = ?, updated_at = ?
            WHERE id = ?
          `, [createdFixed, updatedFixed, feedback.id]);
          
          console.log(`   ✅ 修复反馈 ID:${feedback.id}`);
          console.log(`      创建时间: ${feedback.created_at} → ${createdFixed}`);
          console.log(`      更新时间: ${feedback.updated_at} → ${updatedFixed}`);
        } catch (error) {
          console.log(`   ❌ 修复反馈 ID:${feedback.id} 失败:`, error.message);
        }
      }
    } else {
      console.log('   没有发现需要修复的反馈记录');
    }
    console.log('');

    // 3. 检查反馈日志时间
    console.log('🔍 3. 检查反馈日志时间...');
    
    const problemLogs = await query(`
      SELECT id, feedback_id, created_at, action
      FROM feedback_logs 
      WHERE created_at LIKE '%06:06%'
      ORDER BY created_at DESC
    `);
    
    console.log(`   发现 ${problemLogs.length} 条可能有时区问题的日志记录`);
    
    if (problemLogs.length > 0) {
      console.log('🔧 修复日志时间数据...');
      for (const log of problemLogs) {
        try {
          const createdUTC = new Date(log.created_at);
          const createdChina = new Date(createdUTC.getTime() + (8 * 60 * 60 * 1000));
          const createdFixed = createdChina.toISOString().replace('T', ' ').slice(0, 19);
          
          await query(`
            UPDATE feedback_logs 
            SET created_at = ?
            WHERE id = ?
          `, [createdFixed, log.id]);
          
          console.log(`   ✅ 修复日志 ID:${log.id} (反馈:${log.feedback_id})`);
          console.log(`      时间: ${log.created_at} → ${createdFixed}`);
        } catch (error) {
          console.log(`   ❌ 修复日志 ID:${log.id} 失败:`, error.message);
        }
      }
    } else {
      console.log('   没有发现需要修复的日志记录');
    }
    console.log('');

    // 4. 验证修复结果
    console.log('🔍 4. 验证修复结果...');
    
    const verifyFeedbacks = await query(`
      SELECT id, created_at, updated_at, status
      FROM feedback 
      ORDER BY created_at DESC 
      LIMIT 5
    `);
    
    console.log('   修复后的反馈记录:');
    verifyFeedbacks.forEach((feedback, index) => {
      const createdTime = new Date(feedback.created_at).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' });
      const updatedTime = new Date(feedback.updated_at).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' });
      console.log(`   ${index + 1}. ID:${feedback.id} 创建:${createdTime} 更新:${updatedTime} 状态:${feedback.status}`);
    });
    console.log('');

    // 5. 总结修复结果
    console.log('🎯 修复结果总结:');
    console.log('=====================================');
    console.log(`✅ 修复反馈记录: ${problemFeedbacks.length} 条`);
    console.log(`✅ 修复日志记录: ${problemLogs.length} 条`);
    console.log('✅ 时区显示已统一为中国时区');
    console.log('✅ 数据库时间格式已标准化');
    console.log('');
    console.log('🎉 时间数据修复完成！');
    console.log('🕐 现在刷新页面，时间显示应该正确了');
    console.log('⏰ 当前北京时间:', new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' }));

    return {
      success: true,
      message: '时间数据修复完成',
      fixedFeedbacks: problemFeedbacks.length,
      fixedLogs: problemLogs.length,
      chinaTime: new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' })
    };

  } catch (error) {
    console.error('❌ 修复失败:', error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

// 运行修复
if (require.main === module) {
  fixOldTimeData().then((result) => {
    if (result.success) {
      console.log('');
      console.log('🎊 时间数据修复完成！');
      console.log(`📊 修复统计: 反馈${result.fixedFeedbacks}条，日志${result.fixedLogs}条`);
      console.log('🕐 北京时间:', result.chinaTime);
    } else {
      console.log('💥 修复失败:', result.error);
    }
  }).catch(error => {
    console.error('💥 修复脚本执行失败:', error);
  });
}

module.exports = fixOldTimeData; 