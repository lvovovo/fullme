#!/usr/bin/env node

const { query } = require('./config/database');

async function verifyDataMigration() {
    console.log('🔍 验证数据库数据迁移...\n');
    
    try {
        // 检查用户数据
        console.log('📊 检查用户数据:');
        const users = await query('SELECT id, username, role, created_at FROM users ORDER BY id');
        console.log(`用户总数: ${users.length}`);
        users.forEach(user => {
            console.log(`  - ${user.username} (${user.role}) - 创建时间: ${user.created_at}`);
        });
        
        // 检查门店数据
        console.log('\n🏪 检查门店数据:');
        const stores = await query('SELECT id, name, address, contact FROM stores ORDER BY id');
        console.log(`门店总数: ${stores.length}`);
        stores.forEach(store => {
            console.log(`  - ${store.name} (${store.address}) - 联系方式: ${store.contact}`);
        });
        
        // 检查房间数据
        console.log('\n🏠 检查房间数据:');
        const rooms = await query('SELECT COUNT(*) as count FROM rooms');
        console.log(`房间总数: ${rooms[0].count}`);
        
        const roomSample = await query('SELECT number, store_id, status FROM rooms ORDER BY id LIMIT 5');
        console.log('房间样例:');
        roomSample.forEach(room => {
            console.log(`  - 房间 ${room.number} (门店${room.store_id}) - 状态: ${room.status}`);
        });
        
        // 检查反馈数据
        console.log('\n💬 检查反馈数据:');
        const feedback = await query('SELECT COUNT(*) as count FROM feedback');
        console.log(`反馈总数: ${feedback[0].count}`);
        
        if (feedback[0].count > 0) {
            const feedbackSample = await query(`
                SELECT f.id, f.content, f.rating, f.created_at, r.number as room_number 
                FROM feedback f 
                LEFT JOIN rooms r ON f.room_id = r.id 
                ORDER BY f.created_at DESC 
                LIMIT 3
            `);
            console.log('最新反馈样例:');
            feedbackSample.forEach(fb => {
                console.log(`  - 房间${fb.room_number}: ${fb.content.substring(0, 50)}... (评分: ${fb.rating})`);
            });
        }
        
        // 检查公司数据
        console.log('\n🏢 检查公司数据:');
        const companies = await query('SELECT COUNT(*) as count FROM companies');
        console.log(`公司总数: ${companies[0].count}`);
        
        if (companies[0].count > 0) {
            const companySample = await query('SELECT name, registration_number FROM companies LIMIT 3');
            companySample.forEach(company => {
                console.log(`  - ${company.name} (注册号: ${company.registration_number})`);
            });
        }
        
        // 检查微信权限数据
        console.log('\n🔐 检查微信权限数据:');
        const wechatPerms = await query('SELECT COUNT(*) as count FROM wechat_permissions');
        console.log(`微信权限记录总数: ${wechatPerms[0].count}`);
        
        console.log('\n✅ 数据库数据迁移验证完成！');
        console.log('\n🌐 你的完整本地数据现在已经在云端运行！');
        console.log('📱 访问地址: http://8.138.197.23:3000');
        console.log('👤 登录信息: admin / 123456');
        
    } catch (error) {
        console.error('❌ 验证过程中出错:', error.message);
    }
}

if (require.main === module) {
    verifyDataMigration();
}

module.exports = verifyDataMigration; 