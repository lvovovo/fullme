const { exec } = require('child_process');

console.log('🔍 正在调试dashboard白屏问题...\n');

const sshBase = 'ssh -i public/fullme-zhfumi-key.pem root@8.138.197.23';

// 创建远程测试脚本
const testScript = `
cd feedback_system

# 创建测试脚本
cat > test_dashboard.js << 'EOF'
const Store = require('./models/Store');
const Room = require('./models/Room');
const Feedback = require('./models/Feedback');

console.log('=== 开始测试模型方法 ===');

async function testModels() {
    try {
        console.log('1. 测试Store.getAll()...');
        const stores = await Store.getAll();
        console.log('✅ Store.getAll() 成功, 数量:', stores.length);
        
        console.log('2. 测试Room.getStats()...');
        const roomStats = await Room.getStats();
        console.log('✅ Room.getStats() 成功:', roomStats);
        
        console.log('3. 测试Feedback.getStats()...');
        const feedbackStats = await Feedback.getStats();
        console.log('✅ Feedback.getStats() 成功:', feedbackStats);
        
        console.log('4. 测试Feedback.getRecent()...');
        const recentFeedback = await Feedback.getRecent(5);
        console.log('✅ Feedback.getRecent() 成功, 数量:', recentFeedback.length);
        
        console.log('\\n=== 所有模型方法测试通过 ===');
        
    } catch (error) {
        console.error('❌ 模型方法测试失败:', error.message);
        console.error('错误详情:', error);
    }
}

testModels().then(() => {
    console.log('\\n=== 测试完成 ===');
    process.exit(0);
}).catch(err => {
    console.error('❌ 测试异常:', err);
    process.exit(1);
});
EOF

# 运行测试
echo "运行dashboard模型测试..."
node test_dashboard.js
`;

function runRemoteTest() {
    return new Promise((resolve) => {
        console.log('📊 运行dashboard模型测试...');
        console.log('─'.repeat(50));
        
        exec(`${sshBase} "${testScript}"`, { timeout: 30000 }, (error, stdout, stderr) => {
            if (error) {
                console.log(`❌ 错误: ${error.message}`);
            } else {
                console.log(stdout);
                if (stderr) console.log(`⚠️ ${stderr}`);
            }
            resolve();
        });
    });
}

async function testDashboardRoute() {
    console.log('\n🌐 测试dashboard路由...');
    console.log('─'.repeat(50));
    
    const testCommands = [
        'curl -s -c cookies.txt -X POST http://localhost:3000/auth/login -d "username=admin&password=admin123" -H "Content-Type: application/x-www-form-urlencoded"',
        'curl -s -b cookies.txt http://localhost:3000/dashboard | head -50'
    ];
    
    for (const cmd of testCommands) {
        console.log(`执行: ${cmd.substring(0, 80)}...`);
        await new Promise((resolve) => {
            exec(`${sshBase} "${cmd}"`, (error, stdout, stderr) => {
                if (stdout) console.log(stdout);
                if (stderr) console.log(`⚠️ ${stderr}`);
                resolve();
            });
        });
    }
}

async function checkDashboardLogs() {
    console.log('\n📋 检查dashboard相关日志...');
    console.log('─'.repeat(50));
    
    return new Promise((resolve) => {
        const cmd = `${sshBase} "cd feedback_system && pm2 logs feedback --lines 30 --nostream | grep -i dashboard || echo '没有dashboard相关日志'"`;
        exec(cmd, (error, stdout, stderr) => {
            console.log(stdout);
            resolve();
        });
    });
}

async function main() {
    await runRemoteTest();
    await testDashboardRoute();
    await checkDashboardLogs();
    
    console.log('\n✅ Dashboard调试完成！');
    console.log('\n💡 如果模型测试通过但dashboard仍然白屏，可能是前端JavaScript问题');
    console.log('建议检查浏览器开发者工具的Console标签');
}

main().catch(console.error); 