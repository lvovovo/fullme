const axios = require('axios');

const BASE_URL = 'http://8.138.197.23:3000';

async function diagnoseSessionIssue() {
  console.log('🔍 诊断Session问题...\n');

  try {
    // 1. 测试登录并获取Cookie
    console.log('1. 测试登录流程...');
    
    // 创建axios实例以保持cookie
    const client = axios.create({
      baseURL: BASE_URL,
      timeout: 10000,
      withCredentials: true,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    });

    // 先访问登录页面获取初始cookie
    console.log('  获取登录页面...');
    const loginPageResponse = await client.get('/auth/login');
    console.log(`  ✅ 登录页面状态: ${loginPageResponse.status}`);
    
    // 检查Set-Cookie头
    const setCookieHeaders = loginPageResponse.headers['set-cookie'];
    if (setCookieHeaders) {
      console.log('  📋 初始Cookie:', setCookieHeaders);
    } else {
      console.log('  ⚠️ 未收到初始Cookie');
    }

    // 执行登录
    console.log('  执行登录...');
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

    console.log(`  ✅ 登录响应状态: ${loginResponse.status}`);
    
    // 检查登录后的Cookie
    const loginCookies = loginResponse.headers['set-cookie'];
    if (loginCookies) {
      console.log('  📋 登录后Cookie:', loginCookies);
    } else {
      console.log('  ⚠️ 登录后未收到Cookie');
    }

    // 2. 测试访问需要认证的页面
    console.log('\n2. 测试访问管理页面...');
    try {
      const dashboardResponse = await client.get('/guest-service/rooms');
      console.log(`  ✅ 房间管理页面状态: ${dashboardResponse.status}`);
      
      if (dashboardResponse.data.includes('房间管理')) {
        console.log('  ✅ 页面内容正常');
      } else {
        console.log('  ⚠️ 页面内容异常，可能被重定向');
      }
    } catch (error) {
      if (error.response && error.response.status === 302) {
        console.log('  ❌ 被重定向到登录页面 - Session可能丢失');
        console.log(`  重定向到: ${error.response.headers.location}`);
      } else {
        console.log(`  ❌ 访问失败: ${error.message}`);
      }
    }

    // 3. 测试提交操作
    console.log('\n3. 测试提交操作...');
    try {
      // 模拟添加房间
      const addRoomResponse = await client.post('/guest-service/rooms', {
        room_number: 'TEST-' + Date.now(),
        store_name: '测试门店',
        description: 'Session测试房间'
      }, {
        headers: {
          'Content-Type': 'application/json'
        }
      });
      
      console.log(`  ✅ 添加房间响应状态: ${addRoomResponse.status}`);
      console.log(`  📋 响应数据:`, addRoomResponse.data);
      
    } catch (error) {
      if (error.response && error.response.status === 401) {
        console.log('  ❌ 401未授权 - Session在提交时丢失');
      } else if (error.response && error.response.status === 302) {
        console.log('  ❌ 302重定向 - 被要求重新登录');
      } else {
        console.log(`  ❌ 提交失败: ${error.message}`);
        if (error.response) {
          console.log(`  状态码: ${error.response.status}`);
          console.log(`  响应数据:`, error.response.data);
        }
      }
    }

    // 4. 检查Session配置
    console.log('\n4. 分析可能的Session问题...');
    
    console.log('📋 可能的原因分析:');
    console.log('  1. Session存储问题 - 默认内存存储在多进程环境下会丢失');
    console.log('  2. Cookie配置问题 - secure/httpOnly/domain设置');
    console.log('  3. 负载均衡问题 - 请求被分发到不同进程');
    console.log('  4. Session超时设置过短');
    console.log('  5. 代理服务器配置问题');

  } catch (error) {
    console.error('❌ 诊断过程中出现错误:', error.message);
  }
}

// 运行诊断
diagnoseSessionIssue();
