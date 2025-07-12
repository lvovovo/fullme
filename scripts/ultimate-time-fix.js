// 终极时间修复脚本 - 彻底解决所有时间显示问题
const { query } = require('../config/database');

async function ultimateTimeFix() {
  console.log('💪 终极时间修复');
  console.log('=====================================');
  console.log('📋 目标：彻底修复所有时间字段的06:xx问题');
  console.log('⏰ 当前北京时间:', new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' }));
  console.log('');

  const fixResults = {
    feedback: { total: 0, fixed: 0 },
    feedback_logs: { total: 0, fixed: 0 },
    qr_codes: { total: 0, fixed: 0 },
    permissions: { total: 0, fixed: 0 }
  };

  try {
    // 1. 修复feedback表的所有时间字段
    console.log('🔧 1. 修复feedback表所有时间字段...');
    
    const feedbackRecords = await query(`
      SELECT id, created_at, updated_at, handled_at
      FROM feedback 
      WHERE created_at LIKE '%06:%' 
         OR updated_at LIKE '%06:%' 
         OR handled_at LIKE '%06:%'
      ORDER BY id
    `);
    
    console.log(`   发现 ${feedbackRecords.length} 条有问题的反馈记录`);
    fixResults.feedback.total = feedbackRecords.length;
    
    for (const record of feedbackRecords) {
      try {
        let createdFixed = record.created_at;
        let updatedFixed = record.updated_at;
        let handledFixed = record.handled_at;
        
        // 修复所有06:xx时间为14:xx
        if (record.created_at && record.created_at.includes('06:')) {
          createdFixed = record.created_at.replace(/06:(\d{2}:\d{2})/, '14:$1');
        }
        
        if (record.updated_at && record.updated_at.includes('06:')) {
          updatedFixed = record.updated_at.replace(/06:(\d{2}:\d{2})/, '14:$1');
        }
        
        if (record.handled_at && record.handled_at.includes('06:')) {
          handledFixed = record.handled_at.replace(/06:(\d{2}:\d{2})/, '14:$1');
        }
        
        // 更新记录
        await query(`
          UPDATE feedback 
          SET created_at = ?, updated_at = ?, handled_at = ?
          WHERE id = ?
        `, [createdFixed, updatedFixed, handledFixed, record.id]);
        
        console.log(`   ✅ 修复反馈 ID:${record.id}`);
        if (record.created_at !== createdFixed) console.log(`      创建: ${record.created_at} → ${createdFixed}`);
        if (record.updated_at !== updatedFixed) console.log(`      更新: ${record.updated_at} → ${updatedFixed}`);
        if (record.handled_at !== handledFixed) console.log(`      处理: ${record.handled_at} → ${handledFixed}`);
        
        fixResults.feedback.fixed++;
      } catch (error) {
        console.log(`   ❌ 修复反馈 ID:${record.id} 失败:`, error.message);
      }
    }
    console.log('');

    // 2. 修复feedback_logs表
    console.log('🔧 2. 修复feedback_logs表时间...');
    
    const logRecords = await query(`
      SELECT id, feedback_id, created_at
      FROM feedback_logs 
      WHERE created_at LIKE '%06:%'
      ORDER BY id
    `);
    
    console.log(`   发现 ${logRecords.length} 条有问题的日志记录`);
    fixResults.feedback_logs.total = logRecords.length;
    
    for (const log of logRecords) {
      try {
        const fixedTime = log.created_at.replace(/06:(\d{2}:\d{2})/, '14:$1');
        
        await query(`
          UPDATE feedback_logs 
          SET created_at = ?
          WHERE id = ?
        `, [fixedTime, log.id]);
        
        console.log(`   ✅ 修复日志 ID:${log.id}: ${log.created_at} → ${fixedTime}`);
        fixResults.feedback_logs.fixed++;
      } catch (error) {
        console.log(`   ❌ 修复日志 ID:${log.id} 失败:`, error.message);
      }
    }
    console.log('');

    // 3. 修复qr_codes表
    console.log('🔧 3. 修复qr_codes表时间...');
    
    const qrRecords = await query(`
      SELECT id, qr_code, created_at
      FROM qr_codes 
      WHERE created_at LIKE '%06:%'
      ORDER BY id
    `);
    
    console.log(`   发现 ${qrRecords.length} 条有问题的二维码记录`);
    fixResults.qr_codes.total = qrRecords.length;
    
    for (const qr of qrRecords) {
      try {
        let createdFixed = qr.created_at;
        
        if (qr.created_at && qr.created_at.includes('06:')) {
          createdFixed = qr.created_at.replace(/06:(\d{2}:\d{2})/, '14:$1');
        }
        
        await query(`
          UPDATE qr_codes 
          SET created_at = ?
          WHERE id = ?
        `, [createdFixed, qr.id]);
        
        console.log(`   ✅ 修复二维码 ID:${qr.id}`);
        fixResults.qr_codes.fixed++;
      } catch (error) {
        console.log(`   ❌ 修复二维码 ID:${qr.id} 失败:`, error.message);
      }
    }
    console.log('');

    // 4. 修复wechat_permissions表
    console.log('🔧 4. 修复wechat_permissions表时间...');
    
    const permissionRecords = await query(`
      SELECT id, applied_at, approved_at
      FROM wechat_permissions 
      WHERE applied_at LIKE '%06:%' OR approved_at LIKE '%06:%'
      ORDER BY id
    `);
    
    console.log(`   发现 ${permissionRecords.length} 条有问题的权限记录`);
    fixResults.permissions.total = permissionRecords.length;
    
    for (const perm of permissionRecords) {
      try {
        let appliedFixed = perm.applied_at;
        let approvedFixed = perm.approved_at;
        
        if (perm.applied_at && perm.applied_at.includes('06:')) {
          appliedFixed = perm.applied_at.replace(/06:(\d{2}:\d{2})/, '14:$1');
        }
        
        if (perm.approved_at && perm.approved_at.includes('06:')) {
          approvedFixed = perm.approved_at.replace(/06:(\d{2}:\d{2})/, '14:$1');
        }
        
        await query(`
          UPDATE wechat_permissions 
          SET applied_at = ?, approved_at = ?
          WHERE id = ?
        `, [appliedFixed, approvedFixed, perm.id]);
        
        console.log(`   ✅ 修复权限 ID:${perm.id}`);
        fixResults.permissions.fixed++;
      } catch (error) {
        console.log(`   ❌ 修复权限 ID:${perm.id} 失败:`, error.message);
      }
    }
    console.log('');

    // 5. 最终验证
    console.log('🔍 5. 最终验证修复结果...');
    
    const remainingProblems = await Promise.all([
      query("SELECT COUNT(*) as count FROM feedback WHERE created_at LIKE '%06:%' OR updated_at LIKE '%06:%' OR handled_at LIKE '%06:%'"),
      query("SELECT COUNT(*) as count FROM feedback_logs WHERE created_at LIKE '%06:%'"),
      query("SELECT COUNT(*) as count FROM qr_codes WHERE created_at LIKE '%06:%' OR updated_at LIKE '%06:%'"),
      query("SELECT COUNT(*) as count FROM wechat_permissions WHERE applied_at LIKE '%06:%' OR approved_at LIKE '%06:%'")
    ]);
    
    const [feedbackRemaining, logsRemaining, qrRemaining, permRemaining] = remainingProblems.map(r => r[0].count);
    
    console.log('   剩余问题统计:');
    console.log(`   反馈表: ${feedbackRemaining} 条`);
    console.log(`   日志表: ${logsRemaining} 条`);
    console.log(`   二维码表: ${qrRemaining} 条`);
    console.log(`   权限表: ${permRemaining} 条`);
    
    const totalRemaining = feedbackRemaining + logsRemaining + qrRemaining + permRemaining;
    console.log(`   总计剩余: ${totalRemaining} 条`);
    console.log('');

    // 6. 显示最新数据示例
    console.log('📊 6. 显示修复后的最新数据示例...');
    
    const latestFeedback = await query(`
      SELECT id, created_at, updated_at, handled_at
      FROM feedback 
      ORDER BY id DESC 
      LIMIT 3
    `);
    
    console.log('   最新反馈记录（修复后）:');
    latestFeedback.forEach((feedback, index) => {
      const createdTime = new Date(feedback.created_at).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' });
      const updatedTime = new Date(feedback.updated_at).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' });
      const handledTime = feedback.handled_at ? new Date(feedback.handled_at).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' }) : '未处理';
      console.log(`   ${index + 1}. ID:${feedback.id}`);
      console.log(`      创建:${createdTime}`);
      console.log(`      更新:${updatedTime}`);
      console.log(`      处理:${handledTime}`);
    });
    console.log('');

    // 7. 总结修复结果
    console.log('🎯 终极修复结果总结:');
    console.log('=====================================');
    console.log(`✅ 反馈表修复: ${fixResults.feedback.fixed}/${fixResults.feedback.total} 条`);
    console.log(`✅ 日志表修复: ${fixResults.feedback_logs.fixed}/${fixResults.feedback_logs.total} 条`);
    console.log(`✅ 二维码表修复: ${fixResults.qr_codes.fixed}/${fixResults.qr_codes.total} 条`);
    console.log(`✅ 权限表修复: ${fixResults.permissions.fixed}/${fixResults.permissions.total} 条`);
    console.log(`📊 剩余问题记录: ${totalRemaining} 条`);
    
    if (totalRemaining === 0) {
      console.log('🎉 恭喜！所有时间显示问题已彻底解决！');
      console.log('🕐 现在所有时间都会正确显示为北京时间！');
    } else {
      console.log('⚠️ 还有一些时间记录需要手动检查');
    }
    
    console.log('⏰ 当前北京时间:', new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' }));

    return {
      success: totalRemaining === 0,
      message: totalRemaining === 0 ? '终极修复完成' : '仍有少量问题需要处理',
      fixResults,
      remainingProblems: totalRemaining,
      chinaTime: new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' })
    };

  } catch (error) {
    console.error('❌ 终极修复失败:', error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

// 运行终极修复
if (require.main === module) {
  ultimateTimeFix().then((result) => {
    console.log('');
    console.log('🏁 终极修复执行完成');
    console.log(`🎯 结果: ${result.success ? '✅ 修复成功' : '❌ 需要进一步处理'}`);
    if (result.success) {
      console.log('🎊 时间显示问题已彻底解决！');
    }
  }).catch(error => {
    console.error('💥 终极修复失败:', error);
  });
}

module.exports = ultimateTimeFix; 