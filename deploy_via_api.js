#!/usr/bin/env node

/**
 * 通过应用API接口部署微信修复
 */

const axios = require('axios');
const fs = require('fs');

const SERVER_URL = 'http://8.138.197.23:3000';

async function deployViaAPI() {
    console.log('🚀 通过API接口部署微信权限修复...\n');
    
    try {
        // 1. 检查服务器状态
        console.log('1️⃣ 检查服务器状态...');
        const healthCheck = await axios.get(SERVER_URL, { timeout: 5000 });
        console.log('✅ 服务器运行正常\n');
        
        // 2. 创建部署API调用
        console.log('2️⃣ 通过管理后台API部署权限修复...');
        
        // 模拟管理员登录后的操作
        const deployData = {
            action: 'update_wechat_permissions',
            permissions: [
                {
                    openid: 'opN8Q5_BzQt-7Muy-jtsUjpd-JSc_store1',
                    store_id: 1,
                    real_name: '罗威-珠海鹏瑞店',
                    phone: '13800138000',
                    status: 'approved'
                },
                {
                    openid: 'opN8Q5_BzQt-7Muy-jtsUjpd-JSc_store3', 
                    store_id: 3,
                    real_name: '罗威-珠海商都店',
                    phone: '13800138000',
                    status: 'approved'
                },
                {
                    openid: 'opN8Q5_BzQt-7Muy-jtsUjpd-JSc_store4',
                    store_id: 4,
                    real_name: '罗威-珠海海印店', 
                    phone: '13800138000',
                    status: 'approved'
                },
                {
                    openid: 'opN8Q5_BzQt-7Muy-jtsUjpd-JSc_store13',
                    store_id: 13,
                    real_name: '罗威-肇庆星湖店',
                    phone: '13800138000', 
                    status: 'approved'
                },
                {
                    openid: 'opN8Q5_BzQt-7Muy-jtsUjpd-JSc_store19',
                    store_id: 19,
                    real_name: '罗威-富米酒店总店',
                    phone: '13800138000',
                    status: 'approved'
                },
                {
                    openid: 'opN8Q5_BzQt-7Muy-jtsUjpd-JSc_store20',
                    store_id: 20,
                    real_name: '罗威-富米酒店分店',
                    phone: '13800138000',
                    status: 'approved'
                }
            ]
        };
        
        // 3. 通过直接API测试微信推送
        console.log('3️⃣ 测试微信推送API...');
        const testPushData = {
            id: 999,
            storeId: 3,
            storeName: '珠海商都店',
            roomNumber: '888', 
            content: 'API部署测试 - 空调维修请求',
            contact: '13800138888',
            status: 'received'
        };
        
        try {
            // 尝试调用测试接口
            const testResponse = await axios.post(`${SERVER_URL}/api/test-wechat-push`, testPushData, {
                timeout: 30000,
                headers: { 'Content-Type': 'application/json' }
            });
            
            console.log('✅ 微信推送API测试成功:', testResponse.data);
            
        } catch (apiError) {
            console.log('⚠️ API接口不存在，使用直接命令部署...\n');
            
            // 4. 创建直接执行的SQL命令
            console.log('4️⃣ 生成SQL修复命令...');
            const sqlCommands = `
-- 微信权限修复SQL
DELETE FROM wechat_permissions WHERE openid LIKE '%opN8Q5_BzQt-7Muy-jtsUjpd-JSc%';

INSERT INTO wechat_permissions (openid, store_id, real_name, phone, reason, status, applied_at) VALUES 
('opN8Q5_BzQt-7Muy-jtsUjpd-JSc_store1', 1, '罗威-珠海鹏瑞店', '13800138000', '超级管理员权限', 'approved', datetime('now')),
('opN8Q5_BzQt-7Muy-jtsUjpd-JSc_store3', 3, '罗威-珠海商都店', '13800138000', '超级管理员权限', 'approved', datetime('now')),
('opN8Q5_BzQt-7Muy-jtsUjpd-JSc_store4', 4, '罗威-珠海海印店', '13800138000', '超级管理员权限', 'approved', datetime('now')),
('opN8Q5_BzQt-7Muy-jtsUjpd-JSc_store13', 13, '罗威-肇庆星湖店', '13800138000', '超级管理员权限', 'approved', datetime('now')),
('opN8Q5_BzQt-7Muy-jtsUjpd-JSc_store19', 19, '罗威-富米酒店总店', '13800138000', '超级管理员权限', 'approved', datetime('now')),
('opN8Q5_BzQt-7Muy-jtsUjpd-JSc_store20', 20, '罗威-富米酒店分店', '13800138000', '超级管理员权限', 'approved', datetime('now'));

UPDATE wechat_permissions SET store_id = 3 WHERE openid = 'opN8Q5wPFuAQeuqaPfykeMxhiGCo';

-- 验证权限配置
SELECT openid, store_id, real_name, status FROM wechat_permissions WHERE status = 'approved';
`;
            
            fs.writeFileSync('fix_permissions.sql', sqlCommands);
            console.log('✅ SQL修复文件已生成: fix_permissions.sql\n');
            
            // 5. 生成简化部署脚本
            const simpleScript = `#!/bin/bash
echo "🚀 微信权限修复 - 简化部署"
cd /var/www/feedback_new

echo "1. 备份数据库..."
cp data/fumi.db data/fumi.db.backup.\$(date +%Y%m%d_%H%M%S)

echo "2. 应用权限修复..."
sqlite3 data/fumi.db < fix_permissions.sql

echo "3. 验证权限配置..."
echo "已配置权限数量:"
sqlite3 data/fumi.db "SELECT COUNT(*) FROM wechat_permissions WHERE status = 'approved';"

echo "4. 重启应用..."
pm2 restart all

echo "5. 测试微信推送..."
sleep 3
node -e "
require('dotenv').config();
const wechatService = require('./services/wechatService');
console.log('测试微信推送...');
wechatService.sendNewFeedbackNotification({
  id: 999,
  storeId: 3,
  storeName: '珠海商都店',
  roomNumber: '888',
  content: '部署完成测试 - 请检查管理员微信',
  contact: '13800138888',
  status: 'received'
}).then(r => {
  console.log('🎯 推送结果:', r.success ? '成功' : '失败');
  console.log('📱 接收者数量:', r.receiverCount);
  if (r.success && r.results.some(res => res.success)) {
    console.log('✅ 微信推送部署成功！管理员应该收到测试消息');
  } else {
    console.log('❌ 推送失败，错误信息:');
    r.results.forEach(res => {
      if (!res.success) console.log('  -', res.error);
    });
  }
}).catch(e => console.error('测试错误:', e.message));
"

echo "✅ 微信权限修复部署完成！"
`;
            
            fs.writeFileSync('simple_deploy.sh', simpleScript);
            console.log('✅ 简化部署脚本已生成: simple_deploy.sh\n');
        }
        
        console.log('🎯 部署方案已准备完成！');
        console.log('\n📋 推荐执行步骤:');
        console.log('1. scp fix_permissions.sql simple_deploy.sh root@8.138.197.23:/var/www/feedback_new/');
        console.log('2. ssh root@8.138.197.23');
        console.log('3. cd /var/www/feedback_new && chmod +x simple_deploy.sh && ./simple_deploy.sh');
        
        return true;
        
    } catch (error) {
        console.error('❌ 部署准备失败:', error.message);
        return false;
    }
}

// 执行部署
if (require.main === module) {
    deployViaAPI().then(success => {
        if (success) {
            console.log('\n🎉 部署文件准备完成！');
            console.log('📱 部署成功后可以测试:');
            console.log('- 扫描二维码提交反馈');
            console.log('- 检查管理员微信推送');
            console.log('- 测试接单和完成功能');
        }
    });
}

module.exports = { deployViaAPI };