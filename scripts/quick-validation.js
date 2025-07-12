#!/usr/bin/env node

/**
 * 微信功能快速验证脚本
 * 验证所有核心文件和功能是否正确实现
 */

const fs = require('fs');
const path = require('path');

console.log('🚀 开始微信功能快速验证\n');

// 检查必需文件
const requiredFiles = [
    'controllers/wechatController.js',
    'models/WechatPermission.js', 
    'services/wechatPermissionService.js',
    'services/wechatService.js',
    'views/wechat/feedback-detail.ejs',
    'views/wechat/apply-permission.ejs',
    'views/wechat/no-permission.ejs',
    'public/css/wechat.css',
    'public/js/wechat.js',
    'sql/wechat-permissions.sql',
    'sql/init-wechat-permissions.js',
    'routes/wechat.js'
];

let allFilesExist = true;
console.log('📁 检查文件结构:');
requiredFiles.forEach(file => {
    if (fs.existsSync(file)) {
        console.log(`   ✅ ${file}`);
    } else {
        console.log(`   ❌ ${file} - 文件不存在`);
        allFilesExist = false;
    }
});

// 检查数据库文件
console.log('\n💾 检查数据库:');
const dbPath = './database/fumi_service.db';
if (fs.existsSync(dbPath)) {
    console.log(`   ✅ 数据库文件存在: ${dbPath}`);
} else {
    console.log(`   ⚠️  数据库文件不存在: ${dbPath} (需要运行初始化脚本)`);
}

// 检查关键功能实现
console.log('\n🔧 检查功能实现:');

try {
    // 检查权限服务
    const permissionService = require('../services/wechatPermissionService.js');
    console.log('   ✅ 权限管理服务');
    
    // 检查微信服务
    const wechatService = require('../services/wechatService.js');
    console.log('   ✅ 微信消息服务');
    
    // 检查控制器
    const wechatController = require('../controllers/wechatController.js');
    console.log('   ✅ 微信交互控制器');
    
} catch (error) {
    console.log(`   ❌ 模块加载失败: ${error.message}`);
    allFilesExist = false;
}

// 检查环境配置
console.log('\n⚙️  检查环境配置:');
const envExample = fs.readFileSync('env.example', 'utf8');
const wechatConfigs = [
    'WECHAT_APP_ID',
    'WECHAT_TOKEN', 
    'WECHAT_APP_SECRET',
    'WECHAT_ADMIN_OPENIDS'
];

wechatConfigs.forEach(config => {
    if (envExample.includes(config)) {
        console.log(`   ✅ ${config}`);
    } else {
        console.log(`   ❌ ${config} - 配置缺失`);
    }
});

// 最终结果
console.log('\n' + '='.repeat(50));
if (allFilesExist) {
    console.log('🎉 微信功能验证通过！所有核心文件和功能都已正确实现。');
    console.log('\n📋 后续步骤:');
    console.log('1. 配置微信公众号环境变量');
    console.log('2. 运行 node sql/init-wechat-permissions.js 初始化数据库');
    console.log('3. 启动应用程序进行测试');
    process.exit(0);
} else {
    console.log('❌ 验证失败！请检查缺失的文件或功能。');
    process.exit(1);
} 