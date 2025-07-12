const { exec } = require('child_process');

console.log('🔍 深度调试Dashboard数据问题\n');

const sshBase = 'ssh -i public/fullme-zhfumi-key.pem root@8.138.197.23';

async function runCmd(cmd, desc) {
    console.log(`${desc}...`);
    return new Promise((resolve) => {
        exec(`${sshBase} "${cmd}"`, { timeout: 15000 }, (error, stdout, stderr) => {
            if (stdout) console.log(stdout.trim());
            if (stderr) console.log('错误:', stderr.trim());
            resolve(stdout);
        });
    });
}

async function debugDashboard() {
    console.log('🕵️ 开始深度调试...\n');
    
    // 1. 查看最新错误日志
    console.log('1️⃣ 查看最新错误日志');
    console.log('─'.repeat(50));
    await runCmd('pm2 logs feedback-new --lines 20 --err', '应用错误日志');
    
    // 2. 查看dashboard控制器
    console.log('\n2️⃣ 检查Dashboard控制器');
    console.log('─'.repeat(50));
    await runCmd('cd feedback_system && head -50 controllers/dashboardController.js', 'Dashboard控制器内容');
    
    // 3. 测试数据库连接和数据
    console.log('\n3️⃣ 测试数据库');
    console.log('─'.repeat(50));
    await runCmd('cd feedback_system && sqlite3 data/fumi_service.db "SELECT name FROM sqlite_master WHERE type=\'table\';"', '数据库表列表');
    
    // 4. 检查关键数据
    console.log('\n4️⃣ 检查关键数据');
    console.log('─'.repeat(50));
    await runCmd('cd feedback_system && sqlite3 data/fumi_service.db "SELECT COUNT(*) as stores FROM stores; SELECT COUNT(*) as rooms FROM rooms; SELECT COUNT(*) as feedback FROM feedback;"', '数据统计');
    
    // 5. 测试模型文件
    console.log('\n5️⃣ 检查模型文件');
    console.log('─'.repeat(50));
    await runCmd('cd feedback_system && ls -la models/', '模型文件列表');
    
    // 6. 手动测试dashboard API
    console.log('\n6️⃣ 测试Dashboard API');
    console.log('─'.repeat(50));
    const testResult = await runCmd('cd feedback_system && curl -c test_session.txt -d "username=admin&password=admin123" -X POST http://localhost:3000/auth/login -L -s && curl -b test_session.txt http://localhost:3000/dashboard/api/stats -s', 'API测试');
    
    // 7. 检查具体错误
    console.log('\n7️⃣ 检查Node进程状态');
    console.log('─'.repeat(50));
    await runCmd('ps aux | grep node', 'Node进程');
    
    console.log('\n📋 调试完成！');
    console.log('请查看上面的输出，特别关注错误日志和API测试结果');
}

debugDashboard().catch(console.error); 