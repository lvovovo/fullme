// 测试房间添加功能的完整脚本
const http = require('http');
const querystring = require('querystring');

const hostname = '8.138.197.23';
const port = 3000;

console.log('开始测试房间添加功能...');

// 测试步骤1: 访问登录页面获取会话
function testLoginPage() {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: hostname,
      port: port,
      path: '/auth/login',
      method: 'GET'
    };

    const req = http.request(options, (res) => {
      console.log(`登录页面状态码: ${res.statusCode}`);
      
      // 提取Set-Cookie
      const cookies = res.headers['set-cookie'];
      resolve(cookies);
    });

    req.on('error', (e) => {
      console.error(`登录页面请求失败: ${e.message}`);
      reject(e);
    });

    req.setTimeout(10000, () => {
      req.destroy();
      reject(new Error('登录页面请求超时'));
    });

    req.end();
  });
}

// 测试步骤2: 执行登录
function performLogin(cookies) {
  return new Promise((resolve, reject) => {
    const postData = querystring.stringify({
      'username': 'admin',
      'password': '123456'
    });

    const options = {
      hostname: hostname,
      port: port,
      path: '/auth/login',
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Content-Length': Buffer.byteLength(postData),
        'Cookie': cookies ? cookies.join('; ') : ''
      }
    };

    const req = http.request(options, (res) => {
      console.log(`登录状态码: ${res.statusCode}`);
      
      // 更新cookies
      const newCookies = res.headers['set-cookie'];
      const allCookies = cookies ? [...cookies, ...(newCookies || [])] : (newCookies || []);
      
      resolve(allCookies);
    });

    req.on('error', (e) => {
      console.error(`登录请求失败: ${e.message}`);
      reject(e);
    });

    req.setTimeout(10000, () => {
      req.destroy();
      reject(new Error('登录请求超时'));
    });

    req.write(postData);
    req.end();
  });
}

// 测试步骤3: 添加房间
function addRoom(cookies) {
  return new Promise((resolve, reject) => {
    const postData = JSON.stringify({
      store_id: 1,
      room_number: 'TEST001',
      status: 'available'
    });

    const options = {
      hostname: hostname,
      port: port,
      path: '/guest-service/rooms',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData),
        'Cookie': cookies ? cookies.join('; ') : ''
      }
    };

    const req = http.request(options, (res) => {
      console.log(`添加房间状态码: ${res.statusCode}`);
      
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        console.log('添加房间响应:', data);
        resolve(data);
      });
    });

    req.on('error', (e) => {
      console.error(`添加房间请求失败: ${e.message}`);
      reject(e);
    });

    req.setTimeout(15000, () => {
      req.destroy();
      reject(new Error('添加房间请求超时'));
    });

    req.write(postData);
    req.end();
  });
}

// 执行完整测试
async function runTest() {
  try {
    console.log('1. 访问登录页面...');
    const cookies1 = await testLoginPage();
    
    console.log('2. 执行登录...');
    const cookies2 = await performLogin(cookies1);
    
    console.log('3. 添加房间...');
    const result = await addRoom(cookies2);
    
    console.log('\n✅ 测试完成！');
    console.log('结果:', result);
    
  } catch (error) {
    console.error('\n❌ 测试失败:', error.message);
  }
}

runTest();