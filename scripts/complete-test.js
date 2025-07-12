const axios = require('axios');
const { testWechatAuth } = require('./test-wechat-auth');

/**
 * 完整系统测试
 */
async function completeTest() {
  console.log('🔬 开始完整系统测试...\n');

  const baseURL = 'http://localhost:3000';
  let allTests = [];

  // === 第一部分：基础功能测试 ===
  console.log('📖 第一部分：基础功能测试');
  console.log('='.repeat(50));

  const basicTests = [
    { name: '服务器启动', url: '/', expected: 200 },
    { name: '权限申请页面', url: '/wechat/apply?openid=test_user_001', expected: 200 },
    { name: '配置指南页面', url: '/wechat/openid', expected: 200 },
    { name: 'CSS样式文件', url: '/css/wechat.css', expected: 200 },
  ];

  for (const test of basicTests) {
    try {
      const response = await axios.get(`${baseURL}${test.url}`, { 
        timeout: 5000,
        validateStatus: () => true 
      });
      
      const success = response.status === test.expected;
      allTests.push({
        category: '基础功能',
        name: test.name,
        status: success ? '✅ 通过' : '❌ 失败',
        details: `状态码: ${response.status}`
      });
      
      console.log(`${success ? '✅' : '❌'} ${test.name}: ${response.status}`);
    } catch (error) {
      allTests.push({
        category: '基础功能',
        name: test.name,
        status: '❌ 失败',
        details: error.message
      });
      console.log(`❌ ${test.name}: ${error.message}`);
    }
  }

  // === 第二部分：API功能测试 ===
  console.log('\n📡 第二部分：API功能测试');
  console.log('='.repeat(50));

  // 测试权限申请API
  console.log('测试权限申请API...');
  try {
    const testUser = {
      openid: 'test_complete_' + Date.now(),
      storeId: 1,
      realName: '完整测试用户',
      phone: '13900139000',
      reason: '完整功能测试',
      userInfo: {
        openid: 'test_complete_' + Date.now(),
        nickname: '完整测试',
        avatar_url: 'https://test.com/avatar.jpg',
        gender: 1,
        city: '北京',
        province: '北京',
        country: '中国'
      }
    };

    const response = await axios.post(`${baseURL}/wechat/apply`, testUser, {
      headers: { 'Content-Type': 'application/json' },
      timeout: 5000
    });

    const success = response.status === 200 && response.data.success;
    allTests.push({
      category: 'API功能',
      name: '权限申请API',
      status: success ? '✅ 通过' : '❌ 失败',
      details: success ? '申请提交成功' : (response.data?.message || '响应异常')
    });
    
    console.log(`${success ? '✅' : '❌'} 权限申请API: ${success ? '成功' : '失败'}`);
    
    // 测试重复申请（应该被拒绝）
    console.log('测试重复申请检查...');
    const duplicateResponse = await axios.post(`${baseURL}/wechat/apply`, testUser, {
      headers: { 'Content-Type': 'application/json' },
      timeout: 5000
    });

    const isDuplicateRejected = duplicateResponse.status === 200 && !duplicateResponse.data.success;
    allTests.push({
      category: 'API功能',
      name: '重复申请检查',
      status: isDuplicateRejected ? '✅ 通过' : '❌ 失败',
      details: isDuplicateRejected ? '正确拒绝重复申请' : '重复申请未被阻止'
    });
    
    console.log(`${isDuplicateRejected ? '✅' : '❌'} 重复申请检查: ${isDuplicateRejected ? '通过' : '失败'}`);

  } catch (error) {
    allTests.push({
      category: 'API功能',
      name: '权限申请API',
      status: '❌ 失败',
      details: error.message
    });
    console.log(`❌ 权限申请API: ${error.message}`);
  }

  // === 第三部分：数据库测试 ===
  console.log('\n🗄️  第三部分：数据库测试');
  console.log('='.repeat(50));

  try {
    const { query } = require('../config/database');
    
    // 测试数据库连接
    console.log('测试数据库连接...');
    const dbTest = await query('SELECT 1 as test');
    const dbConnected = dbTest && dbTest.length > 0;
    allTests.push({
      category: '数据库',
      name: '数据库连接',
      status: dbConnected ? '✅ 通过' : '❌ 失败',
      details: dbConnected ? '连接正常' : '连接失败'
    });
    console.log(`${dbConnected ? '✅' : '❌'} 数据库连接: ${dbConnected ? '正常' : '失败'}`);

    // 测试表结构
    console.log('检查表结构...');
    const tables = await query("SELECT name FROM sqlite_master WHERE type='table'");
    const hasWechatTable = tables.some(t => t.name === 'wechat_permissions');
    const hasRequestTable = tables.some(t => t.name === 'permission_requests');
    
    allTests.push({
      category: '数据库',
      name: '微信权限表',
      status: hasWechatTable ? '✅ 通过' : '❌ 失败',
      details: hasWechatTable ? '表存在' : '表不存在'
    });
    
    allTests.push({
      category: '数据库',
      name: '申请记录表',
      status: hasRequestTable ? '✅ 通过' : '❌ 失败',
      details: hasRequestTable ? '表存在' : '表不存在'
    });
    
    console.log(`${hasWechatTable ? '✅' : '❌'} 微信权限表: ${hasWechatTable ? '存在' : '不存在'}`);
    console.log(`${hasRequestTable ? '✅' : '❌'} 申请记录表: ${hasRequestTable ? '存在' : '不存在'}`);

    // 测试数据查询
    if (hasWechatTable) {
      console.log('测试数据查询...');
      const permissions = await query('SELECT COUNT(*) as count FROM wechat_permissions');
      const querySuccess = permissions && permissions.length > 0;
      allTests.push({
        category: '数据库',
        name: '数据查询',
        status: querySuccess ? '✅ 通过' : '❌ 失败',
        details: querySuccess ? `记录数: ${permissions[0].count}` : '查询失败'
      });
      console.log(`${querySuccess ? '✅' : '❌'} 数据查询: ${querySuccess ? '正常' : '失败'}`);
    }

  } catch (error) {
    allTests.push({
      category: '数据库',
      name: '数据库测试',
      status: '❌ 失败',
      details: error.message
    });
    console.log(`❌ 数据库测试: ${error.message}`);
  }

  // === 第四部分：微信授权测试 ===
  console.log('\n📱 第四部分：微信授权测试');
  console.log('='.repeat(50));

  try {
    await testWechatAuth();
    allTests.push({
      category: '微信功能',
      name: '授权流程测试',
      status: '✅ 通过',
      details: '授权URL生成和权限申请正常'
    });
  } catch (error) {
    allTests.push({
      category: '微信功能',
      name: '授权流程测试',
      status: '❌ 失败',
      details: error.message
    });
  }

  // === 测试结果汇总 ===
  console.log('\n📊 测试结果汇总');
  console.log('='.repeat(60));

  const categories = ['基础功能', 'API功能', '数据库', '微信功能'];
  categories.forEach(category => {
    const categoryTests = allTests.filter(t => t.category === category);
    if (categoryTests.length > 0) {
      console.log(`\n📋 ${category}:`);
      categoryTests.forEach(test => {
        console.log(`  ${test.status} ${test.name}: ${test.details}`);
      });
    }
  });

  const totalTests = allTests.length;
  const passedTests = allTests.filter(t => t.status.includes('✅')).length;
  const successRate = Math.round((passedTests / totalTests) * 100);

  console.log('\n' + '='.repeat(60));
  console.log(`🎯 测试统计: ${passedTests}/${totalTests} 通过 (${successRate}%)`);

  if (successRate >= 90) {
    console.log('🎉 系统运行优秀！所有功能正常工作！');
  } else if (successRate >= 80) {
    console.log('✅ 系统运行良好！');
  } else if (successRate >= 60) {
    console.log('⚠️  系统基本正常，但有部分问题需要检查');
  } else {
    console.log('❌ 系统存在较多问题，需要进行排查');
  }

  console.log('\n💡 下一步操作建议:');
  console.log('1. 🌐 浏览器测试: http://localhost:3000/wechat/apply');
  console.log('2. 📱 配置微信公众号: node scripts/setup-wechat-menu.js');
  console.log('3. 🔧 查看详细指南: cat WECHAT_PERMISSION_GUIDE.md');
  console.log('4. 🚀 部署到生产环境');

  return { totalTests, passedTests, successRate, allTests };
}

// 如果直接运行此脚本
if (require.main === module) {
  completeTest().then((result) => {
    console.log('\n✨ 完整测试完成');
    process.exit(result.successRate >= 80 ? 0 : 1);
  }).catch(error => {
    console.error('测试运行失败:', error);
    process.exit(1);
  });
}

module.exports = completeTest; 