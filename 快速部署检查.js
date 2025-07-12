const axios = require('axios');

const SERVER_IP = '8.138.197.23';
const BASE_URL = `http://${SERVER_IP}:3000`;

async function quickDeploymentCheck() {
  console.log('🔍 快速部署检查 - 阿里云修复版\n');

  const checks = [
    { name: '服务器连通性', test: testServerConnection },
    { name: '应用响应', test: testAppResponse },
    { name: '登录功能', test: testLogin },
    { name: '反馈页面', test: testFeedbackPage },
    { name: '管理后台', test: testAdminPanel },
    { name: '微信接口', test: testWechatInterface }
  ];

  let passed = 0;
  let failed = 0;

  for (const check of checks) {
    try {
      console.log(`🧪 检查 ${check.name}...`);
      const result = await check.test();
      if (result.success) {
        console.log(`✅ ${check.name}: ${result.message}`);
        passed++;
      } else {
        console.log(`❌ ${check.name}: ${result.message}`);
        failed++;
      }
    } catch (error) {
      console.log(`❌ ${check.name}: ${error.message}`);
      failed++;
    }
    console.log('');
  }

  // 输出总结
  console.log('='.repeat(50));
  console.log('📊 检查结果总结');
  console.log('='.repeat(50));
  console.log(`✅ 通过: ${passed}`);
  console.log(`❌ 失败: ${failed}`);
  console.log(`📈 成功率: ${Math.round((passed / checks.length) * 100)}%`);
  
  if (failed === 0) {
    console.log('\n🎉 所有检查通过！修复版本部署成功！');
    console.log('\n🔗 访问地址:');
    console.log(`- 网站首页: ${BASE_URL}`);
    console.log(`- 管理后台: ${BASE_URL}/auth/login`);
    console.log(`- 反馈管理: ${BASE_URL}/guest-service/feedback`);
    console.log(`- 房间管理: ${BASE_URL}/guest-service/rooms`);
    console.log('\n👤 默认账户: admin/123456 或 fumi/123456');
  } else {
    console.log('\n⚠️ 发现问题，建议检查:');
    console.log('1. 服务器PM2进程: ssh -i public/fullme-zhfumi-key.pem root@8.138.197.23 "pm2 list"');
    console.log('2. 应用日志: ssh -i public/fullme-zhfumi-key.pem root@8.138.197.23 "pm2 logs"');
    console.log('3. 防火墙设置: ssh -i public/fullme-zhfumi-key.pem root@8.138.197.23 "firewall-cmd --list-ports"');
  }
}

async function testServerConnection() {
  try {
    const response = await axios.get(BASE_URL, { timeout: 10000 });
    return { success: true, message: `服务器响应正常 (${response.status})` };
  } catch (error) {
    if (error.code === 'ECONNREFUSED') {
      return { success: false, message: '服务器拒绝连接，可能服务未启动' };
    } else if (error.code === 'ETIMEDOUT') {
      return { success: false, message: '连接超时，检查网络或防火墙' };
    } else {
      return { success: false, message: `连接失败: ${error.message}` };
    }
  }
}

async function testAppResponse() {
  try {
    const response = await axios.get(`${BASE_URL}/health`, { timeout: 5000 });
    if (response.data && response.data.status === 'ok') {
      return { success: true, message: '应用健康检查通过' };
    } else {
      return { success: false, message: '健康检查响应异常' };
    }
  } catch (error) {
    // 如果没有/health接口，尝试访问首页
    try {
      const response = await axios.get(BASE_URL, { timeout: 5000 });
      if (response.status === 200) {
        return { success: true, message: '应用响应正常（通过首页检查）' };
      }
    } catch (e) {
      return { success: false, message: `应用无响应: ${error.message}` };
    }
  }
}

async function testLogin() {
  try {
    // 先获取登录页面
    const loginPageResponse = await axios.get(`${BASE_URL}/auth/login`, { timeout: 5000 });
    if (loginPageResponse.status !== 200) {
      return { success: false, message: '登录页面无法访问' };
    }

    // 尝试登录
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
      return { success: true, message: '登录功能正常' };
    } else {
      return { success: false, message: `登录失败，状态码: ${loginResponse.status}` };
    }
  } catch (error) {
    if (error.response && error.response.status === 302) {
      return { success: true, message: '登录功能正常（重定向）' };
    } else {
      return { success: false, message: `登录测试失败: ${error.message}` };
    }
  }
}

async function testFeedbackPage() {
  try {
    const response = await axios.get(`${BASE_URL}/public/feedback/store-1/room-1001`, { timeout: 5000 });
    if (response.status === 200 && response.data.includes('反馈')) {
      return { success: true, message: '反馈页面加载正常' };
    } else {
      return { success: false, message: '反馈页面内容异常' };
    }
  } catch (error) {
    return { success: false, message: `反馈页面访问失败: ${error.message}` };
  }
}

async function testAdminPanel() {
  try {
    const response = await axios.get(`${BASE_URL}/guest-service/feedback`, { 
      timeout: 5000,
      maxRedirects: 0,
      validateStatus: function (status) {
        return status >= 200 && status < 400;
      }
    });
    
    // 如果返回302重定向到登录页面，说明路由正常
    if (response.status === 302 || response.status === 200) {
      return { success: true, message: '管理后台路由正常' };
    } else {
      return { success: false, message: `管理后台访问异常: ${response.status}` };
    }
  } catch (error) {
    if (error.response && error.response.status === 302) {
      return { success: true, message: '管理后台路由正常（需要登录）' };
    } else {
      return { success: false, message: `管理后台访问失败: ${error.message}` };
    }
  }
}

async function testWechatInterface() {
  try {
    const response = await axios.get(`${BASE_URL}/wechat`, { timeout: 5000 });
    if (response.status === 200) {
      return { success: true, message: '微信接口响应正常' };
    } else {
      return { success: false, message: `微信接口异常: ${response.status}` };
    }
  } catch (error) {
    return { success: false, message: `微信接口访问失败: ${error.message}` };
  }
}

// 运行检查
quickDeploymentCheck().catch(error => {
  console.error('检查过程中出现错误:', error.message);
  process.exit(1);
});
