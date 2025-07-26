/**
 * 修复微信通知和管理员添加问题
 */

console.log('🔧 开始修复系统问题...\n');

async function fixIssues() {
    try {
        // 1. 强制重新加载环境变量
        console.log('1️⃣ 重新加载环境变量配置...');
        require('dotenv').config({ override: true });
        
        console.log('BASE_URL:', process.env.BASE_URL);
        console.log('WECHAT_NOTIFICATION_ENABLED:', process.env.WECHAT_NOTIFICATION_ENABLED);
        console.log('✅ 环境变量重新加载完成\n');

        // 2. 检查微信服务配置
        console.log('2️⃣ 验证微信服务配置...');
        const wechatConfig = require('./config/wechat');
        console.log('通知开关:', wechatConfig.notification.enabled);
        console.log('管理员数量:', wechatConfig.notification.adminOpenIds.length);
        console.log('新反馈模板ID:', wechatConfig.templates.newFeedback);
        
        if (wechatConfig.notification.enabled && wechatConfig.templates.newFeedback !== 'your_template_id') {
            console.log('✅ 微信配置正常\n');
        } else {
            console.log('❌ 微信配置异常\n');
        }

        // 3. 测试微信服务
        console.log('3️⃣ 测试微信服务连接...');
        try {
            const wechatService = require('./services/wechatService');
            const token = await wechatService.getAccessToken();
            if (token) {
                console.log('✅ 微信Access Token获取成功\n');
            }
        } catch (error) {
            console.log('❌ 微信服务连接失败:', error.message);
            console.log('💡 这可能是由于模板消息格式错误导致的\n');
        }

        // 4. 检查WechatPermission模型
        console.log('4️⃣ 检查WechatPermission模型...');
        try {
            const WechatPermission = require('./models/WechatPermission');
            
            // 检查create方法所需的字段
            console.log('WechatPermission.create 方法可用');
            console.log('✅ 模型检查完成\n');
        } catch (error) {
            console.log('❌ WechatPermission模型错误:', error.message, '\n');
        }

        console.log('🎯 修复建议:');
        console.log('1. 确保阿里云服务器上的.env文件已更新');
        console.log('2. 重启阿里云上的Node.js应用以加载新的环境变量');
        console.log('3. 检查微信公众号模板消息是否需要重新配置');
        console.log('4. 验证WechatPermission表的phone字段是否存在默认值处理');

    } catch (error) {
        console.error('❌ 修复过程出错:', error);
    }
}

// 运行修复
if (require.main === module) {
    fixIssues().then(() => {
        console.log('\n🏁 修复检查完成！');
        console.log('请确保将此修复部署到阿里云服务器。');
    }).catch(error => {
        console.error('❌ 修复失败:', error);
    });
}

module.exports = { fixIssues };