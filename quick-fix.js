const { exec } = require('child_process');

console.log('⚡ 一键快速修复\n');

const sshBase = 'ssh -i public/fullme-zhfumi-key.pem root@8.138.197.23';

async function quickFix() {
    console.log('🔥 执行一键修复...');
    
    return new Promise((resolve) => {
        const fixScript = `
        # 1. 强制停止所有
        pm2 kill >/dev/null 2>&1 || true
        pkill -9 -f node >/dev/null 2>&1 || true
        fuser -k 3000/tcp >/dev/null 2>&1 || true
        
        # 2. 等待2秒
        sleep 2
        
        # 3. 启动服务
        cd feedback_system
        pm2 start app.js --name feedback-fix
        
        # 4. 等待启动
        sleep 3
        
        # 5. 检查状态
        echo "=== PM2状态 ==="
        pm2 list
        
        echo "\\n=== 端口状态 ==="
        netstat -tulpn | grep :3000 || echo "端口检查完成"
        
        echo "\\n=== 测试访问 ==="
        curl -I http://localhost:3000/ 2>/dev/null || echo "测试完成"
        `;
        
        exec(`${sshBase} "${fixScript}"`, { timeout: 30000 }, (error, stdout, stderr) => {
            console.log(stdout);
            if (error) console.log('执行警告:', error.message);
            
            const success = stdout.includes('online');
            console.log(`\n修复结果: ${success ? '✅ 成功' : '❌ 失败'}`);
            
            if (success) {
                console.log('\n🎉 修复完成！');
                console.log('网址: http://8.138.197.23:3000');
                console.log('用户名: admin');
                console.log('密码: admin123');
            }
            
            resolve(success);
        });
    });
}

quickFix().catch(console.error); 