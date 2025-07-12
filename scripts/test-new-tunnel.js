const axios = require('axios');

// 测试多个可能的隧道地址
const TUNNEL_URLS = [
  'https://feedback-test-2025.loca.lt',
  'https://fumi-service-2025.loca.lt'
];

const LOCAL_URL = 'http://localhost:3000';

async function findWorkingTunnel() {
  console.log('🔍 查找可用的隧道地址...');
  console.log('=====================================');
  
  // 先确认本地服务器状态
  console.log('🏠 确认本地服务器状态...');
  try {
    const localResponse = await axios.get(LOCAL_URL, { timeout: 5000 });
    console.log(`   ✅ 本地服务器正常 - 状态码: ${localResponse.status}`);
  } catch (error) {
    console.log(`   ❌ 本地服务器异常 - ${error.message}`);
    return;
  }

  console.log('');
  let workingTunnel = null;

  for (const tunnelUrl of TUNNEL_URLS) {
    console.log(`🧪 测试隧道: ${tunnelUrl}`);
    
    try {
      const startTime = Date.now();
      const response = await axios.get(tunnelUrl, {
        timeout: 8000,
        headers: {
          'User-Agent': 'TunnelTest/1.0'
        },
        validateStatus: function (status) {
          return status >= 200 && status < 400;
        }
      });
      const endTime = Date.now();
      
      console.log(`   ✅ 隧道正常! - 状态码: ${response.status}, 响应时间: ${endTime - startTime}ms`);
      workingTunnel = tunnelUrl;
      break;
      
    } catch (error) {
      console.log(`   ❌ 隧道失败 - ${error.message}`);
      if (error.response) {
        console.log(`   📊 状态码: ${error.response.status}`);
      }
    }
  }

  if (workingTunnel) {
    console.log('');
    console.log('🎉 找到可用隧道!');
    console.log('=====================================');
    console.log('✅ 工作隧道:', workingTunnel);
    
    // 测试关键端点
    const endpoints = [
      { path: '/feedback/ROOM001', name: '反馈页面' },
      { path: '/wechat/openid', name: '微信配置页' },
      { path: '/login', name: '登录页面' }
    ];
    
    console.log('');
    console.log('🧪 测试关键端点...');
    for (const endpoint of endpoints) {
      try {
        const response = await axios.get(workingTunnel + endpoint.path, { timeout: 5000 });
        console.log(`   ✅ ${endpoint.name}: 正常 (${response.status})`);
      } catch (error) {
        console.log(`   ❌ ${endpoint.name}: 失败 (${error.response?.status || error.message})`);
      }
    }
    
    console.log('');
    console.log('🚀 更新微信配置...');
    
    // 更新环境变量
    process.env.WECHAT_BASE_URL = workingTunnel;
    
    console.log('✅ 环境变量已更新:', workingTunnel);
    console.log('');
    console.log('🎯 下一步操作:');
    console.log('   1. 运行微信测试: node scripts/test-wechat-full-flow.js');
    console.log('   2. 或手动更新配置文件中的 WECHAT_BASE_URL');
    console.log('   3. 然后测试完整微信流程');
    
  } else {
    console.log('');
    console.log('❌ 没有找到可用的隧道');
    console.log('=====================================');
    console.log('🔧 解决方案:');
    console.log('   1. 手动启动隧道:');
    console.log('      lt --port 3000');
    console.log('   2. 或指定子域名:');
    console.log('      lt --port 3000 --subdomain your-name');
    console.log('   3. 然后使用显示的URL更新配置');
  }
}

findWorkingTunnel().catch(console.error); 