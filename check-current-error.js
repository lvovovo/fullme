const { exec } = require('child_process');

console.log('🔍 立即检查当前Dashboard错误\n');

const sshBase = 'ssh -i public/fullme-zhfumi-key.pem root@8.138.197.23';

async function runCmd(cmd, desc) {
    console.log(`${desc}...`);
    return new Promise((resolve) => {
        exec(`${sshBase} "${cmd}"`, { timeout: 10000 }, (error, stdout, stderr) => {
            if (stdout) console.log(stdout.trim());
            if (stderr) console.log('错误:', stderr.trim());
            resolve(stdout);
        });
    });
}

async function checkCurrentError() {
    console.log('🚨 立即调试当前错误...\n');
    
    const cdCmd = 'cd /root/feedback_new_complete && ';

    // 1. 查看最新错误日志
    console.log('1️⃣ 最新错误日志');
    console.log('─'.repeat(50));
    await runCmd('pm2 logs app --lines 30 --err', '查看错误日志');
    
    // 2. 查看应用输出日志
    console.log('\n2️⃣ 应用输出日志');
    console.log('─'.repeat(50));
    await runCmd('pm2 logs app --lines 20 --out', '查看输出日志');
    
    // 3. 检查控制器文件是否已更新
    console.log('\n3️⃣ 检查控制器文件');
    console.log('─'.repeat(50));
    await runCmd(cdCmd + 'head -10 controllers/dashboardController.js', '检查控制器文件');
    
    // 4. 手动触发dashboard访问并查看实时日志
    console.log('\n4️⃣ 手动测试Dashboard');
    console.log('─'.repeat(50));
    
    // 先启动日志监控
    setTimeout(async () => {
        await runCmd(cdCmd + 'curl -c test_session.txt -d \'username=admin&password=admin123\' -X POST http://localhost:3000/auth/login -s -o /dev/null && curl -b test_session.txt http://localhost:3000/dashboard -s | head -20', '测试Dashboard访问');
    }, 2000);
    
    // 实时查看日志
    await runCmd('timeout 10 pm2 logs app --lines 0 --raw || true', '实时日志监控');
    
    console.log('\n5️⃣ 检查数据库文件');
    console.log('─'.repeat(50));
    await runCmd(cdCmd + 'ls -la data/ && echo "\\n数据库表:" && sqlite3 data/fumi.db ".tables"', '检查数据库');
    
    console.log('\n📋 调试完成，请查看上面的错误信息');
}

checkCurrentError().catch(console.error); 