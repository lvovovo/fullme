const { exec } = require('child_process');

console.log('🔍 快速状态检查\n');

const sshBase = 'ssh -i public/fullme-zhfumi-key.pem root@8.138.197.23';

async function quickCheck() {
    return new Promise((resolve) => {
        const checkScript = `
        echo "=== PM2 状态 ==="
        pm2 list
        
        echo "\\n=== 端口状态 ==="
        netstat -tulpn | grep :3000
        
        echo "\\n=== 应用日志 ==="
        pm2 logs feedback-clean --lines 10
        
        echo "\\n=== 网站测试 ==="
        curl -I http://localhost:3000 2>/dev/null || echo "连接失败"
        
        echo "\\n=== 进程状态 ==="
        ps aux | grep node | grep -v grep
        `;
        
        exec(`${sshBase} "${checkScript}"`, { timeout: 20000 }, (error, stdout, stderr) => {
            console.log(stdout);
            if (stderr) console.log('错误:', stderr);
            resolve();
        });
    });
}

quickCheck(); 