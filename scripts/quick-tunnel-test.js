const https = require('https');
const http = require('http');

console.log('🔍 快速隧道测试...');
console.log('=====================================');

// 测试本地服务器
function testLocal() {
  return new Promise((resolve) => {
    const req = http.get('http://localhost:3000', (res) => {
      console.log('✅ 本地服务器: 正常 (状态码:', res.statusCode + ')');
      resolve(true);
    });
    
    req.on('error', () => {
      console.log('❌ 本地服务器: 异常');
      resolve(false);
    });
    
    req.setTimeout(3000);
  });
}

// 测试隧道
function testTunnel(url) {
  return new Promise((resolve) => {
    const parsedUrl = new URL(url);
    const options = {
      hostname: parsedUrl.hostname,
      port: 443,
      path: parsedUrl.pathname,
      method: 'GET',
      timeout: 5000
    };

    const req = https.request(options, (res) => {
      console.log(`✅ 隧道 ${url}: 正常 (状态码: ${res.statusCode})`);
      resolve(true);
    });

    req.on('error', (err) => {
      console.log(`❌ 隧道 ${url}: 失败 (${err.message})`);
      resolve(false);
    });

    req.on('timeout', () => {
      console.log(`❌ 隧道 ${url}: 超时`);
      req.destroy();
      resolve(false);
    });

    req.end();
  });
}

async function runTests() {
  console.log('📡 测试本地服务器...');
  await testLocal();
  
  console.log('');
  console.log('🌐 测试隧道地址...');
  
  const tunnels = [
    'https://feedback-test-2025.loca.lt',
    'https://fumi-service-2025.loca.lt'
  ];
  
  let workingTunnel = null;
  
  for (const tunnel of tunnels) {
    const works = await testTunnel(tunnel);
    if (works && !workingTunnel) {
      workingTunnel = tunnel;
    }
  }
  
  console.log('');
  console.log('📊 结果:');
  console.log('=====================================');
  
  if (workingTunnel) {
    console.log('🎉 隧道正常:', workingTunnel);
    console.log('');
    console.log('🔗 测试链接:');
    console.log('   首页:', workingTunnel);
    console.log('   反馈页:', workingTunnel + '/feedback/ROOM001');
    console.log('   微信页:', workingTunnel + '/wechat/openid');
    console.log('');
    console.log('✅ 可以进行微信测试了！');
  } else {
    console.log('❌ 隧道不可用');
    console.log('');
    console.log('💡 解决方案:');
    console.log('   1. 重新启动隧道: lt --port 3000');
    console.log('   2. 等待几秒钟后再测试');
    console.log('   3. 或使用不同的子域名');
  }
}

runTests(); 