const axios = require('axios');

async function testFeedback() {
    console.log('🧪 测试反馈提交修复...\n');

    try {
        const url = 'http://8.138.197.23:3000/public/feedback/store-1/room-111';
        
        // 使用form-data格式提交
        const params = new URLSearchParams();
        params.append('content', '测试反馈内容 - 修复验证');
        params.append('contact', '13800138000');

        console.log('📤 发送测试请求...');
        const response = await axios.post(url, params, {
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 14_7_1 like Mac OS X)'
            },
            timeout: 10000
        });

        console.log('📊 响应状态:', response.status);
        console.log('📊 响应数据:', JSON.stringify(response.data, null, 2));

        if (response.status === 200 && response.data.success) {
            console.log('\n🎉 修复成功！');
            console.log('✅ 反馈提交功能正常工作');
        } else {
            console.log('\n❌ 还有问题需要解决');
        }

    } catch (error) {
        console.error('❌ 测试失败:', error.response ? {
            status: error.response.status,
            data: error.response.data
        } : error.message);
    }
}

testFeedback(); 