const http = require('http');

console.log('🧪 测试权限申请页面...');

const options = {
  hostname: 'localhost',
  port: 3000,
  path: '/wechat/apply?openid=test123',
  method: 'GET'
};

const req = http.request(options, (res) => {
  console.log(`状态码: ${res.statusCode}`);
  console.log(`响应头: ${JSON.stringify(res.headers)}`);
  
  let data = '';
  res.on('data', (chunk) => {
    data += chunk;
  });
  
  res.on('end', () => {
    if (res.statusCode === 200) {
      if (data.includes('申请权限')) {
        console.log('✅ 权限申请页面正常工作');
      } else {
        console.log('⚠️ 页面返回但内容异常');
        console.log('页面内容片段:', data.substring(0, 200));
      }
    } else {
      console.log('❌ 页面访问失败');
      console.log('错误内容:', data.substring(0, 500));
    }
  });
});

req.on('error', (e) => {
  console.error(`❌ 请求失败: ${e.message}`);
});

req.end(); 