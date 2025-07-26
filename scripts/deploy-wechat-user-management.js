#!/usr/bin/env node

/**
 * 部署微信用户管理功能到阿里云服务器
 * 包括数据库初始化、文件上传和应用重启
 */

const fs = require('fs');
const path = require('path');

console.log('🚀 开始部署微信用户管理功能到阿里云服务器...\n');

// 1. 检查本地文件
const requiredFiles = [
  'sql/wechat-user-management.sql',
  'models/WechatUser.js',
  'controllers/wechatUserController.js',
  'routes/wechat-users.js',
  'views/wechat-users.ejs',
  'public/js/wechat-users.js',
  'services/wechatUserService.js'
];

console.log('📋 检查必需文件...');
for (const file of requiredFiles) {
  if (fs.existsSync(file)) {
    console.log(`✅ ${file}`);
  } else {
    console.log(`❌ ${file} - 文件不存在`);
    process.exit(1);
  }
}

// 2. 创建数据库初始化脚本
console.log('\n📝 创建数据库初始化脚本...');
const dbInitScript = `
-- 微信用户管理系统数据库初始化脚本
-- 执行时间: ${new Date().toISOString()}

-- 创建微信用户管理表
CREATE TABLE IF NOT EXISTS wechat_users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  openid TEXT NOT NULL UNIQUE,
  nickname TEXT,
  avatar_url TEXT,
  real_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  role TEXT DEFAULT 'user',
  status TEXT DEFAULT 'active',
  store_permissions TEXT DEFAULT '[]',
  receive_notifications BOOLEAN DEFAULT 1,
  notification_types TEXT DEFAULT '["feedback", "status_change"]',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  last_login_at DATETIME
);

-- 创建微信用户操作日志表
CREATE TABLE IF NOT EXISTS wechat_user_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  openid TEXT NOT NULL,
  action TEXT NOT NULL,
  details TEXT,
  operator_openid TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 创建消息发送记录表
CREATE TABLE IF NOT EXISTS wechat_message_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  template_id TEXT,
  recipient_openid TEXT NOT NULL,
  message_type TEXT NOT NULL,
  message_data TEXT,
  send_status TEXT DEFAULT 'pending',
  error_message TEXT,
  sent_at DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 插入默认超级管理员用户
INSERT OR IGNORE INTO wechat_users (
  openid, real_name, phone, role, status, store_permissions,
  notification_types, created_at
) VALUES 
(
  'opN8Q5wPFuAQeuqaPfykeMxhiGCo', 
  '许勋翔', 
  '13800138001', 
  'super_admin', 
  'active',
  '[{"store_id": 1, "role": "admin"}, {"store_id": 2, "role": "admin"}]',
  '["feedback", "status_change", "system"]',
  CURRENT_TIMESTAMP
),
(
  'opN8Q5_BzQt-7Muy-jtsUjpd-JSc', 
  '罗维', 
  '13800138002', 
  'admin', 
  'active',
  '[{"store_id": 1, "role": "admin"}]',
  '["feedback", "status_change"]',
  CURRENT_TIMESTAMP
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_wechat_users_openid ON wechat_users(openid);
CREATE INDEX IF NOT EXISTS idx_wechat_users_status ON wechat_users(status);
CREATE INDEX IF NOT EXISTS idx_wechat_users_role ON wechat_users(role);
CREATE INDEX IF NOT EXISTS idx_wechat_user_logs_openid ON wechat_user_logs(openid);
CREATE INDEX IF NOT EXISTS idx_wechat_message_logs_openid ON wechat_message_logs(recipient_openid);

-- 创建触发器：更新时间戳
CREATE TRIGGER IF NOT EXISTS update_wechat_users_timestamp 
AFTER UPDATE ON wechat_users
BEGIN
  UPDATE wechat_users SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;

SELECT 'Database initialization completed successfully' as result;
`;

fs.writeFileSync('temp_db_init.sql', dbInitScript);
console.log('✅ 数据库初始化脚本已创建');

// 3. 创建部署脚本
console.log('\n📝 创建服务器部署脚本...');
const deployScript = `#!/bin/bash

echo "🚀 开始部署微信用户管理功能..."

# 进入项目目录
cd /opt/feedback_new

# 备份数据库
echo "📦 备份数据库..."
cp database.db database_backup_$(date +%Y%m%d_%H%M%S).db

# 执行数据库初始化
echo "🗄️ 初始化数据库..."
sqlite3 database.db < temp_db_init.sql

# 检查数据库表是否创建成功
echo "🔍 检查数据库表..."
sqlite3 database.db "SELECT name FROM sqlite_master WHERE type='table' AND name LIKE 'wechat_%';"

# 重启应用
echo "🔄 重启应用..."
pm2 restart app

# 检查应用状态
echo "📊 检查应用状态..."
pm2 status

echo "✅ 微信用户管理功能部署完成！"
echo ""
echo "📋 访问地址："
echo "  管理页面: http://8.138.197.23:3000/wechat-users"
echo "  API接口: http://8.138.197.23:3000/api/wechat-users"
echo ""
echo "🔧 测试命令："
echo "  curl http://localhost:3000/api/wechat-users/statistics"
echo ""
`;

fs.writeFileSync('temp_deploy.sh', deployScript);
console.log('✅ 服务器部署脚本已创建');

// 4. 创建应用路由集成脚本
console.log('\n📝 创建应用路由集成脚本...');
const routeIntegrationScript = `
// 微信用户管理路由集成脚本
// 需要在 app.js 中添加以下代码

// 在其他路由之前添加
const wechatUsersRouter = require('./routes/wechat-users');
app.use('/', wechatUsersRouter);

// 确保静态文件服务正常
app.use('/js', express.static(path.join(__dirname, 'public/js')));
app.use('/css', express.static(path.join(__dirname, 'public/css')));

console.log('微信用户管理路由已集成');
`;

fs.writeFileSync('temp_route_integration.js', routeIntegrationScript);
console.log('✅ 路由集成脚本已创建');

console.log('\n🎯 部署准备完成！');
console.log('\n📋 部署步骤：');
console.log('1. 上传所有文件到阿里云服务器');
console.log('2. 执行数据库初始化脚本');
console.log('3. 集成路由到主应用');
console.log('4. 重启应用并测试');

console.log('\n🚀 下一步操作：');
console.log('1. 运行 scp 命令上传文件');
console.log('2. SSH 连接到服务器');
console.log('3. 执行部署脚本');
console.log('4. 测试功能');

console.log('\n✨ 微信用户管理功能部署脚本准备完成！');
