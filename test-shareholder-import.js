const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');

// 用于存储cookie
let sessionCookie = '';

// 创建axios实例
const client = axios.create({
    baseURL: 'http://localhost:8001',
    maxRedirects: 0, // 禁用自动重定向
    validateStatus: function (status) {
        return status >= 200 && status < 400; // 接受重定向状态码
    }
});

// 添加请求拦截器来设置cookie
client.interceptors.request.use(config => {
    if (sessionCookie) {
        config.headers.Cookie = sessionCookie;
    }
    return config;
});

// 添加响应拦截器来保存cookie
client.interceptors.response.use(response => {
    if (response.headers['set-cookie']) {
        sessionCookie = response.headers['set-cookie'].join('; ');
    }
    return response;
});

async function testShareholderImport() {
    try {
        console.log('🔍 测试股东导入功能...');

        // 1. 先登录
        console.log('🔐 登录系统...');
        try {
            const loginResponse = await client.post('/auth/login', {
                username: 'admin',
                password: '123456'
            });
            console.log('✅ 登录成功');
        } catch (error) {
            if (error.response && error.response.status === 302) {
                console.log('✅ 登录成功 (重定向)');
            } else {
                throw error;
            }
        }

        // 2. 测试导入包含股东信息的公司
        console.log('📤 导入包含股东信息的公司...');
        
        const formData = new FormData();
        formData.append('csvFile', fs.createReadStream('test-shareholders-fix.csv'));

        const importResponse = await client.post('/finance/api/companies/batch-import', formData, {
            headers: {
                ...formData.getHeaders(),
            }
        });

        console.log('✅ 导入结果:', importResponse.data);

        // 3. 获取公司列表验证
        console.log('📋 验证公司导入结果...');
        const companiesResponse = await client.get('/finance/api/companies-search?keyword=');
        const companies = companiesResponse.data.data || [];
        
        console.log(`✅ 成功导入 ${companies.length} 家公司`);
        
        // 4. 检查每个公司的股东信息 - 重点检查测试数据
        const testCompanies = companies.filter(c =>
            c.name.includes('测试科技') ||
            c.name.includes('云端信息') ||
            c.name.includes('创新软件') ||
            c.name.includes('富米酒店管理') ||
            c.name.includes('智慧公寓管理')
        );

        console.log(`🔍 找到 ${testCompanies.length} 家测试公司`);

        for (const company of testCompanies.length > 0 ? testCompanies : companies.slice(-5)) { // 优先检查测试公司
            console.log(`\n🏢 检查公司: ${company.name}`);
            
            try {
                const shareholdersResponse = await client.get(`/finance/api/companies/${company.id}/shareholders`);
                const shareholders = shareholdersResponse.data.data || [];
                
                console.log(`  👥 股东数量: ${shareholders.length}`);
                shareholders.forEach(shareholder => {
                    console.log(`    - ${shareholder.name}: ${shareholder.percentage}% (实缴: ¥${shareholder.paid_capital})`);
                });
                
                if (shareholders.length === 0) {
                    console.log('  ⚠️  警告: 该公司没有股东信息');
                }
            } catch (error) {
                console.log(`  ❌ 获取股东信息失败: ${error.message}`);
            }
        }
        
        console.log('\n🎉 股东导入功能测试完成！');
        
    } catch (error) {
        console.error('❌ 测试失败:', error.message);
        if (error.response) {
            console.error('响应数据:', error.response.data);
        }
    }
}

testShareholderImport();
