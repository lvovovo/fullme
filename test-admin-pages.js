// 全面测试管理员页面访问状态
const http = require('http');
const querystring = require('querystring');

const hostname = '8.138.197.23';
const port = 3000;

console.log('开始全面检查管理员页面...\n');

// 登录获取会话
async function login() {
  // 先获取登录页面的cookie
  const loginCookies = await new Promise((resolve, reject) => {
    const req = http.request({
      hostname, port, path: '/auth/login', method: 'GET'
    }, (res) => {
      resolve(res.headers['set-cookie'] || []);
    });
    req.on('error', reject);
    req.setTimeout(10000, () => { req.destroy(); reject(new Error('超时')); });
    req.end();
  });

  // 执行登录
  const authCookies = await new Promise((resolve, reject) => {
    const postData = querystring.stringify({
      username: 'admin',
      password: '123456'
    });

    const req = http.request({
      hostname, port, path: '/auth/login', method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Content-Length': Buffer.byteLength(postData),
        'Cookie': loginCookies.join('; ')
      }
    }, (res) => {
      const newCookies = res.headers['set-cookie'] || [];
      resolve([...loginCookies, ...newCookies]);
    });
    
    req.on('error', reject);
    req.setTimeout(10000, () => { req.destroy(); reject(new Error('超时')); });
    req.write(postData);
    req.end();
  });

  return authCookies;
}

// 测试页面访问
function testPage(path, cookies, description) {
  return new Promise((resolve) => {
    const req = http.request({
      hostname, port, path, method: 'GET',
      headers: { 'Cookie': cookies.join('; ') }
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        const status = res.statusCode;
        const isRedirect = status >= 300 && status < 400;
        const hasError = data.includes('错误') || data.includes('Error') || data.includes('exception');
        const hasContent = data.length > 1000; // 判断是否有实际内容
        
        resolve({
          path,
          description,
          status,
          isRedirect,
          hasError,
          hasContent,
          contentLength: data.length,
          result: status === 200 && !hasError && hasContent ? '✅ 正常' : 
                  status === 200 && hasError ? '⚠️ 有错误' :
                  status === 200 && !hasContent ? '⚠️ 内容不足' :
                  isRedirect ? '🔄 重定向' : `❌ 状态${status}`
        });
      });
    });
    
    req.on('error', () => {
      resolve({
        path, description, status: 0, result: '❌ 连接失败'
      });
    });
    
    req.setTimeout(15000, () => {
      req.destroy();
      resolve({
        path, description, status: 0, result: '❌ 超时'
      });
    });
    
    req.end();
  });
}

// 管理员页面列表
const adminPages = [
  { path: '/dashboard', desc: '仪表板' },
  { path: '/guest-service/stores', desc: '门店管理' },
  { path: '/guest-service/rooms', desc: '房间管理' },
  { path: '/guest-service/feedback', desc: '反馈管理' },
  { path: '/finance/companies', desc: '公司管理' },
  { path: '/finance/shareholders', desc: '股东管理' },
  { path: '/finance/transactions', desc: '交易管理' },
  { path: '/finance/dashboard', desc: '财务仪表板' },
  { path: '/admin/add-manager', desc: '添加管理员' },
  { path: '/admin/managers', desc: '管理员列表' },
  { path: '/wechat/permissions', desc: '微信权限管理' },
  { path: '/wechat/admin-permissions', desc: '微信管理员权限' },
  { path: '/ai/management', desc: 'AI功能管理' }
];

// 执行完整测试
async function runCompleteTest() {
  try {
    console.log('1. 获取登录凭证...');
    const cookies = await login();
    console.log('✅ 登录成功\n');

    console.log('2. 测试管理员页面...');
    console.log('路径\t\t\t描述\t\t状态\t内容长度');
    console.log('='.repeat(80));

    const results = [];
    
    for (const page of adminPages) {
      const result = await testPage(page.path, cookies, page.desc);
      results.push(result);
      
      console.log(`${page.path.padEnd(25)} ${page.desc.padEnd(15)} ${result.result.padEnd(10)} ${result.contentLength || 'N/A'}`);
    }

    console.log('\n3. 问题汇总:');
    const problematicPages = results.filter(r => 
      r.result.includes('❌') || r.result.includes('⚠️')
    );

    if (problematicPages.length === 0) {
      console.log('✅ 所有页面都正常！');
    } else {
      console.log(`发现 ${problematicPages.length} 个问题页面:`);
      problematicPages.forEach(page => {
        console.log(`  - ${page.path} (${page.description}): ${page.result}`);
      });
    }

  } catch (error) {
    console.error('测试失败:', error.message);
  }
}

runCompleteTest();