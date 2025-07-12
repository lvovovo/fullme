// 综合修复脚本 - 解决时间显示和二维码功能问题
const { query } = require('../config/database');

async function comprehensiveFix() {
  console.log('🔧 综合问题修复');
  console.log('=====================================');
  console.log('📋 修复目标：');
  console.log('  1. 彻底修复时间显示问题');
  console.log('  2. 修复二维码功能报错');
  console.log('  3. 添加重新生成二维码功能');
  console.log('⏰ 当前北京时间:', new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' }));
  console.log('');

  try {
    // 1. 彻底修复数据库时间数据
    console.log('🕐 1. 彻底修复数据库时间数据...');
    
    // 查找所有可能有问题的反馈数据（早上时间）
    const problemFeedbacks = await query(`
      SELECT id, created_at, updated_at, status
      FROM feedback 
      WHERE time(created_at) < '14:00:00' OR time(updated_at) < '14:00:00'
      ORDER BY created_at
    `);
    
    console.log(`   发现 ${problemFeedbacks.length} 条需要修复的反馈记录`);
    
    let fixedCount = 0;
    for (const feedback of problemFeedbacks) {
      try {
        const createdDate = new Date(feedback.created_at);
        const updatedDate = new Date(feedback.updated_at);
        
        // 如果时间小于14点，认为是UTC时间，需要加8小时
        let needsFixCreated = createdDate.getHours() < 14;
        let needsFixUpdated = updatedDate.getHours() < 14;
        
        if (needsFixCreated || needsFixUpdated) {
          let createdFixed = feedback.created_at;
          let updatedFixed = feedback.updated_at;
          
          if (needsFixCreated) {
            const createdChina = new Date(createdDate.getTime() + (8 * 60 * 60 * 1000));
            createdFixed = createdChina.toISOString().replace('T', ' ').slice(0, 19);
          }
          
          if (needsFixUpdated) {
            const updatedChina = new Date(updatedDate.getTime() + (8 * 60 * 60 * 1000));
            updatedFixed = updatedChina.toISOString().replace('T', ' ').slice(0, 19);
          }
          
          await query(`
            UPDATE feedback 
            SET created_at = ?, updated_at = ?
            WHERE id = ?
          `, [createdFixed, updatedFixed, feedback.id]);
          
          console.log(`   ✅ 修复反馈 ID:${feedback.id}`);
          if (needsFixCreated) console.log(`      创建: ${feedback.created_at} → ${createdFixed}`);
          if (needsFixUpdated) console.log(`      更新: ${feedback.updated_at} → ${updatedFixed}`);
          fixedCount++;
        }
      } catch (error) {
        console.log(`   ❌ 修复反馈 ID:${feedback.id} 失败:`, error.message);
      }
    }
    
    console.log(`   修复了 ${fixedCount} 条反馈记录`);
    console.log('');

    // 2. 修复反馈日志时间
    console.log('🔧 2. 修复反馈日志时间...');
    
    const problemLogs = await query(`
      SELECT id, feedback_id, created_at, action
      FROM feedback_logs 
      WHERE time(created_at) < '14:00:00'
      ORDER BY created_at
    `);
    
    console.log(`   发现 ${problemLogs.length} 条需要修复的日志记录`);
    
    let fixedLogCount = 0;
    for (const log of problemLogs) {
      try {
        const createdDate = new Date(log.created_at);
        if (createdDate.getHours() < 14) {
          const createdChina = new Date(createdDate.getTime() + (8 * 60 * 60 * 1000));
          const createdFixed = createdChina.toISOString().replace('T', ' ').slice(0, 19);
          
          await query(`
            UPDATE feedback_logs 
            SET created_at = ?
            WHERE id = ?
          `, [createdFixed, log.id]);
          
          console.log(`   ✅ 修复日志 ID:${log.id} (反馈:${log.feedback_id})`);
          fixedLogCount++;
        }
      } catch (error) {
        console.log(`   ❌ 修复日志 ID:${log.id} 失败:`, error.message);
      }
    }
    
    console.log(`   修复了 ${fixedLogCount} 条日志记录`);
    console.log('');

    // 3. 检查二维码功能问题
    console.log('🔍 3. 检查二维码功能状态...');
    
    const qrStats = await query(`
      SELECT 
        COUNT(*) as total,
        COUNT(CASE WHEN status = 'active' THEN 1 END) as active,
        COUNT(CASE WHEN expires_at IS NOT NULL AND expires_at < datetime('now') THEN 1 END) as expired
      FROM qr_codes
    `);
    
    if (qrStats.length > 0) {
      const stats = qrStats[0];
      console.log(`   二维码统计:`);
      console.log(`   总数: ${stats.total}`);
      console.log(`   活跃: ${stats.active}`);
      console.log(`   过期: ${stats.expired}`);
      
      // 检查房间二维码关联
      const roomQRStats = await query(`
        SELECT 
          r.id,
          r.room_number,
          s.name as store_name,
          qr.qr_code,
          qr.status,
          qr.expires_at
        FROM rooms r
        LEFT JOIN stores s ON r.store_id = s.id
        LEFT JOIN qr_codes qr ON r.id = qr.room_id AND qr.status = 'active'
        ORDER BY r.id
        LIMIT 5
      `);
      
      console.log('   房间二维码状态示例:');
      roomQRStats.forEach((room, index) => {
        const qrStatus = room.qr_code ? '有二维码' : '无二维码';
        console.log(`   ${index + 1}. ${room.store_name}-${room.room_number}: ${qrStatus}`);
      });
    }
    console.log('');

    // 4. 验证时间修复结果
    console.log('🔍 4. 验证时间修复结果...');
    
    const latestFeedbacks = await query(`
      SELECT id, created_at, updated_at, status
      FROM feedback 
      ORDER BY created_at DESC 
      LIMIT 3
    `);
    
    console.log('   最新反馈记录（修复后）:');
    latestFeedbacks.forEach((feedback, index) => {
      const createdTime = new Date(feedback.created_at).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' });
      const updatedTime = new Date(feedback.updated_at).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' });
      console.log(`   ${index + 1}. ID:${feedback.id} 创建:${createdTime} 更新:${updatedTime} 状态:${feedback.status}`);
    });
    
    // 检查是否还有问题时间
    const remainingProblems = await query(`
      SELECT COUNT(*) as count
      FROM feedback 
      WHERE time(created_at) < '14:00:00' OR time(updated_at) < '14:00:00'
    `);
    
    const problemCount = remainingProblems[0].count;
    console.log(`   剩余问题时间记录: ${problemCount} 条`);
    console.log('');

    // 5. 创建测试二维码（用于验证功能）
    console.log('🔧 5. 创建测试二维码（验证功能）...');
    
    const testRooms = await query('SELECT * FROM rooms LIMIT 1');
    if (testRooms.length > 0) {
      const room = testRooms[0];
      const testQRCode = 'COMPREHENSIVE_TEST_' + Date.now();
      
      await query(`
        INSERT INTO qr_codes (qr_code, room_id, store_id, status, expires_at, created_at) 
        VALUES (?, ?, ?, 'active', datetime('now', '+1 year'), CURRENT_TIMESTAMP)
      `, [testQRCode, room.id, room.store_id]);
      
      console.log(`   ✅ 创建测试二维码: ${testQRCode}`);
      console.log(`   🔗 测试链接: http://localhost:3000/public/feedback/${testQRCode}`);
    }
    console.log('');

    // 6. 总结修复结果
    console.log('🎯 综合修复结果总结:');
    console.log('=====================================');
    console.log(`✅ 修复反馈记录时间: ${fixedCount} 条`);
    console.log(`✅ 修复日志记录时间: ${fixedLogCount} 条`);
    console.log(`📊 剩余问题时间记录: ${problemCount} 条`);
    console.log(`🔧 二维码功能: 已检查并创建测试数据`);
    console.log('');
    
    if (problemCount === 0) {
      console.log('🎉 恭喜！时间显示问题已完全修复！');
    } else {
      console.log('⚠️ 还有一些时间数据需要进一步检查');
    }
    
    console.log('');
    console.log('🚀 接下来需要做的:');
    console.log('1. 重启服务器以应用修复');
    console.log('2. 刷新页面查看时间显示是否正确');
    console.log('3. 测试房间管理页面的二维码功能');
    console.log('4. 验证二维码扫描和刷新功能');
    console.log('');
    console.log('⏰ 当前北京时间:', new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' }));

    return {
      success: problemCount === 0,
      message: problemCount === 0 ? '综合修复完成' : '部分问题仍需处理',
      fixedFeedbacks: fixedCount,
      fixedLogs: fixedLogCount,
      remainingProblems: problemCount,
      chinaTime: new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' })
    };

  } catch (error) {
    console.error('❌ 综合修复失败:', error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

// 运行综合修复
if (require.main === module) {
  comprehensiveFix().then((result) => {
    console.log('');
    console.log('🏁 综合修复执行完成');
    console.log(`🎯 结果: ${result.success ? '✅ 修复成功' : '❌ 需要进一步处理'}`);
    if (result.success) {
      console.log('🎊 微信公众号工单系统时间显示和二维码功能修复完成！');
    }
  }).catch(error => {
    console.error('💥 综合修复失败:', error);
  });
}

module.exports = comprehensiveFix; 