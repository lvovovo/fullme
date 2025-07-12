const axios = require('axios');

const BASE_URL = 'http://8.138.197.23:3000';

async function verifyDeployment() {
  console.log('🧪 开始验证阿里云部署...\n');

  const results = {
    passed: 0,
    failed: 0,
    tests: []
  };

  function addTest(name, status, message) {
    results.tests.push({ name, status, message });
    if (status === 'PASS') {
      results.passed++;
      console.log(`✅ ${name}: ${message}`);
    } else {
      results.failed++;
      console.log(`❌ ${name}: ${message}`);
    }
  }

  try {
    // 1. 测试服务器连通性
    console.log('1. 测试服务器连通性...');
    try {
      const response = await axios.get(BASE_URL, { timeout: 10000 });
      if (response.status === 200) {
        addTest('服务器连通性', 'PASS', '服务器响应正常');
      } else {
        addTest('服务器连通性', 'FAIL', `状态码: ${response.status}`);
      }
    } catch (error) {
      addTest('服务器连通性', 'FAIL', `连接失败: ${error.message}`);
    }

    // 2. 测试健康检查接口
    console.log('\n2. 测试健康检查接口...');
    try {
      const response = await axios.get(`${BASE_URL}/health`, { timeout: 5000 });
      if (response.data.status === 'ok') {
        addTest('健康检查', 'PASS', '应用状态正常');
      } else {
        addTest('健康检查', 'FAIL', '应用状态异常');
      }
    } catch (error) {
      addTest('健康检查', 'FAIL', `健康检查失败: ${error.message}`);
    }

    // 3. 测试登录页面
    console.log('\n3. 测试登录页面...');
    try {
      const response = await axios.get(`${BASE_URL}/auth/login`, { timeout: 5000 });
      if (response.status === 200 && response.data.includes('登录')) {
        addTest('登录页面', 'PASS', '登录页面加载正常');
      } else {
        addTest('登录页面', 'FAIL', '登录页面内容异常');
      }
    } catch (error) {
      addTest('登录页面', 'FAIL', `登录页面加载失败: ${error.message}`);
    }

    // 4. 测试管理员登录
    console.log('\n4. 测试管理员登录...');
    try {
      const loginResponse = await axios.post(`${BASE_URL}/auth/login`, {
        username: 'admin',
        password: '123456'
      }, {
        timeout: 5000,
        maxRedirects: 0,
        validateStatus: function (status) {
          return status >= 200 && status < 400;
        }
      });
      
      if (loginResponse.status === 302 || loginResponse.status === 200) {
        addTest('管理员登录', 'PASS', '登录成功');
      } else {
        addTest('管理员登录', 'FAIL', `登录失败，状态码: ${loginResponse.status}`);
      }
    } catch (error) {
      if (error.response && error.response.status === 302) {
        addTest('管理员登录', 'PASS', '登录成功（重定向）');
      } else {
        addTest('管理员登录', 'FAIL', `登录失败: ${error.message}`);
      }
    }

    // 5. 测试反馈页面
    console.log('\n5. 测试反馈页面...');
    try {
      const response = await axios.get(`${BASE_URL}/public/feedback/store-1/room-1001`, { timeout: 5000 });
      if (response.status === 200 && response.data.includes('反馈')) {
        addTest('反馈页面', 'PASS', '反馈页面加载正常');
      } else {
        addTest('反馈页面', 'FAIL', '反馈页面内容异常');
      }
    } catch (error) {
      addTest('反馈页面', 'FAIL', `反馈页面加载失败: ${error.message}`);
    }

    // 6. 测试反馈提交
    console.log('\n6. 测试反馈提交...');
    try {
      const submitResponse = await axios.post(`${BASE_URL}/public/feedback/store-1/room-1001`, {
        content: '部署验证测试反馈 - ' + new Date().toLocaleString(),
        contact: '13800138000'
      }, {
        headers: { 'Content-Type': 'application/json' },
        timeout: 5000
      });
      
      if (submitResponse.data.success) {
        addTest('反馈提交', 'PASS', `反馈提交成功，ID: ${submitResponse.data.data.id}`);
      } else {
        addTest('反馈提交', 'FAIL', `反馈提交失败: ${submitResponse.data.message}`);
      }
    } catch (error) {
      addTest('反馈提交', 'FAIL', `反馈提交失败: ${error.message}`);
    }

    // 7. 测试微信接口
    console.log('\n7. 测试微信接口...');
    try {
      const response = await axios.get(`${BASE_URL}/wechat`, { timeout: 5000 });
      if (response.status === 200) {
        addTest('微信接口', 'PASS', '微信接口响应正常');
      } else {
        addTest('微信接口', 'FAIL', `微信接口异常，状态码: ${response.status}`);
      }
    } catch (error) {
      addTest('微信接口', 'FAIL', `微信接口失败: ${error.message}`);
    }

    // 8. 测试静态资源
    console.log('\n8. 测试静态资源...');
    try {
      const response = await axios.get(`${BASE_URL}/css/bootstrap.min.css`, { timeout: 5000 });
      if (response.status === 200) {
        addTest('静态资源', 'PASS', 'CSS文件加载正常');
      } else {
        addTest('静态资源', 'FAIL', `CSS文件加载失败，状态码: ${response.status}`);
      }
    } catch (error) {
      addTest('静态资源', 'FAIL', `静态资源加载失败: ${error.message}`);
    }

  } catch (error) {
    console.error('验证过程中出现错误:', error.message);
  }

  // 输出验证结果
  console.log('\n' + '='.repeat(60));
  console.log('🎯 验证结果总结');
  console.log('='.repeat(60));
  console.log(`✅ 通过测试: ${results.passed}`);
  console.log(`❌ 失败测试: ${results.failed}`);
  console.log(`📊 总体成功率: ${Math.round((results.passed / results.tests.length) * 100)}%`);
  
  console.log('\n📋 详细结果:');
  results.tests.forEach((test, index) => {
    const status = test.status === 'PASS' ? '✅' : '❌';
    console.log(`${index + 1}. ${status} ${test.name}: ${test.message}`);
  });

  console.log('\n🔗 访问地址:');
  console.log(`- 网站首页: ${BASE_URL}`);
  console.log(`- 管理后台: ${BASE_URL}/auth/login`);
  console.log(`- 反馈管理: ${BASE_URL}/guest-service/feedback`);
  console.log(`- 房间管理: ${BASE_URL}/guest-service/rooms`);
  console.log(`- 微信接口: ${BASE_URL}/wechat`);

  console.log('\n👤 默认账户:');
  console.log('- 用户名: admin 或 fumi');
  console.log('- 密码: 123456');

  if (results.failed > 0) {
    console.log('\n⚠️ 发现问题，建议检查:');
    console.log('1. 服务器PM2进程状态: pm2 list');
    console.log('2. 应用日志: pm2 logs');
    console.log('3. 防火墙设置: firewall-cmd --list-ports');
    console.log('4. 数据库文件权限');
  } else {
    console.log('\n🎉 所有测试通过！部署成功！');
  }
}

verifyDeployment();
