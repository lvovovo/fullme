const { exec } = require('child_process');

console.log('🔍 最终验证Dashboard修复\n');

const sshBase = 'ssh -i public/fullme-zhfumi-key.pem root@8.138.197.23';

async function runCmd(cmd, desc) {
    console.log(`${desc}...`);
    return new Promise((resolve) => {
        exec(`${sshBase} "${cmd}"`, { timeout: 10000 }, (error, stdout, stderr) => {
            if (stdout) console.log(stdout.trim());
            resolve(stdout);
        });
    });
}

async function finalVerify() {
    console.log('🔎 最终验证...\n');
    
    // 1. 检查控制器文件是否已更新
    console.log('1️⃣ 检查控制器文件');
    console.log('─'.repeat(50));
    await runCmd('cd feedback_system && head -3 controllers/dashboardController.js', '控制器文件内容');
    
    // 2. 实际测试dashboard页面内容
    console.log('\n2️⃣ 测试Dashboard内容');
    console.log('─'.repeat(50));
    const testResult = await runCmd('cd feedback_system && curl -c verify_login.txt -d "username=admin&password=admin123" -X POST http://localhost:3000/auth/login -s > /dev/null && curl -b verify_login.txt http://localhost:3000/dashboard -s | head -10', '获取Dashboard内容');
    
    // 3. 检查是否还有EJS错误
    console.log('\n3️⃣ 检查最新错误');
    console.log('─'.repeat(50));
    await runCmd('timeout 2 pm2 logs feedback-new --lines 0 --err || tail -n 3 /root/.pm2/logs/feedback-new-error.log', '最新错误日志');
    
    // 4. 触发一次dashboard访问并检查实时日志
    console.log('\n4️⃣ 实时测试Dashboard');
    console.log('─'.repeat(50));
    
    // 先清空日志缓冲区，然后访问dashboard
    setTimeout(async () => {
        await runCmd('curl -b verify_login.txt http://localhost:3000/dashboard -s > /dev/null', '触发Dashboard访问');
    }, 1000);
    
    await runCmd('timeout 3 pm2 logs feedback-new --lines 0 || echo "实时测试完成"', '实时日志监控');
    
    console.log('\n📊 最终验证结果:');
    console.log('─'.repeat(50));
    
    // 分析结果
    if (testResult && testResult.includes('<!DOCTYPE html')) {
        console.log('✅ Dashboard成功返回HTML内容');
        console.log('✅ 修复成功！现在可以正常访问Dashboard');
    } else if (testResult && testResult.includes('系统错误')) {
        console.log('❌ 仍然显示系统错误，需要进一步修复');
    } else {
        console.log('⚠️ Dashboard响应异常，请检查');
        console.log('响应内容:', testResult?.substring(0, 200) || 'No content');
    }
    
    console.log('\n🔗 测试地址: http://8.138.197.23:3000');
    console.log('请刷新页面并检查Dashboard是否正常显示');
}

finalVerify().catch(console.error); 