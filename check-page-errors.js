// 详细检查页面错误内容
const http = require('http');
const querystring = require('querystring');

const hostname = '8.138.197.23';
const port = 3000;

async function login() {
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

function getPageContent(path, cookies) {
  return new Promise((resolve) => {
    const req = http.request({
      hostname, port, path, method: 'GET',
      headers: { 'Cookie': cookies.join('; ') }
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve(data));
    });
    
    req.on('error', () => resolve('请求失败'));
    req.setTimeout(15000, () => { req.destroy(); resolve('请求超时'); });
    req.end();
  });
}

async function checkPageErrors() {
  try {
    const cookies = await login();
    
    // 检查几个典型页面的错误
    const pagesToCheck = [
      '/dashboard',
      '/guest-service/rooms',
      '/finance/companies'
    ];

    for (const path of pagesToCheck) {
      console.log(`\n=== 检查 ${path} ===`);
      const content = await getPageContent(path, cookies);
      
      // 查找错误信息
      const errorPatterns = [
        /Error:.*$/gm,
        /TypeError:.*$/gm,
        /ReferenceError:.*$/gm,
        /Cannot.*$/gm,
        /undefined.*$/gm,
        /null.*$/gm,
        /Exception:.*$/gm
      ];

      let foundErrors = false;
      for (const pattern of errorPatterns) {
        const matches = content.match(pattern);
        if (matches) {
          foundErrors = true;
          console.log('发现错误:');
          matches.slice(0, 5).forEach(match => {
            console.log(`  - ${match.trim()}`);
          });
        }
      }

      // 检查控制台错误输出
      if (content.includes('console.error') || content.includes('console.log')) {
        console.log('发现控制台输出');
      }

      if (!foundErrors) {
        console.log('未发现明显错误，可能是样式问题');
      }
    }

  } catch (error) {
    console.error('检查失败:', error.message);
  }
}

checkPageErrors();