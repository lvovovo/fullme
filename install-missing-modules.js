const { exec } = require('child_process');

console.log('📦 安装缺失的模块\n');

const sshBase = 'ssh -i public/fullme-zhfumi-key.pem root@8.138.197.23';

async function runCmd(cmd, desc) {
    console.log(`${desc}...`);
    return new Promise((resolve) => {
        exec(`${sshBase} "${cmd}"`, { timeout: 60000 }, (error, stdout, stderr) => {
            if (stdout) console.log(stdout.trim());
            if (stderr) console.log('警告:', stderr.trim());
            resolve(!error);
        });
    });
}

async function installMissingModules() {
    console.log('🔧 安装缺失模块...\n');
    
    // 1. 安装 better-sqlite3
    console.log('1️⃣ 安装 better-sqlite3');
    console.log('─'.repeat(50));
    await runCmd('cd feedback_system && npm install better-sqlite3', '安装 better-sqlite3');
    
    // 2. 重启服务
    console.log('\n2️⃣ 重启服务');
    console.log('─'.repeat(50));
    await runCmd('pm2 restart feedback-new', '重启服务');
    
    // 3. 等待并测试
    console.log('\n3️⃣ 测试服务');
    console.log('─'.repeat(50));
    
    await new Promise(resolve => setTimeout(resolve, 5000));
    
    await runCmd('curl -c module_test.txt -d "username=admin&password=admin123" -X POST http://localhost:3000/auth/login -s > /dev/null', '登录测试');
    await runCmd('curl -b module_test.txt -I http://localhost:3000/dashboard', 'Dashboard测试');
    
    // 4. 检查日志
    console.log('\n4️⃣ 检查启动日志');
    console.log('─'.repeat(50));
    await runCmd('pm2 logs feedback-new --lines 10', '检查日志');
    
    console.log('\n🎉 模块安装完成！');
    console.log('如果还有问题，请手动访问: http://8.138.197.23:3000');
}

installMissingModules().catch(console.error); 