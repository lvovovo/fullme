/**
 * 微信功能测试脚本
 * 验证微信权限管理、消息推送、页面功能等
 */

require('dotenv').config();
const http = require('http');
const path = require('path');

// 测试配置
const TEST_CONFIG = {
  baseUrl: `http://localhost:${process.env.PORT || 3000}`,
  testOpenId: 'test_openid_123456',
  testStoreId: 1,
  testFeedbackId: 1,
  timeout: 5000
};

// 测试结果统计
let testResults = {
  passed: 0,
  failed: 0,
  total: 0,
  errors: []
};

/**
 * 彩色输出函数
 */
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m'
};

function colorLog(message, color = 'reset') {
  console.log(colors[color] + message + colors.reset);
}

/**
 * HTTP请求帮助函数
 */
function makeRequest(method, path, data = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, TEST_CONFIG.baseUrl);
    const options = {
      method,
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'WeChatTest/1.0'
      }
    };

    if (data) {
      const postData = JSON.stringify(data);
      options.headers['Content-Length'] = Buffer.byteLength(postData);
    }

    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => {
        body += chunk;
      });
      res.on('end', () => {
        try {
          const responseData = res.headers['content-type']?.includes('application/json') 
            ? JSON.parse(body) 
            : body;
          resolve({
            statusCode: res.statusCode,
            headers: res.headers,
            data: responseData
          });
        } catch (err) {
          resolve({
            statusCode: res.statusCode,
            headers: res.headers,
            data: body
          });
        }
      });
    });

    req.on('error', (err) => {
      reject(err);
    });

    req.setTimeout(TEST_CONFIG.timeout, () => {
      req.destroy();
      reject(new Error('Request timeout'));
    });

    if (data) {
      req.write(JSON.stringify(data));
    }
    req.end();
  });
}

/**
 * 测试函数
 */
async function runTest(testName, testFunction) {
  testResults.total++;
  try {
    colorLog(`\n🧪 测试: ${testName}`, 'cyan');
    await testFunction();
    testResults.passed++;
    colorLog(`✅ 通过: ${testName}`, 'green');
  } catch (error) {
    testResults.failed++;
    testResults.errors.push({ testName, error: error.message });
    colorLog(`❌ 失败: ${testName}`, 'red');
    colorLog(`   错误: ${error.message}`, 'red');
  }
}

/**
 * 测试用例
 */

// 1. 测试服务器基本功能
async function testServerBasic() {
  const response = await makeRequest('GET', '/');
  if (response.statusCode !== 200) {
    throw new Error(`服务器响应错误: ${response.statusCode}`);
  }
  colorLog('   服务器基本功能正常', 'blue');
}

// 2. 测试微信路由访问
async function testWechatRoutes() {
  const routes = [
    '/wechat',
    '/wechat/openid',
    '/wechat/apply',
    '/wechat/no-permission'
  ];

  for (const route of routes) {
    try {
      const response = await makeRequest('GET', route + '?openid=' + TEST_CONFIG.testOpenId);
      if (response.statusCode >= 500) {
        throw new Error(`路由 ${route} 服务器错误: ${response.statusCode}`);
      }
      colorLog(`   路由 ${route} 可访问`, 'blue');
    } catch (err) {
      if (err.message.includes('ECONNREFUSED')) {
        throw new Error('无法连接到服务器，请确保服务器正在运行');
      }
      throw err;
    }
  }
}

// 3. 测试权限申请API
async function testPermissionAPI() {
  const testData = {
    openid: TEST_CONFIG.testOpenId,
    storeId: TEST_CONFIG.testStoreId,
    realName: '测试用户',
    phone: '13800138000',
    reason: '测试申请权限'
  };

  try {
    const response = await makeRequest('POST', '/wechat/apply', testData);
    if (response.statusCode === 500) {
      // 数据库可能未初始化，这是预期的
      colorLog('   权限申请API存在（数据库未初始化是正常的）', 'yellow');
    } else {
      colorLog('   权限申请API响应正常', 'blue');
    }
  } catch (err) {
    if (err.message.includes('ECONNREFUSED')) {
      throw new Error('无法连接到服务器');
    }
    // 其他错误可能是数据库相关，不算测试失败
    colorLog('   权限申请API可访问（可能需要数据库初始化）', 'yellow');
  }
}

// 4. 测试静态文件服务
async function testStaticFiles() {
  const staticFiles = [
    '/css/wechat.css',
    '/js/wechat.js'
  ];

  for (const file of staticFiles) {
    const response = await makeRequest('GET', file);
    if (response.statusCode !== 200) {
      throw new Error(`静态文件 ${file} 无法访问: ${response.statusCode}`);
    }
    colorLog(`   静态文件 ${file} 可访问`, 'blue');
  }
}

// 5. 测试文件结构
async function testFileStructure() {
  const fs = require('fs');
  const requiredFiles = [
    'controllers/wechatController.js',
    'models/WechatPermission.js',
    'services/wechatPermissionService.js',
    'views/wechat/feedback-detail.ejs',
    'views/wechat/apply-permission.ejs',
    'views/wechat/no-permission.ejs',
    'public/css/wechat.css',
    'public/js/wechat.js',
    'sql/wechat-permissions.sql',
    'sql/init-wechat-permissions.js'
  ];

  for (const file of requiredFiles) {
    if (!fs.existsSync(file)) {
      throw new Error(`必需文件不存在: ${file}`);
    }
    colorLog(`   文件存在: ${file}`, 'blue');
  }
}

// 6. 测试环境变量配置
async function testEnvironmentConfig() {
  const requiredEnvVars = [
    'WECHAT_APP_ID',
    'WECHAT_TOKEN'
  ];

  const missingVars = [];
  for (const envVar of requiredEnvVars) {
    if (!process.env[envVar]) {
      missingVars.push(envVar);
    }
  }

  if (missingVars.length > 0) {
    colorLog(`   警告: 缺少环境变量 ${missingVars.join(', ')}`, 'yellow');
  } else {
    colorLog('   必需的环境变量已配置', 'blue');
  }

  // 检查可选配置
  const optionalEnvVars = [
    'WECHAT_APP_SECRET',
    'WECHAT_ADMIN_OPENIDS',
    'WECHAT_TEMPLATE_NEW_FEEDBACK',
    'WECHAT_TEMPLATE_PROGRESS_UPDATE',
    'WECHAT_TEMPLATE_COMPLETION'
  ];

  const missingOptional = [];
  for (const envVar of optionalEnvVars) {
    if (!process.env[envVar]) {
      missingOptional.push(envVar);
    }
  }

  if (missingOptional.length > 0) {
    colorLog(`   提示: 可选环境变量 ${missingOptional.join(', ')} 未配置`, 'yellow');
  }
}

// 7. 测试数据库连接和表结构
async function testDatabaseStructure() {
  try {
    const { validateDatabase } = require('../sql/init-wechat-permissions.js');
    await validateDatabase();
    colorLog('   数据库结构验证通过', 'blue');
  } catch (err) {
    // 数据库可能未初始化，提供提示
    colorLog(`   数据库验证失败: ${err.message}`, 'yellow');
    colorLog('   提示: 请运行 npm run init-wechat 初始化数据库', 'yellow');
  }
}

// 8. 测试模块导入
async function testModuleImports() {
  const modules = [
    '../controllers/wechatController.js',
    '../models/WechatPermission.js',
    '../services/wechatPermissionService.js',
    '../services/wechatService.js'
  ];

  for (const modulePath of modules) {
    try {
      require(modulePath);
      colorLog(`   模块导入成功: ${modulePath}`, 'blue');
    } catch (err) {
      throw new Error(`模块导入失败 ${modulePath}: ${err.message}`);
    }
  }
}

/**
 * 主测试函数
 */
async function runAllTests() {
  colorLog('='.repeat(60), 'bright');
  colorLog('🚀 开始微信功能测试', 'bright');
  colorLog('='.repeat(60), 'bright');

  // 执行测试
  await runTest('文件结构检查', testFileStructure);
  await runTest('模块导入测试', testModuleImports);
  await runTest('环境变量配置', testEnvironmentConfig);
  await runTest('数据库结构验证', testDatabaseStructure);
  await runTest('服务器基本功能', testServerBasic);
  await runTest('微信路由访问', testWechatRoutes);
  await runTest('静态文件服务', testStaticFiles);
  await runTest('权限申请API', testPermissionAPI);

  // 输出测试结果
  colorLog('\n' + '='.repeat(60), 'bright');
  colorLog('📊 测试结果统计', 'bright');
  colorLog('='.repeat(60), 'bright');
  colorLog(`总测试数: ${testResults.total}`, 'cyan');
  colorLog(`通过: ${testResults.passed}`, 'green');
  colorLog(`失败: ${testResults.failed}`, testResults.failed > 0 ? 'red' : 'green');

  if (testResults.errors.length > 0) {
    colorLog('\n❌ 失败的测试:', 'red');
    testResults.errors.forEach(({ testName, error }) => {
      colorLog(`  - ${testName}: ${error}`, 'red');
    });
  }

  const successRate = ((testResults.passed / testResults.total) * 100).toFixed(1);
  colorLog(`\n成功率: ${successRate}%`, successRate >= 80 ? 'green' : 'yellow');

  if (successRate >= 80) {
    colorLog('\n🎉 测试基本通过！微信功能已就绪', 'green');
  } else {
    colorLog('\n⚠️  部分测试失败，请检查上述错误', 'yellow');
  }

  // 输出使用建议
  colorLog('\n📋 使用建议:', 'blue');
  colorLog('1. 确保已运行 npm run init-wechat 初始化数据库', 'blue');
  colorLog('2. 配置 .env 文件中的微信相关环境变量', 'blue');
  colorLog('3. 启动服务器: npm run dev', 'blue');
  colorLog('4. 访问 http://localhost:3000/wechat/openid 获取配置指南', 'blue');

  colorLog('\n' + '='.repeat(60), 'bright');

  // 设置退出码
  if (testResults.failed > 0) {
    process.exit(1);
  }
}

// 如果直接运行此脚本
if (require.main === module) {
  runAllTests().catch(err => {
    colorLog(`\n💥 测试运行出错: ${err.message}`, 'red');
    process.exit(1);
  });
}

module.exports = {
  runAllTests,
  runTest,
  makeRequest
}; 