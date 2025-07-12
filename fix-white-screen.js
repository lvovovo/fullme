const { exec } = require('child_process');

console.log('🔍 正在诊断白屏问题...\n');

const sshBase = 'ssh -i public/fullme-zhfumi-key.pem root@8.138.197.23';

const diagnostics = [
    {
        name: '1. 检查服务状态',
        cmd: 'pm2 list && netstat -tlnp | grep :3000'
    },
    {
        name: '2. 测试网站访问',
        cmd: 'curl -s http://localhost:3000 | head -20'
    },
    {
        name: '3. 检查登录页面',
        cmd: 'curl -s http://localhost:3000/login || curl -s http://localhost:3000/auth/login'
    },
    {
        name: '4. 查看应用错误日志',
        cmd: 'pm2 logs feedback --lines 10 --nostream'
    },
    {
        name: '5. 检查静态文件',
        cmd: 'ls -la feedback_system/public/ && ls -la feedback_system/views/'
    }
];

async function runDiagnostic(diag) {
    return new Promise((resolve) => {
        console.log(`\n📊 ${diag.name}:`);
        console.log('─'.repeat(50));
        
        const fullCmd = `${sshBase} "${diag.cmd}"`;
        exec(fullCmd, { timeout: 15000 }, (error, stdout, stderr) => {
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

async function fixWhiteScreen() {
    console.log('\n🔧 开始修复白屏问题...\n');
    
    const fixes = [
        'pm2 stop feedback',
        'cd feedback_system && npm install',
        'cd feedback_system && pm2 start app.js --name feedback',
        'sleep 3',
        'curl -I http://localhost:3000/dashboard || curl -I http://localhost:3000'
    ];
    
    for (const fix of fixes) {
        console.log(`执行: ${fix}`);
        await new Promise((resolve) => {
            exec(`${sshBase} "${fix}"`, (error, stdout, stderr) => {
                if (stdout) console.log(stdout);
                if (stderr) console.log(stderr);
                resolve();
            });
        });
    }
}

async function checkDashboardRoute() {
    console.log('\n🔍 检查dashboard路由配置...');
    
    return new Promise((resolve) => {
        const cmd = `${sshBase} "cd feedback_system && find . -name '*.js' -exec grep -l 'dashboard\\|/dashboard' {} \\;"`;
        exec(cmd, (error, stdout, stderr) => {
            console.log('包含dashboard路由的文件:');
            console.log(stdout);
            resolve();
        });
    });
}

async function main() {
    // 运行诊断
    for (const diag of diagnostics) {
        await runDiagnostic(diag);
        await new Promise(resolve => setTimeout(resolve, 1000));
    }
    
    // 检查路由配置
    await checkDashboardRoute();
    
    // 尝试修复
    await fixWhiteScreen();
    
    console.log('\n✅ 白屏问题诊断完成！');
    console.log('\n🌐 请重新访问: http://8.138.197.23:3000');
    console.log('💡 如果仍有问题，请检查浏览器开发者工具的Console和Network标签');
}

main().catch(console.error); 