const { exec } = require('child_process');

console.log('⚡ 超级快速修复\n');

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

async function superQuickFix() {
    console.log('🔥 开始修复...\n');
    
    // 1. 停止PM2
    await runCmd('pm2 kill', '1️⃣ 停止PM2');
    
    // 2. 杀死node进程
    await runCmd('pkill -9 -f node || echo "无node进程"', '2️⃣ 清理Node进程');
    
    // 3. 清理3000端口
    await runCmd('fuser -k 3000/tcp || echo "端口已清理"', '3️⃣ 清理3000端口');
    
    // 4. 启动服务
    await runCmd('cd feedback_system && pm2 start app.js --name feedback-new', '4️⃣ 启动新服务');
    
    // 5. 检查状态
    await runCmd('pm2 list', '5️⃣ 检查状态');
    
    // 6. 测试访问
    await runCmd('curl -I http://localhost:3000/', '6️⃣ 测试访问');
    
    console.log('\n🎉 修复完成！请尝试访问:');
    console.log('网址: http://8.138.197.23:3000');
    console.log('用户名: admin');
    console.log('密码: admin123');
}

superQuickFix().catch(console.error); 