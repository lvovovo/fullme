/**
 * 诊断当前系统问题
 * 1. 微信通知不发送
 * 2. 管理员添加功能问题
 * 3. 反馈提交功能
 */

const path = require('path');

// 设置环境变量
process.env.NODE_ENV = 'development';

console.log('🔍 开始系统诊断...\n');

async function diagnose() {
    try {
        // 1. 检查环境变量配置
        console.log('1️⃣ 检查环境变量配置:');
        console.log('BASE_URL:', process.env.BASE_URL || '未设置');
        console.log('WECHAT_APP_ID:', process.env.WECHAT_APP_ID ? '已设置' : '未设置');
        console.log('WECHAT_APP_SECRET:', process.env.WECHAT_APP_SECRET ? '已设置' : '未设置');
        console.log('WECHAT_NOTIFICATION_ENABLED:', process.env.WECHAT_NOTIFICATION_ENABLED);
        console.log('');

        // 2. 检查数据库连接
        console.log('2️⃣ 检查数据库连接:');
        try {
            const { query } = require('./config/database');
            const result = await query('SELECT COUNT(*) as count FROM feedback_logs');
            console.log('✅ 数据库连接正常，反馈记录数:', result[0].count);
        } catch (error) {
            console.log('❌ 数据库连接失败:', error.message);
        }
        console.log('');

        // 3. 检查微信服务配置
        console.log('3️⃣ 检查微信服务配置:');
        try {
            const wechatConfig = require('./config/wechat');
            console.log('微信配置:');
            console.log('- appId:', wechatConfig.appId ? '已配置' : '未配置');
            console.log('- 通知开关:', wechatConfig.notification.enabled);
            console.log('- 管理员OpenID数量:', wechatConfig.notification.adminOpenIds.length);
            console.log('- 模板ID配置:');
            console.log('  - newFeedback:', wechatConfig.templates.newFeedback);
            console.log('  - progressUpdate:', wechatConfig.templates.progressUpdate);
            console.log('  - completion:', wechatConfig.templates.completion);
        } catch (error) {
            console.log('❌ 微信配置加载失败:', error.message);
        }
        console.log('');

        // 4. 检查最近的反馈记录
        console.log('4️⃣ 检查最近的反馈记录:');
        try {
            const { query } = require('./config/database');
            const recentFeedback = await query(`
                SELECT id, content, status, contact, user_phone, created_at 
                FROM feedback_logs 
                ORDER BY created_at DESC 
                LIMIT 3
            `);
            console.log('最近3条反馈记录:');
            recentFeedback.forEach(feedback => {
                console.log(`- ID: ${feedback.id}, 状态: ${feedback.status}, 联系方式: ${feedback.contact || feedback.user_phone || '无'}, 时间: ${feedback.created_at}`);
            });
        } catch (error) {
            console.log('❌ 查询反馈记录失败:', error.message);
        }
        console.log('');

        // 5. 检查微信权限表
        console.log('5️⃣ 检查微信权限配置:');
        try {
            const { query } = require('./config/database');
            const permissions = await query(`
                SELECT COUNT(*) as total, 
                       COUNT(CASE WHEN status = 'approved' THEN 1 END) as approved
                FROM wechat_permissions
            `);
            console.log('微信权限统计:');
            console.log(`- 总权限数: ${permissions[0].total}`);
            console.log(`- 已审核通过: ${permissions[0].approved}`);
            
            // 查看具体的权限记录
            const approvedPermissions = await query(`
                SELECT openid, real_name, store_id, created_at
                FROM wechat_permissions 
                WHERE status = 'approved' 
                ORDER BY created_at DESC 
                LIMIT 3
            `);
            console.log('最近通过的管理员:');
            approvedPermissions.forEach(perm => {
                console.log(`- ${perm.real_name} (${perm.openid.substring(0, 15)}...) 门店ID: ${perm.store_id}`);
            });
        } catch (error) {
            console.log('❌ 查询权限记录失败:', error.message);
        }
        console.log('');

        // 6. 测试微信服务访问
        console.log('6️⃣ 测试微信服务访问:');
        try {
            const wechatService = require('./services/wechatService');
            
            // 测试获取Access Token
            const accessToken = await wechatService.getAccessToken();
            console.log('✅ 微信Access Token获取成功:', accessToken ? '有效' : '无效');
            
            // 模拟发送通知测试（不实际发送）
            const testData = {
                id: 'TEST123',
                storeId: 1,
                storeName: '测试门店',
                roomNumber: '101',
                content: '测试反馈内容',
                contact: '13800138000'
            };
            
            console.log('📝 测试数据准备完成，可用于发送通知');
            
        } catch (error) {
            console.log('❌ 微信服务测试失败:', error.message);
        }
        console.log('');

        // 7. 诊断结论
        console.log('📊 诊断结论:');
        console.log('');
        
        console.log('🎯 可能的问题:');
        console.log('1. 模板消息格式更改后可能导致微信API调用失败');
        console.log('2. 环境变量BASE_URL更改后可能影响回调地址');
        console.log('3. 管理员添加可能需要特定的数据库字段');
        console.log('');
        
        console.log('🔧 建议的修复步骤:');
        console.log('1. 检查微信公众号后台的模板消息配置');
        console.log('2. 验证微信API的访问权限');
        console.log('3. 检查数据库表结构是否完整');
        console.log('4. 测试具体的错误日志');

    } catch (error) {
        console.error('❌ 诊断过程出错:', error);
    }
}

// 如果直接运行此脚本
if (require.main === module) {
    diagnose().then(() => {
        console.log('\n🏁 诊断完成！');
        process.exit(0);
    }).catch(error => {
        console.error('❌ 诊断失败:', error);
        process.exit(1);
    });
}

module.exports = { diagnose };