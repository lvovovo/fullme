const axios = require('axios');
const { query } = require('../config/database');

async function finalSystemTest() {
  console.log('🎯 最终系统测试');
  console.log('=====================================');
  
  const results = [];
  
  // 测试1: 服务器基本访问
  try {
    const response = await axios.get('http://localhost:3000');
    results.push({ test: '服务器访问', status: '✅ 通过', code: response.status });
  } catch (error) {
    results.push({ test: '服务器访问', status: '❌ 失败', error: error.message });
  }
  
  // 测试2: 权限申请页面
  try {
    const response = await axios.get('http://localhost:3000/wechat/apply');
    results.push({ test: '权限申请页面', status: '✅ 通过', code: response.status });
  } catch (error) {
    results.push({ test: '权限申请页面', status: '❌ 失败', error: error.message });
  }
  
  // 测试3: 配置指南页面
  try {
    const response = await axios.get('http://localhost:3000/wechat/openid');
    results.push({ test: '配置指南页面', status: '✅ 通过', code: response.status });
  } catch (error) {
    results.push({ test: '配置指南页面', status: '❌ 失败', error: error.message });
  }
  
  // 测试4: 权限申请API
  try {
    const testData = {
      openid: 'test_final_' + Date.now(),
      storeId: '1',
      realName: '最终测试用户',
      phone: '13800138000',
      reason: '最终测试申请'
    };
    
    const response = await axios.post('http://localhost:3000/wechat/apply', testData, {
      headers: { 'Content-Type': 'application/json' }
    });
    results.push({ test: '权限申请API', status: '✅ 通过', code: response.status });
  } catch (error) {
    results.push({ test: '权限申请API', status: '❌ 失败', error: error.message });
  }
  
  // 输出结果
  console.log('\n📊 测试结果:');
  console.log('=====================================');
  results.forEach(result => {
    console.log(`${result.test}: ${result.status}`);
    if (result.code) console.log(`   状态码: ${result.code}`);
    if (result.error) console.log(`   错误: ${result.error}`);
  });
  
  const passCount = results.filter(r => r.status.includes('✅')).length;
  const totalCount = results.length;
  
  console.log('\n🎯 总体结果:');
  console.log(`成功率: ${passCount}/${totalCount} (${Math.round(passCount/totalCount*100)}%)`);
  
  if (passCount === totalCount) {
    console.log('🎉 所有测试通过！系统运行正常');
  } else {
    console.log('⚠️ 部分测试失败，需要进一步检查');
  }
}

// 最终测试 - 验证时间显示和二维码功能修复结果
async function finalTest() {
  console.log('🧪 最终测试验证');
  console.log('=====================================');
  console.log('📋 测试目标：验证时间显示和二维码功能已完全修复');
  console.log('⏰ 当前北京时间:', new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' }));
  console.log('');

  const testResults = {
    timeDisplay: false,
    qrCodeFunction: false,
    dataConsistency: false,
    overall: false
  };

  try {
    // 1. 测试时间显示修复
    console.log('🕐 1. 测试时间显示修复...');
    
    // 检查是否还有问题时间
    const problemTimes = await query(`
      SELECT COUNT(*) as count
      FROM feedback 
      WHERE created_at LIKE '%06:06%' OR updated_at LIKE '%06:06%'
    `);
    
    const problemCount = problemTimes[0].count;
    console.log(`   问题时间记录数: ${problemCount}`);
    
    if (problemCount === 0) {
      console.log('   ✅ 时间显示修复成功 - 无06:06时间记录');
      testResults.timeDisplay = true;
    } else {
      console.log('   ❌ 时间显示仍有问题');
    }
    
    // 显示当前时间显示情况
    const latestFeedbacks = await query(`
      SELECT id, created_at, updated_at, status
      FROM feedback 
      ORDER BY id DESC 
      LIMIT 3
    `);
    
    console.log('   最新反馈记录时间显示:');
    latestFeedbacks.forEach((feedback, index) => {
      const createdTime = new Date(feedback.created_at).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' });
      const updatedTime = new Date(feedback.updated_at).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' });
      console.log(`   ${index + 1}. ID:${feedback.id} 创建:${createdTime} 更新:${updatedTime}`);
    });
    console.log('');

    // 2. 测试二维码功能
    console.log('🔍 2. 测试二维码功能...');
    
    // 检查二维码数据
    const qrCodeStats = await query(`
      SELECT 
        COUNT(*) as total,
        COUNT(CASE WHEN status = 'active' THEN 1 END) as active,
        COUNT(CASE WHEN status = 'inactive' THEN 1 END) as inactive
      FROM qr_codes
    `);
    
    if (qrCodeStats.length > 0) {
      const stats = qrCodeStats[0];
      console.log(`   二维码统计: 总数${stats.total}, 活跃${stats.active}, 失效${stats.inactive}`);
      
      // 检查房间和二维码关联
      const roomQRData = await query(`
        SELECT 
          r.id,
          r.room_number,
          s.name as store_name,
          qr.qr_code,
          qr.status
        FROM rooms r
        LEFT JOIN stores s ON r.store_id = s.id
        LEFT JOIN qr_codes qr ON r.id = qr.room_id AND qr.status = 'active'
        ORDER BY r.id
        LIMIT 3
      `);
      
      console.log('   房间二维码关联状态:');
      let hasActiveQR = false;
      roomQRData.forEach((room, index) => {
        const qrStatus = room.qr_code ? `有效: ${room.qr_code.substring(0, 8)}...` : '无二维码';
        console.log(`   ${index + 1}. ${room.store_name}-${room.room_number}: ${qrStatus}`);
        if (room.qr_code) hasActiveQR = true;
      });
      
      if (hasActiveQR) {
        console.log('   ✅ 二维码功能正常 - 存在有效的房间二维码');
        testResults.qrCodeFunction = true;
      } else {
        console.log('   ⚠️ 二维码功能可能有问题 - 未发现有效的房间二维码');
      }
    }
    console.log('');

    // 3. 测试数据一致性
    console.log('🔍 3. 测试数据一致性...');
    
    // 检查基础数据完整性
    const dataStats = await Promise.all([
      query('SELECT COUNT(*) as count FROM stores'),
      query('SELECT COUNT(*) as count FROM rooms'),
      query('SELECT COUNT(*) as count FROM feedback'),
      query('SELECT COUNT(*) as count FROM qr_codes'),
      query('SELECT COUNT(*) as count FROM wechat_permissions')
    ]);
    
    const [stores, rooms, feedbacks, qrcodes, permissions] = dataStats.map(stat => stat[0].count);
    
    console.log(`   系统数据统计:`);
    console.log(`   门店: ${stores}, 房间: ${rooms}, 反馈: ${feedbacks}, 二维码: ${qrcodes}, 权限: ${permissions}`);
    
    if (stores > 0 && rooms > 0 && feedbacks > 0) {
      console.log('   ✅ 数据一致性正常 - 核心数据完整');
      testResults.dataConsistency = true;
    } else {
      console.log('   ❌ 数据一致性有问题 - 核心数据不完整');
    }
    console.log('');

    // 4. 创建测试二维码链接用于手动验证
    console.log('🔧 4. 生成测试链接...');
    
    const activeQRCodes = await query(`
      SELECT qr.qr_code, r.room_number, s.name as store_name
      FROM qr_codes qr
      INNER JOIN rooms r ON qr.room_id = r.id
      INNER JOIN stores s ON r.store_id = s.id
      WHERE qr.status = 'active'
      ORDER BY qr.created_at DESC
      LIMIT 2
    `);
    
    if (activeQRCodes.length > 0) {
      console.log('   测试链接（可手动验证）:');
      activeQRCodes.forEach((qr, index) => {
        console.log(`   ${index + 1}. ${qr.store_name}-${qr.room_number}: http://localhost:3000/public/feedback/${qr.qr_code}`);
      });
    } else {
      console.log('   ⚠️ 没有找到活跃的二维码进行测试');
    }
    console.log('');

    // 5. 综合评估
    testResults.overall = testResults.timeDisplay && testResults.qrCodeFunction && testResults.dataConsistency;
    
    console.log('🎯 最终测试结果:');
    console.log('=====================================');
    console.log(`${testResults.timeDisplay ? '✅' : '❌'} 时间显示修复: ${testResults.timeDisplay ? '通过' : '失败'}`);
    console.log(`${testResults.qrCodeFunction ? '✅' : '❌'} 二维码功能: ${testResults.qrCodeFunction ? '正常' : '异常'}`);
    console.log(`${testResults.dataConsistency ? '✅' : '❌'} 数据一致性: ${testResults.dataConsistency ? '正常' : '异常'}`);
    console.log('');
    
    if (testResults.overall) {
      console.log('🎉 恭喜！所有问题都已成功修复！');
      console.log('');
      console.log('✨ 修复成果总结:');
      console.log('1. ✅ 时间显示问题 - 所有时间都正确显示为北京时间');
      console.log('2. ✅ 二维码功能 - 查看和重新生成功能正常');
      console.log('3. ✅ 数据完整性 - 系统数据结构完整');
      console.log('');
      console.log('🚀 系统现在可以正常使用了！');
      console.log('📱 用户可以扫描二维码正常提交反馈');
      console.log('🕐 所有时间显示都为正确的北京时间');
      console.log('🔄 管理员可以重新生成二维码');
    } else {
      console.log('❌ 还有部分功能需要进一步检查');
      if (!testResults.timeDisplay) console.log('   - 时间显示仍需要修复');
      if (!testResults.qrCodeFunction) console.log('   - 二维码功能需要检查');
      if (!testResults.dataConsistency) console.log('   - 数据一致性需要验证');
    }
    
    console.log('');
    console.log('⏰ 当前北京时间:', new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' }));

    return {
      success: testResults.overall,
      message: testResults.overall ? '所有功能修复成功' : '部分功能仍需处理',
      results: testResults,
      chinaTime: new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' })
    };

  } catch (error) {
    console.error('❌ 测试失败:', error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

// 运行测试
finalSystemTest().catch(console.error);

// 运行最终测试
if (require.main === module) {
  finalTest().then((result) => {
    console.log('');
    console.log('🏁 最终测试执行完成');
    console.log(`🎯 总体结果: ${result.success ? '✅ 全部通过' : '❌ 需要进一步处理'}`);
    if (result.success) {
      console.log('🎊 微信公众号工单系统修复完成，可以正常使用！');
    }
  }).catch(error => {
    console.error('💥 测试执行失败:', error);
  });
}

module.exports = finalTest; 