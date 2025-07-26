#!/usr/bin/env node

/**
 * 微信工单推送完整测试脚本
 * 用于在阿里云服务器测试完整的工单处理流程
 */

require('dotenv').config();
const wechatService = require('./services/wechatService');
const { query } = require('./config/database');

async function testCompleteWorkflow() {
    console.log('🚀 开始测试完整的微信工单处理流程...\n');
    
    try {
        // 1. 检查权限配置
        console.log('1️⃣ 检查权限配置...');
        const permissions = await query('SELECT COUNT(*) as count FROM wechat_permissions WHERE status = "approved"');
        console.log(`✅ 找到 ${permissions[0].count} 个已授权管理员\n`);
        
        // 2. 检查门店数据
        console.log('2️⃣ 检查门店数据...');
        const stores = await query('SELECT id, name FROM stores LIMIT 3');
        stores.forEach(store => console.log(`- 门店${store.id}: ${store.name}`));
        console.log('');
        
        // 3. 测试新工单推送
        console.log('3️⃣ 测试新工单推送...');
        const testFeedback = {
            id: 999,
            storeId: 3,
            storeName: '珠海商都店', 
            roomNumber: '888',
            content: '客房空调不制冷，请安排维修师傅尽快处理。客人反映房间温度过高，影响休息。',
            contact: '13800138888',
            status: 'received'
        };
        
        const pushResult = await wechatService.sendNewFeedbackNotification(testFeedback);
        console.log('推送结果:', JSON.stringify(pushResult, null, 2));
        
        if (pushResult.success) {
            const successCount = pushResult.results.filter(r => r.success).length;
            console.log(`✅ 成功推送给 ${successCount}/${pushResult.receiverCount} 个管理员`);
            
            if (successCount > 0) {
                console.log('\n🎉 微信工单推送测试成功！');
                console.log('\n📱 请检查管理员微信是否收到模板消息通知');
                console.log('📝 消息格式应包含:');
                console.log('   - 联系方式: 13800138888');
                console.log('   - 投诉门店: 珠海商都店-888');
                console.log('   - 投诉原因: 客房空调不制冷，请安排维修师傅...');
                console.log('   - 订单状态: 未接单');
                
                console.log('\n🔗 点击消息应跳转到详情页面，包含:');
                console.log('   - "标记为处理中" 按钮（未接单时显示）');
                console.log('   - "标记为已完成" 按钮（接单后显示）');
                console.log('   - "关闭" 按钮');
            } else {
                console.log('❌ 所有推送都失败了，请检查错误信息');
                pushResult.results.forEach(r => {
                    if (!r.success) {
                        console.log(`   - ${r.openId}: ${r.error}`);
                    }
                });
            }
        } else {
            console.log('❌ 推送失败:', pushResult.message || '未知错误');
        }
        
        console.log('\n🎯 测试接单流程:');
        console.log('1. 管理员点击微信消息进入详情页面');
        console.log('2. 点击"标记为处理中"按钮');
        console.log('3. 系统应发送接单通知给所有管理员');
        console.log('4. 接单人点击"标记为已完成"按钮');
        console.log('5. 系统应发送完成通知给所有管理员');
        
    } catch (error) {
        console.error('❌ 测试过程中发生错误:', error);
    }
}

// 如果直接运行此脚本
if (require.main === module) {
    testCompleteWorkflow();
}

module.exports = { testCompleteWorkflow };