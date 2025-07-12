const axios = require('axios');

async function testServer() {
    try {
        console.log('🔍 测试服务器连接...');
        
        // 测试主页
        const response = await axios.get('http://localhost:8001');
        console.log('✅ 服务器响应正常');
        
        // 测试公司管理页面
        const companiesResponse = await axios.get('http://localhost:8001/finance/companies');
        console.log('✅ 公司管理页面可访问');
        
        console.log('\n🎉 服务器测试通过！');
        console.log('📋 访问地址:');
        console.log('- 主页: http://localhost:8001');
        console.log('- 登录: http://localhost:8001/auth/login');
        console.log('- 公司管理: http://localhost:8001/finance/companies');
        
        console.log('\n🔧 修复功能测试:');
        console.log('1. 批量导入: 使用 test-companies.csv 文件测试');
        console.log('2. 批量删除: 选择多个公司后测试删除功能');
        console.log('3. 注册资金显示: 确认不再显示¥0');
        
    } catch (error) {
        console.error('❌ 服务器测试失败:', error.message);
        if (error.code === 'ECONNREFUSED') {
            console.log('💡 请确保服务器正在运行: node app.js');
        }
    }
}

testServer();
