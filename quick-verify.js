const { exec } = require('child_process');

console.log('⚡ 快速验证修复结果\n');

const sshBase = 'ssh -i public/fullme-zhfumi-key.pem root@8.138.197.23';

async function runCmd(cmd, desc) {
    console.log(`${desc}...`);
    return new Promise((resolve) => {
        exec(`${sshBase} "${cmd}"`, { timeout: 10000 }, (error, stdout, stderr) => {
            if (stdout) console.log(stdout.trim());
            resolve();
        });
    });
}

async function quickVerify() {
    console.log('🔍 快速验证...\n');
    
    // 1. 检查控制器文件是否更新
    console.log('1️⃣ 检查控制器文件');
    console.log('─'.repeat(50));
    await runCmd('cd feedback_system && grep -n "确保用户对象存在" controllers/dashboardController.js || echo "控制器未更新"', '检查控制器更新');
    
    // 2. 检查数据库配置
    console.log('\n2️⃣ 检查数据库配置');
    console.log('─'.repeat(50));
    await runCmd('cd feedback_system && grep -n "fumi_service.db" config/database.js || echo "数据库配置未更新"', '检查数据库配置');
    
    // 3. 立即测试dashboard访问
    console.log('\n3️⃣ 测试Dashboard访问');
    console.log('─'.repeat(50));
    
    const testScript = `
    cd feedback_system
    
    # 登录并测试dashboard
    curl -c verify_cookies.txt -d "username=admin&password=admin123" -X POST http://localhost:3000/auth/login -s > /dev/null
    
    echo "=== Dashboard响应测试 ==="
    curl -b verify_cookies.txt -I http://localhost:3000/dashboard
    
    echo "\\n=== Dashboard内容测试 (前100字符) ==="
    curl -b verify_cookies.txt http://localhost:3000/dashboard -s | head -c 100
    `;
    
    await runCmd(testScript, '测试Dashboard');
    
    // 4. 查看实时错误
    console.log('\n4️⃣ 最新错误日志');
    console.log('─'.repeat(50));
    await runCmd('pm2 logs feedback-new --lines 5 --err', '最新错误');
    
    console.log('\n📋 验证完成！');
}

quickVerify().catch(console.error); 