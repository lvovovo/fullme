// 全面修复所有时间数据
const { query } = require('../config/database');

async function fixAllTimeData() {
  console.log('🕐 全面修复所有时间数据');
  console.log('=====================================');
  console.log('📋 目标：修复数据库中所有错误的时间数据');
  console.log('⏰ 当前北京时间:', new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' }));
  console.log('');

  try {
    // 1. 修复所有早于14:00的反馈数据（假设都是UTC时间需要转换）
    console.log('🔧 1. 修复反馈数据时间...');
    
    const allFeedbacks = await query(`
      SELECT id, created_at, updated_at, status
      FROM feedback 
      ORDER BY created_at
    `);
    
    console.log(`   找到 ${allFeedbacks.length} 条反馈记录`);
    
    let fixedCount = 0;
    for (const feedback of allFeedbacks) {
      try {
        const createdDate = new Date(feedback.created_at);
        const updatedDate = new Date(feedback.updated_at);
        
        // 检查是否需要修复（如果小时数小于14，可能是UTC时间）
        const needsFix = createdDate.getHours() < 14 || updatedDate.getHours() < 14;
        
        if (needsFix) {
          // 转换为中国时区
          const createdChina = new Date(createdDate.getTime() + (8 * 60 * 60 * 1000));
          const updatedChina = new Date(updatedDate.getTime() + (8 * 60 * 60 * 1000));
          
          // 格式化为SQLite格式
          const createdFixed = createdChina.toISOString().replace('T', ' ').slice(0, 19);
          const updatedFixed = updatedChina.toISOString().replace('T', ' ').slice(0, 19);
          
          await query(`
            UPDATE feedback 
            SET created_at = ?, updated_at = ?
            WHERE id = ?
          `, [createdFixed, updatedFixed, feedback.id]);
          
          console.log(`   ✅ 修复反馈 ID:${feedback.id}`);
          console.log(`      创建: ${feedback.created_at} → ${createdFixed}`);
          console.log(`      更新: ${feedback.updated_at} → ${updatedFixed}`);
          fixedCount++;
        }
      } catch (error) {
        console.log(`   ❌ 修复反馈 ID:${feedback.id} 失败:`, error.message);
      }
    }
    
    console.log(`   修复了 ${fixedCount} 条反馈记录`);
    console.log('');

    // 2. 修复反馈日志数据
    console.log('🔧 2. 修复反馈日志时间...');
    
    const allLogs = await query(`
      SELECT id, feedback_id, created_at, action
      FROM feedback_logs 
      ORDER BY created_at
    `);
    
    console.log(`   找到 ${allLogs.length} 条日志记录`);
    
    let fixedLogCount = 0;
    for (const log of allLogs) {
      try {
        const createdDate = new Date(log.created_at);
        
        // 检查是否需要修复
        const needsFix = createdDate.getHours() < 14;
        
        if (needsFix) {
          const createdChina = new Date(createdDate.getTime() + (8 * 60 * 60 * 1000));
          const createdFixed = createdChina.toISOString().replace('T', ' ').slice(0, 19);
          
          await query(`
            UPDATE feedback_logs 
            SET created_at = ?
            WHERE id = ?
          `, [createdFixed, log.id]);
          
          console.log(`   ✅ 修复日志 ID:${log.id} (反馈:${log.feedback_id})`);
          console.log(`      时间: ${log.created_at} → ${createdFixed}`);
          fixedLogCount++;
        }
      } catch (error) {
        console.log(`   ❌ 修复日志 ID:${log.id} 失败:`, error.message);
      }
    }
    
    console.log(`   修复了 ${fixedLogCount} 条日志记录`);
    console.log('');

    // 3. 修复二维码时间
    console.log('🔧 3. 修复二维码时间...');
    
    const allQRCodes = await query(`
      SELECT id, qr_code, created_at, expires_at
      FROM qr_codes 
      ORDER BY created_at
    `);
    
    console.log(`   找到 ${allQRCodes.length} 条二维码记录`);
    
    let fixedQRCount = 0;
    for (const qr of allQRCodes) {
      try {
        const createdDate = new Date(qr.created_at);
        const needsFix = createdDate.getHours() < 14;
        
        if (needsFix) {
          const createdChina = new Date(createdDate.getTime() + (8 * 60 * 60 * 1000));
          const createdFixed = createdChina.toISOString().replace('T', ' ').slice(0, 19);
          
          // 如果有过期时间，也修复它
          let expiresFixed = qr.expires_at;
          if (qr.expires_at) {
            const expiresDate = new Date(qr.expires_at);
            if (expiresDate.getHours() < 14) {
              const expiresChina = new Date(expiresDate.getTime() + (8 * 60 * 60 * 1000));
              expiresFixed = expiresChina.toISOString().replace('T', ' ').slice(0, 19);
            }
          }
          
          await query(`
            UPDATE qr_codes 
            SET created_at = ?, expires_at = ?
            WHERE id = ?
          `, [createdFixed, expiresFixed, qr.id]);
          
          console.log(`   ✅ 修复二维码 ID:${qr.id}`);
          fixedQRCount++;
        }
      } catch (error) {
        console.log(`   ❌ 修复二维码 ID:${qr.id} 失败:`, error.message);
      }
    }
    
    console.log(`   修复了 ${fixedQRCount} 条二维码记录`);
    console.log('');

    // 4. 验证修复结果
    console.log('🔍 4. 验证修复结果...');
    
    const verifyFeedbacks = await query(`
      SELECT id, created_at, updated_at, status
      FROM feedback 
      ORDER BY created_at DESC 
      LIMIT 5
    `);
    
    console.log('   修复后的反馈记录（显示时间）:');
    verifyFeedbacks.forEach((feedback, index) => {
      const createdTime = new Date(feedback.created_at).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' });
      const updatedTime = new Date(feedback.updated_at).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' });
      console.log(`   ${index + 1}. ID:${feedback.id} 创建:${createdTime} 更新:${updatedTime} 状态:${feedback.status}`);
    });
    console.log('');

    // 5. 检查是否还有问题时间
    const problemCheck = await query(`
      SELECT COUNT(*) as count
      FROM feedback 
      WHERE time(created_at) < '14:00:00' OR time(updated_at) < '14:00:00'
    `);
    
    const remainingProblems = problemCheck[0].count;
    console.log(`   剩余问题时间记录: ${remainingProblems} 条`);

    console.log('');
    console.log('🎯 全面修复结果总结:');
    console.log('=====================================');
    console.log(`✅ 修复反馈记录: ${fixedCount} 条`);
    console.log(`✅ 修复日志记录: ${fixedLogCount} 条`);
    console.log(`✅ 修复二维码记录: ${fixedQRCount} 条`);
    console.log(`📊 剩余问题记录: ${remainingProblems} 条`);
    console.log('');
    
    if (remainingProblems === 0) {
      console.log('🎉 恭喜！所有时间数据已完全修复！');
      console.log('🕐 现在所有时间都会正确显示为北京时间！');
    } else {
      console.log('⚠️ 还有一些时间数据需要手动检查');
    }
    
    console.log('⏰ 当前北京时间:', new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' }));

    return {
      success: remainingProblems === 0,
      message: remainingProblems === 0 ? '全部修复完成' : '部分数据仍需检查',
      fixedFeedbacks: fixedCount,
      fixedLogs: fixedLogCount,
      fixedQRCodes: fixedQRCount,
      remainingProblems: remainingProblems,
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

// 运行全面修复
if (require.main === module) {
  fixAllTimeData().then((result) => {
    if (result.success) {
      console.log('');
      console.log('🎊 全面时间数据修复成功！');
      console.log(`📊 修复统计: 反馈${result.fixedFeedbacks}条，日志${result.fixedLogs}条，二维码${result.fixedQRCodes}条`);
      console.log('🕐 北京时间:', result.chinaTime);
    } else {
      console.log('💥 修复失败:', result.error);
    }
  }).catch(error => {
    console.error('💥 修复脚本执行失败:', error);
  });
}

module.exports = fixAllTimeData; 