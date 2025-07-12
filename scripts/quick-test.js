const axios = require('axios');

/**
 * 快速系统测试
 */
async function quickTest() {
  console.log('🧪 开始快速系统测试...\n');

  const baseURL = 'http://localhost:3000';
  const tests = [];

  try {
    // 测试1: 服务器基本功能
    console.log('1️⃣ 测试服务器基本功能');
    try {
      const response = await axios.get(`${baseURL}/`, { timeout: 5000 });
      tests.push({ name: '服务器访问', status: '✅ 通过', details: `状态码: ${response.status}` });
    } catch (error) {
      tests.push({ name: '服务器访问', status: '❌ 失败', details: error.message });
    }

    // 测试2: 微信权限申请页面（带OpenID）
    console.log('2️⃣ 测试微信权限申请页面');
    try {
      const response = await axios.get(`${baseURL}/wechat/apply?openid=test_user_001`, { 
        timeout: 5000,
        validateStatus: () => true // 接受所有状态码
      });
      if (response.status === 200) {
        tests.push({ name: '权限申请页面', status: '✅ 通过', details: `页面正常加载` });
      } else if (response.status === 302) {
        tests.push({ name: '权限申请页面', status: '🔄 重定向', details: `重定向到: ${response.headers.location || '微信授权'}` });
      } else {
        tests.push({ name: '权限申请页面', status: '⚠️  异常', details: `状态码: ${response.status}` });
      }
    } catch (error) {
      tests.push({ name: '权限申请页面', status: '❌ 失败', details: error.message });
    }

    // 测试3: 微信配置指南页面
    console.log('3️⃣ 测试微信配置指南页面');
    try {
      const response = await axios.get(`${baseURL}/wechat/openid`, { timeout: 5000 });
      tests.push({ name: '配置指南页面', status: '✅ 通过', details: `状态码: ${response.status}` });
    } catch (error) {
      tests.push({ name: '配置指南页面', status: '❌ 失败', details: error.message });
    }

    // 测试4: 权限申请API
    console.log('4️⃣ 测试权限申请API');
    try {
      const testData = {
        openid: 'test_api_' + Date.now(),
        storeId: 1,
        realName: 'API测试用户',
        phone: '13800138888',
        reason: 'API测试',
        userInfo: {
          openid: 'test_api_' + Date.now(),
          nickname: 'API测试',
          avatar_url: 'test.jpg',
          gender: 1,
          city: '测试城市',
          province: '测试省份',
          country: '中国'
        }
      };

      const response = await axios.post(`${baseURL}/wechat/apply`, testData, {
        headers: { 'Content-Type': 'application/json' },
        timeout: 5000,
        validateStatus: () => true
      });

      if (response.status === 200 && response.data.success) {
        tests.push({ name: '权限申请API', status: '✅ 通过', details: '申请提交成功' });
      } else {
        tests.push({ name: '权限申请API', status: '⚠️  响应异常', details: response.data?.message || `状态码: ${response.status}` });
      }
    } catch (error) {
      tests.push({ name: '权限申请API', status: '❌ 失败', details: error.message });
    }

    // 测试5: 静态资源
    console.log('5️⃣ 测试静态资源');
    try {
      const response = await axios.get(`${baseURL}/css/wechat.css`, { 
        timeout: 5000,
        validateStatus: () => true 
      });
      if (response.status === 200) {
        tests.push({ name: '静态资源', status: '✅ 通过', details: 'CSS文件加载正常' });
      } else {
        tests.push({ name: '静态资源', status: '⚠️  找不到', details: `状态码: ${response.status}` });
      }
    } catch (error) {
      tests.push({ name: '静态资源', status: '❌ 失败', details: error.message });
    }

    // 输出测试结果
    console.log('\n📋 测试结果总结:');
    console.log('='.repeat(60));
    tests.forEach((test, index) => {
      console.log(`${index + 1}. ${test.name}: ${test.status}`);
      if (test.details) {
        console.log(`   详情: ${test.details}`);
      }
    });

    const successCount = tests.filter(t => t.status.includes('✅')).length;
    const totalCount = tests.length;
    const successRate = Math.round((successCount / totalCount) * 100);

    console.log('='.repeat(60));
    console.log(`🎯 总体成功率: ${successCount}/${totalCount} (${successRate}%)`);

    if (successRate >= 80) {
      console.log('🎉 系统运行良好！');
    } else if (successRate >= 60) {
      console.log('⚠️  系统有部分问题，需要检查');
    } else {
      console.log('❌ 系统存在较多问题，需要排查');
    }

    console.log('\n💡 下一步建议:');
    if (tests.some(t => t.name === '服务器访问' && t.status.includes('✅'))) {
      console.log('✅ 服务器运行正常');
      console.log('📱 可以通过浏览器访问: http://localhost:3000/wechat/apply');
      console.log('🔧 配置微信公众号菜单: node scripts/setup-wechat-menu.js');
    } else {
      console.log('❌ 请先确保服务器正常启动: npm run dev');
    }

  } catch (error) {
    console.error('💥 测试过程中出现错误:', error.message);
  }
}

// 如果直接运行此脚本
if (require.main === module) {
  quickTest().then(() => {
    console.log('\n✨ 测试完成');
    process.exit(0);
  }).catch(error => {
    console.error('测试失败:', error);
    process.exit(1);
  });
}

module.exports = quickTest; 