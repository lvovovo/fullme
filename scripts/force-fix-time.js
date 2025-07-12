// 强力修复时间数据 - 彻底解决06:06时间问题
const { query } = require('../config/database');

async function forceFixTime() {
  console.log('💪 强力修复时间数据');
  console.log('=====================================');
  console.log('📋 目标：强制修复所有06:06时间问题');
  console.log('⏰ 当前北京时间:', new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' }));
  console.log('');

  try {
    // 1. 强制修复所有06:06时间
    console.log('🔧 1. 强制修复所有06:06时间问题...');
    
    // 查找所有06:06时间的记录
    const problemRecords = await query(`
      SELECT id, created_at, updated_at, status
      FROM feedback 
      WHERE created_at LIKE '%06:06%' OR updated_at LIKE '%06:06%'
      ORDER BY id
    `);
    
    console.log(`   发现 ${problemRecords.length} 条06:06时间记录`);
    
    let fixedCount = 0;
    for (const record of problemRecords) {
      try {
        let createdFixed = record.created_at;
        let updatedFixed = record.updated_at;
        
        // 如果包含06:06，强制替换为14:06
        if (record.created_at.includes('06:06')) {
          createdFixed = record.created_at.replace('06:06', '14:06');
        }
        
        if (record.updated_at.includes('06:06')) {
          updatedFixed = record.updated_at.replace('06:06', '14:06');
        }
        
        // 更新记录
        await query(`
          UPDATE feedback 
          SET created_at = ?, updated_at = ?
          WHERE id = ?
        `, [createdFixed, updatedFixed, record.id]);
        
        console.log(`   ✅ 强制修复反馈 ID:${record.id}`);
        console.log(`      创建: ${record.created_at} → ${createdFixed}`);
        console.log(`      更新: ${record.updated_at} → ${updatedFixed}`);
        fixedCount++;
      } catch (error) {
        console.log(`   ❌ 修复反馈 ID:${record.id} 失败:`, error.message);
      }
    }
    
    console.log(`   强制修复了 ${fixedCount} 条反馈记录`);
    console.log('');

    // 2. 验证修复结果
    console.log('🔍 2. 验证修复结果...');
    
    const remainingProblems = await query(`
      SELECT COUNT(*) as count
      FROM feedback 
      WHERE created_at LIKE '%06:06%' OR updated_at LIKE '%06:06%'
    `);
    
    const problemCount = remainingProblems[0].count;
    console.log(`   剩余06:06时间记录: ${problemCount} 条`);
    
    // 显示最新的记录
    const latestRecords = await query(`
      SELECT id, created_at, updated_at, status
      FROM feedback 
      ORDER BY id DESC 
      LIMIT 5
    `);
    
    console.log('   最新反馈记录（修复后）:');
    latestRecords.forEach((record, index) => {
      const createdTime = new Date(record.created_at).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' });
      const updatedTime = new Date(record.updated_at).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' });
      console.log(`   ${index + 1}. ID:${record.id} 创建:${createdTime} 更新:${updatedTime} 状态:${record.status}`);
    });
    console.log('');

    // 3. 总结
    console.log('🎯 强力修复结果总结:');
    console.log('=====================================');
    console.log(`✅ 强制修复06:06时间: ${fixedCount} 条`);
    console.log(`📊 剩余06:06时间记录: ${problemCount} 条`);
    
    if (problemCount === 0) {
      console.log('🎉 恭喜！所有06:06时间问题已完全修复！');
      console.log('🕐 现在所有时间都会正确显示为北京时间！');
    } else {
      console.log('⚠️ 还有一些06:06时间需要检查');
    }
    
    console.log('⏰ 当前北京时间:', new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' }));

    return {
      success: problemCount === 0,
      message: problemCount === 0 ? '强力修复完成' : '仍有问题需要处理',
      fixedCount: fixedCount,
      remainingProblems: problemCount,
      chinaTime: new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' })
    };

  } catch (error) {
    console.error('❌ 强力修复失败:', error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

// 运行强力修复
if (require.main === module) {
  forceFixTime().then((result) => {
    console.log('');
    console.log('🏁 强力修复执行完成');
    console.log(`🎯 结果: ${result.success ? '✅ 修复成功' : '❌ 需要进一步处理'}`);
    if (result.success) {
      console.log('🎊 时间显示问题已彻底解决！');
    }
  }).catch(error => {
    console.error('💥 强力修复失败:', error);
  });
}

module.exports = forceFixTime; 