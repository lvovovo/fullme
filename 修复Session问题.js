// 修复Session问题的脚本
// 将Session存储从内存改为文件存储

const fs = require('fs');
const path = require('path');

console.log('🔧 修复Session问题...\n');

// 1. 检查当前app.js中的session配置
console.log('1. 分析当前Session配置...');

const appJsPath = 'app.js';
const appJsContent = fs.readFileSync(appJsPath, 'utf8');

console.log('当前Session配置:');
const sessionConfigMatch = appJsContent.match(/app\.use\(session\(\{[\s\S]*?\}\)\);/);
if (sessionConfigMatch) {
  console.log(sessionConfigMatch[0]);
} else {
  console.log('未找到Session配置');
}

// 2. 创建修复后的Session配置
console.log('\n2. 创建修复后的Session配置...');

const newSessionConfig = `// Session配置 - 使用文件存储
const session = require('express-session');
const FileStore = require('session-file-store')(session);

app.use(session({
  store: new FileStore({
    path: './sessions',
    ttl: 86400, // 24小时
    reapInterval: 3600 // 1小时清理一次过期session
  }),
  secret: SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  rolling: true, // 每次请求都重新设置过期时间
  cookie: {
    secure: false, // HTTP环境设为false
    httpOnly: true,
    maxAge: 24 * 60 * 60 * 1000, // 24小时
    sameSite: 'lax' // 防止CSRF攻击
  }
}));`;

console.log('新的Session配置:');
console.log(newSessionConfig);

// 3. 生成修复后的app.js内容
console.log('\n3. 生成修复后的app.js...');

let newAppJsContent = appJsContent;

// 添加session-file-store依赖
if (!newAppJsContent.includes('session-file-store')) {
  newAppJsContent = newAppJsContent.replace(
    "const session = require('express-session');",
    "const session = require('express-session');\nconst FileStore = require('session-file-store')(session);"
  );
}

// 替换session配置
const oldSessionConfig = /\/\/ Session配置[\s\S]*?app\.use\(session\(\{[\s\S]*?\}\)\);/;
const newSessionConfigFull = `// Session配置 - 使用文件存储
app.use(session({
  store: new FileStore({
    path: './sessions',
    ttl: 86400, // 24小时
    reapInterval: 3600 // 1小时清理一次过期session
  }),
  secret: SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  rolling: true, // 每次请求都重新设置过期时间
  cookie: {
    secure: false, // HTTP环境设为false
    httpOnly: true,
    maxAge: 24 * 60 * 60 * 1000, // 24小时
    sameSite: 'lax' // 防止CSRF攻击
  }
}));`;

newAppJsContent = newAppJsContent.replace(oldSessionConfig, newSessionConfigFull);

// 4. 保存修复后的文件
const backupPath = 'app.js.backup.session';
fs.writeFileSync(backupPath, appJsContent);
console.log(`✅ 原文件已备份到: ${backupPath}`);

fs.writeFileSync(appJsPath, newAppJsContent);
console.log('✅ app.js已更新');

// 5. 更新package.json添加依赖
console.log('\n4. 检查package.json依赖...');

const packageJsonPath = 'package.json';
const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));

if (!packageJson.dependencies['session-file-store']) {
  packageJson.dependencies['session-file-store'] = '^1.5.0';
  fs.writeFileSync(packageJsonPath, JSON.stringify(packageJson, null, 2));
  console.log('✅ 已添加session-file-store依赖到package.json');
} else {
  console.log('✅ session-file-store依赖已存在');
}

// 6. 创建sessions目录
console.log('\n5. 创建sessions目录...');
const sessionsDir = './sessions';
if (!fs.existsSync(sessionsDir)) {
  fs.mkdirSync(sessionsDir);
  console.log('✅ sessions目录已创建');
} else {
  console.log('✅ sessions目录已存在');
}

// 7. 创建部署脚本
console.log('\n6. 创建部署脚本...');

const deployScript = `#!/bin/bash
# 部署Session修复到阿里云

echo "🔧 部署Session修复..."

# 停止应用
pm2 stop all

# 安装新依赖
npm install session-file-store

# 创建sessions目录
mkdir -p sessions
chmod 755 sessions

# 重启应用
pm2 start ecosystem.config.js --env production

echo "✅ Session修复部署完成"
`;

fs.writeFileSync('deploy-session-fix.sh', deployScript);
console.log('✅ 部署脚本已创建: deploy-session-fix.sh');

console.log('\n🎉 Session问题修复完成！');
console.log('\n📋 修复内容:');
console.log('  1. ✅ 将Session存储从内存改为文件存储');
console.log('  2. ✅ 添加session-file-store依赖');
console.log('  3. ✅ 优化Cookie配置');
console.log('  4. ✅ 添加rolling选项保持Session活跃');
console.log('  5. ✅ 创建sessions目录');

console.log('\n🚀 下一步操作:');
console.log('  1. 本地测试修复效果');
console.log('  2. 部署到阿里云服务器');
console.log('  3. 验证Session持久性');

console.log('\n💡 修复原理:');
console.log('  - 文件存储确保Session在进程重启后仍然存在');
console.log('  - rolling选项确保活跃用户的Session不会过期');
console.log('  - 优化的Cookie配置提高安全性和兼容性');
