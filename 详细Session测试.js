const axios = require('axios');

const BASE_URL = 'http://8.138.197.23:3000';

async function detailedSessionTest() {
  console.log('🔍 详细Session测试...\n');

  try {
    // 创建axios实例，手动管理Cookie
    const client = axios.create({
      baseURL: BASE_URL,
      timeout: 10000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    });

    let sessionCookie = null;

    // 1. 登录并获取Cookie
    console.log('1. 执行登录...');
    const loginResponse = await client.post('/auth/login', {
      username: 'admin',
      password: '123456'
    }, {
      headers: {
        'Content-Type': 'application/json'
      },
      maxRedirects: 0,
      validateStatus: function (status) {
        return status >= 200 && status < 400;
      }
    });

    console.log(`  ✅ 登录状态: ${loginResponse.status}`);
    
    // 提取Cookie
    const setCookieHeaders = loginResponse.headers['set-cookie'];
    if (setCookieHeaders && setCookieHeaders.length > 0) {
      sessionCookie = setCookieHeaders[0].split(';')[0]; // 只取cookie值部分
      console.log(`  📋 获取到Cookie: ${sessionCookie}`);
    } else {
      console.log('  ❌ 未获取到Cookie');
      return;
    }

    // 2. 使用Cookie访问受保护页面
    console.log('\n2. 使用Cookie访问房间管理页面...');
    try {
      const roomsResponse = await client.get('/guest-service/rooms', {
        headers: {
          'Cookie': sessionCookie
        }
      });
      
      console.log(`  ✅ 访问成功，状态: ${roomsResponse.status}`);
      
      if (roomsResponse.data.includes('房间管理') || roomsResponse.data.includes('rooms')) {
        console.log('  ✅ 页面内容正确，Session有效');
      } else {
        console.log('  ⚠️ 页面内容异常');
        console.log('  页面片段:', roomsResponse.data.substring(0, 200));
      }
      
    } catch (error) {
      console.log(`  ❌ 访问失败: ${error.response ? error.response.status : error.message}`);
      if (error.response) {
        console.log(`  响应头:`, error.response.headers);
        console.log(`  响应内容片段:`, error.response.data.substring(0, 200));
      }
    }

    // 3. 测试API调用
    console.log('\n3. 测试API调用...');
    try {
      const apiResponse = await client.get('/guest-service/api/rooms', {
        headers: {
          'Cookie': sessionCookie,
          'Accept': 'application/json'
        }
      });
      
      console.log(`  ✅ API调用成功，状态: ${apiResponse.status}`);
      console.log(`  📋 返回数据:`, apiResponse.data);
      
    } catch (error) {
      console.log(`  ❌ API调用失败: ${error.response ? error.response.status : error.message}`);
      if (error.response) {
        console.log(`  错误响应:`, error.response.data);
      }
    }

    // 4. 测试POST操作
    console.log('\n4. 测试POST操作（添加房间）...');
    try {
      const addRoomResponse = await client.post('/guest-service/rooms', {
        room_number: 'TEST-' + Date.now(),
        store_name: '测试门店',
        description: 'Session测试房间'
      }, {
        headers: {
          'Cookie': sessionCookie,
          'Content-Type': 'application/json'
        }
      });
      
      console.log(`  ✅ 添加房间成功，状态: ${addRoomResponse.status}`);
      console.log(`  📋 响应数据:`, addRoomResponse.data);
      
    } catch (error) {
      console.log(`  ❌ 添加房间失败: ${error.response ? error.response.status : error.message}`);
      if (error.response) {
        console.log(`  错误响应:`, error.response.data);
      }
    }

    // 5. 检查Session持久性
    console.log('\n5. 等待5秒后再次测试Session持久性...');
    await new Promise(resolve => setTimeout(resolve, 5000));
    
    try {
      const persistenceTest = await client.get('/guest-service/rooms', {
        headers: {
          'Cookie': sessionCookie
        }
      });
      
      console.log(`  ✅ Session持久性测试通过，状态: ${persistenceTest.status}`);
      
    } catch (error) {
      console.log(`  ❌ Session持久性测试失败: ${error.response ? error.response.status : error.message}`);
    }

  } catch (error) {
    console.error('❌ 测试过程中出现错误:', error.message);
  }
}

// 运行测试
detailedSessionTest();
