const { exec } = require('child_process');
const fs = require('fs');

console.log('🔍 正在检查阿里云服务器状态...\n');

// SSH命令基础
const sshBase = 'ssh -o StrictHostKeyChecking=no -i public/fullme-zhfumi-key.pem root@8.138.197.23';

// 要执行的检查命令
const checks = [
    {
        name: 'PM2进程状态',
        cmd: 'pm2 list'
    },
    {
        name: 'Node.js版本',
        cmd: 'node --version'
    },
    {
        name: 'NPM版本', 
        cmd: 'npm --version'
    },
    {
        name: '项目目录状态',
        cmd: 'ls -la feedback_system/ | head -20'
    },
    {
        name: '系统资源使用',
        cmd: 'free -h && df -h | head -5'
    },
    {
        name: '网络端口监听',
        cmd: 'netstat -tlnp | grep :3000'
    }
];

async function runCheck(check) {
    return new Promise((resolve) => {
        const fullCmd = `${sshBase} "${check.cmd}"`;
        
        exec(fullCmd, { timeout: 15000 }, (error, stdout, stderr) => {
            console.log(`\n📊 ${check.name}:`);
            console.log('=' + '='.repeat(check.name.length + 2));
            
            if (error) {
                console.log(`❌ 错误: ${error.message}`);
            } else {
                console.log(stdout);
                if (stderr) {
                    console.log(`⚠️  警告: ${stderr}`);
                }
            }
            resolve();
        });
    });
}

async function main() {
    for (const check of checks) {
        await runCheck(check);
        await new Promise(resolve => setTimeout(resolve, 1000)); // 等待1秒
    }
    
    console.log('\n✅ 阿里云服务器状态检查完成!');
    console.log('\n📋 可用连接命令:');
    console.log('1. 直接连接: aliyun-connect.bat');
    console.log('2. SSH命令: ssh -i public/fullme-zhfumi-key.pem root@8.138.197.23');
}

main().catch(console.error); 