const axios = require('axios');

const TUNNEL_URL = 'https://fumi-service-2025.loca.lt';
const LOCAL_URL = 'http://localhost:3000';

async function testTunnelConnectivity() {
  console.log('🌐 测试隧道连通性...');
  console.log('=====================================');
  console.log('🔗 隧道地址:', TUNNEL_URL);
  console.log('🏠 本地地址:', LOCAL_URL);
  console.log('');

  const tests = [
    {
      name: '系统首页',
      url: `${TUNNEL_URL}`,
      description: '基础连通性测试'
    },
    {
      name: '反馈页面',
      url: `${TUNNEL_URL}/feedback/ROOM001`,
      description: '反馈表单访问'
    },
    {
      name: '微信配置页面',
      url: `${TUNNEL_URL}/wechat/openid`,
      description: '微信相关功能'
    },
    {
      name: '系统登录页面',
      url: `${TUNNEL_URL}/login`,
      description: '管理后台访问'
    }
  ];

  let successCount = 0;
  const totalTests = tests.length;

  for (const test of tests) {
    try {
      console.log(`🧪 测试: ${test.name}...`);
      
      const startTime = Date.now();
      const response = await axios.get(test.url, {
        timeout: 10000,
        headers: {
          'User-Agent': 'TunnelTest/1.0'
        },
        validateStatus: function (status) {
          return status >= 200 && status < 400;
        }
      });
      const endTime = Date.now();
      
      console.log(`   ✅ 成功 - 状态码: ${response.status}, 响应时间: ${endTime - startTime}ms`);
      console.log(`   📄 响应大小: ${JSON.stringify(response.data).length} 字符`);
      successCount++;
      
    } catch (error) {
      console.log(`   ❌ 失败 - ${error.message}`);
      if (error.response) {
        console.log(`   📊 状态码: ${error.response.status}`);
      }
      if (error.code === 'ECONNREFUSED') {
        console.log(`   💡 提示: 本地服务器可能未启动`);
      } else if (error.code === 'ENOTFOUND') {
        console.log(`   💡 提示: 隧道地址无法解析，可能隧道未启动`);
      } else if (error.code === 'ECONNRESET' || error.code === 'ETIMEDOUT') {
        console.log(`   💡 提示: 隧道连接超时或被重置`);
      }
    }
    console.log('');
  }

  // 测试本地服务器状态
  console.log('🏠 测试本地服务器状态...');
  try {
    const localResponse = await axios.get(LOCAL_URL, { timeout: 5000 });
    console.log(`   ✅ 本地服务器正常 - 状态码: ${localResponse.status}`);
  } catch (error) {
    console.log(`   ❌ 本地服务器异常 - ${error.message}`);
    if (error.code === 'ECONNREFUSED') {
      console.log(`   💡 请先启动服务器: npm run dev`);
    }
  }

  console.log('');
  console.log('📊 测试结果汇总:');
  console.log('=====================================');
  console.log(`✅ 成功: ${successCount}/${totalTests} (${Math.round(successCount/totalTests*100)}%)`);
  
  if (successCount === totalTests) {
    console.log('🎉 隧道完全正常！可以进行微信测试');
    console.log('');
    console.log('🚀 下一步操作:');
    console.log('   1. 运行微信流程测试: node scripts/test-wechat-full-flow.js');
    console.log('   2. 检查微信推送消息');
  } else if (successCount > 0) {
    console.log('⚠️ 隧道部分正常，建议检查失败的端点');
  } else {
    console.log('❌ 隧道完全无法访问');
    console.log('');
    console.log('🔧 解决方案:');
    console.log('   1. 检查本地服务器是否运行: netstat -ano | findstr :3000');
    console.log('   2. 重新启动隧道: localtunnel --port 3000 --subdomain fumi-service-2025');
    console.log('   3. 或使用新的隧道名称');
  }

  // 额外的网络诊断
  console.log('');
  console.log('🔍 网络诊断信息:');
  console.log('   隧道域名: fumi-service-2025.loca.lt');
  console.log('   本地端口: 3000');
  console.log('   当前时间:', new Date().toLocaleString('zh-CN'));
}

// 运行测试
testTunnelConnectivity().catch(console.error); 