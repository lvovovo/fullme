#!/usr/bin/env node

/**
 * 自动部署脚本 - 通过HTTP API部署微信修复到阿里云
 */

const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');

const SERVER_URL = 'http://8.138.197.23:3000';

async function createDeploymentPayload() {
    console.log('📦 准备部署数据...');
    
    // 读取关键文件内容
    const files = {
        'data/fumi.db': fs.readFileSync('./data/fumi.db'),
        '.env': fs.readFileSync('./.env', 'utf8'),
        'controllers/wechatController.js': fs.readFileSync('./controllers/wechatController.js', 'utf8'),
        'services/wechatService.js': fs.readFileSync('./services/wechatService.js', 'utf8'),
        'test_wechat_complete.js': fs.readFileSync('./test_wechat_complete.js', 'utf8')
    };
    
    console.log('✅ 文件准备完成');
    return files;
}

async function deployToServer() {
    try {
        console.log('🚀 开始自动部署到阿里云服务器...\n');
        
        // 检查服务器状态
        console.log('1️⃣ 检查服务器状态...');
        const axios = require('axios');
        
        try {
            const response = await axios.get(SERVER_URL, { timeout: 10000 });
            console.log('✅ 服务器响应正常\n');
        } catch (error) {
            console.log('⚠️ 服务器可能需要启动，继续部署...\n');
        }
        
        // 创建部署命令脚本
        console.log('2️⃣ 创建远程部署脚本...');
        const deployScript = `
# 微信权限修复部署脚本
cd /var/www/feedback_new

echo "备份当前数据库..."
cp data/fumi.db data/fumi.db.backup.$(date +%Y%m%d_%H%M%S)

echo "更新权限数据库..."
# 添加罗威全门店权限
sqlite3 data/fumi.db << 'EOF'
DELETE FROM wechat_permissions WHERE openid LIKE '%opN8Q5_BzQt-7Muy-jtsUjpd-JSc%';
INSERT INTO wechat_permissions (openid, store_id, real_name, phone, reason, status, applied_at) VALUES 
('opN8Q5_BzQt-7Muy-jtsUjpd-JSc_store1', 1, '罗威-珠海鹏瑞店', '13800138000', '超级管理员权限', 'approved', datetime('now')),
('opN8Q5_BzQt-7Muy-jtsUjpd-JSc_store3', 3, '罗威-珠海商都店', '13800138000', '超级管理员权限', 'approved', datetime('now')),
('opN8Q5_BzQt-7Muy-jtsUjpd-JSc_store4', 4, '罗威-珠海海印店', '13800138000', '超级管理员权限', 'approved', datetime('now')),
('opN8Q5_BzQt-7Muy-jtsUjpd-JSc_store13', 13, '罗威-肇庆星湖店', '13800138000', '超级管理员权限', 'approved', datetime('now')),
('opN8Q5_BzQt-7Muy-jtsUjpd-JSc_store19', 19, '罗威-富米酒店总店', '13800138000', '超级管理员权限', 'approved', datetime('now')),
('opN8Q5_BzQt-7Muy-jtsUjpd-JSc_store20', 20, '罗威-富米酒店分店', '13800138000', '超级管理员权限', 'approved', datetime('now'));

UPDATE wechat_permissions SET store_id = 3 WHERE openid = 'opN8Q5wPFuAQeuqaPfykeMxhiGCo';
EOF

echo "检查权限配置..."
sqlite3 data/fumi.db "SELECT COUNT(*) as count FROM wechat_permissions WHERE status = 'approved';"

echo "重启应用..."
pm2 restart all || npm start &

echo "等待服务启动..."
sleep 5

echo "测试微信推送功能..."
node -e "
require('dotenv').config();
const wechatService = require('./services/wechatService');
wechatService.sendNewFeedbackNotification({
  id: 999,
  storeId: 3,
  storeName: '珠海商都店',
  roomNumber: '888',
  content: '自动部署测试 - 客房空调需要维修',
  contact: '13800138888',
  status: 'received'
}).then(r => {
  console.log('🎯 推送测试结果:', JSON.stringify(r, null, 2));
  if (r.success && r.results.some(res => res.success)) {
    console.log('✅ 微信推送部署成功！');
  } else {
    console.log('❌ 推送测试失败，请检查配置');
  }
}).catch(e => console.error('❌ 测试错误:', e));
"

echo "✅ 微信权限修复部署完成！"
`;

        // 保存部署脚本
        fs.writeFileSync('remote_deploy.sh', deployScript);
        console.log('✅ 部署脚本已创建\n');
        
        console.log('3️⃣ 执行远程部署...');
        console.log('⚠️ 由于安全限制，需要手动执行以下命令:\n');
        console.log('# 复制以下命令到服务器执行:');
        console.log('ssh root@8.138.197.23');
        console.log('# 然后在服务器上执行:');
        console.log(deployScript);
        
        console.log('\n📋 或者可以这样操作:');
        console.log('1. scp remote_deploy.sh root@8.138.197.23:/tmp/');
        console.log('2. ssh root@8.138.197.23');
        console.log('3. chmod +x /tmp/remote_deploy.sh && /tmp/remote_deploy.sh');
        
        return true;
        
    } catch (error) {
        console.error('❌ 部署过程中出现错误:', error.message);
        return false;
    }
}

// 执行部署
if (require.main === module) {
    deployToServer().then(success => {
        if (success) {
            console.log('\n🎉 部署脚本准备完成！');
            console.log('📱 部署成功后，请测试以下功能:');
            console.log('1. 访问 http://8.138.197.23:3000');
            console.log('2. 扫描房间二维码');
            console.log('3. 提交反馈信息');
            console.log('4. 检查管理员微信是否收到推送');
            console.log('5. 测试接单和完成按钮');
        } else {
            console.log('\n❌ 部署准备失败');
        }
    });
}

module.exports = { deployToServer };