const axios = require('axios');
const FormData = require('form-data');

async function testFeedbackSubmission() {
    console.log('=== 测试反馈提交修复 ===\n');

    // 测试URL - 使用固定格式
    const testUrl = 'http://8.138.197.23:3000/public/feedback/store-1/room-111';
    
    console.log('📋 测试步骤:');
    console.log('1. 先访问表单页面');
    console.log('2. 然后提交反馈数据');
    console.log();

    try {
        // 1. 测试获取反馈表单页面
        console.log('🔍 测试获取反馈表单...');
        const formResponse = await axios.get(testUrl, {
            timeout: 10000,
            headers: {
                'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 14_7_1 like Mac OS X) AppleWebKit/605.1.15'
            }
        });
        
        if (formResponse.status === 200) {
            console.log('✅ 表单页面加载成功 (状态码: 200)');
            
            // 检查页面内容
            if (formResponse.data.includes('房间反馈') && formResponse.data.includes('反馈内容')) {
                console.log('✅ 表单内容正确');
            } else {
                console.log('⚠️  表单内容可能有问题');
            }
        } else {
            console.log(`❌ 表单页面加载失败 (状态码: ${formResponse.status})`);
        }

        // 2. 测试提交反馈数据
        console.log('\n📝 测试提交反馈数据...');
        
        const formData = new FormData();
        formData.append('content', '这是一个测试反馈内容 - 修复验证');
        formData.append('contact', '13800138000');

        const submitResponse = await axios.post(testUrl, formData, {
            timeout: 15000,
            headers: {
                ...formData.getHeaders(),
                'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 14_7_1 like Mac OS X) AppleWebKit/605.1.15'
            }
        });

        console.log(`📊 提交响应状态码: ${submitResponse.status}`);
        console.log('📊 响应内容:', JSON.stringify(submitResponse.data, null, 2));

        if (submitResponse.status === 200 && submitResponse.data.success) {
            console.log('\n🎉 反馈提交测试成功！');
            console.log('✅ 修复已生效');
            
            if (submitResponse.data.data && submitResponse.data.data.id) {
                console.log(`📝 反馈ID: ${submitResponse.data.data.id}`);
            }
        } else {
            console.log('\n❌ 反馈提交测试失败');
            console.log('❌ 需要进一步检查');
        }

    } catch (error) {
        console.error('\n❌ 测试过程中发生错误:');
        if (error.response) {
            console.error('状态码:', error.response.status);
            console.error('响应头:', error.response.headers);
            console.error('响应内容:', error.response.data);
        } else if (error.request) {
            console.error('请求错误:', error.message);
        } else {
            console.error('其他错误:', error.message);
        }
    }

    console.log('\n📋 手动测试建议:');
    console.log('1. 打开微信或浏览器');
    console.log('2. 访问: http://8.138.197.23:3000/public/feedback/store-1/room-111');
    console.log('3. 填写反馈内容并提交');
    console.log('4. 检查是否出现"提交成功"消息');
}

// 如果是直接运行此脚本
if (require.main === module) {
    testFeedbackSubmission().catch(console.error);
}

module.exports = { testFeedbackSubmission }; 