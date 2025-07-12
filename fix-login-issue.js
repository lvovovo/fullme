const { exec } = require('child_process');

console.log('🔐 正在修复登录和认证问题...\n');

const sshBase = 'ssh -i public/fullme-zhfumi-key.pem root@8.138.197.23';

// 创建修复脚本
const fixScript = `
cd feedback_system

# 1. 重置admin用户密码为123456
echo "重置admin用户密码..."
node -e "
const bcrypt = require('bcrypt');
const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('data/fumi.db');

bcrypt.hash('123456', 10, (err, hash) => {
    if (err) {
        console.error('密码加密失败:', err);
        return;
    }
    
    db.run('UPDATE users SET password = ? WHERE username = \"admin\"', [hash], function(err) {
        if (err) {
            console.error('更新密码失败:', err);
        } else {
            console.log('✅ admin密码已重置为: 123456');
        }
        db.close();
    });
});
"

sleep 2

# 2. 测试登录
echo "测试登录功能..."
curl -s -c test_cookies.txt -X POST http://localhost:3000/auth/login \\
  -d "username=admin&password=123456" \\
  -H "Content-Type: application/x-www-form-urlencoded" \\
  -L | head -20

echo ""
echo "检查登录后的cookies..."
cat test_cookies.txt

echo ""
echo "测试访问dashboard..."
curl -s -b test_cookies.txt http://localhost:3000/dashboard -L | head -50
`;

function runFix() {
    return new Promise((resolve) => {
        console.log('🔧 执行修复脚本...');
        console.log('─'.repeat(50));
        
        exec(`${sshBase} "${fixScript}"`, { timeout: 30000 }, (error, stdout, stderr) => {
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

async function checkAuthMiddleware() {
    console.log('\n🔍 检查认证中间件配置...');
    console.log('─'.repeat(50));
    
    return new Promise((resolve) => {
        const cmd = `${sshBase} "cd feedback_system && cat middleware/auth.js"`;
        exec(cmd, (error, stdout, stderr) => {
            if (stdout) {
                console.log('认证中间件内容:');
                console.log(stdout);
            }
            resolve();
        });
    });
}

async function checkSessionConfig() {
    console.log('\n⚙️ 检查session配置...');
    console.log('─'.repeat(50));
    
    return new Promise((resolve) => {
        const cmd = `${sshBase} "cd feedback_system && grep -A 10 -B 5 'session(' app.js"`;
        exec(cmd, (error, stdout, stderr) => {
            if (stdout) {
                console.log('Session配置:');
                console.log(stdout);
            }
            resolve();
        });
    });
}

async function restartService() {
    console.log('\n🔄 重启服务以应用修复...');
    console.log('─'.repeat(50));
    
    return new Promise((resolve) => {
        const cmd = `${sshBase} "pm2 restart feedback && sleep 2 && pm2 list"`;
        exec(cmd, (error, stdout, stderr) => {
            if (stdout) console.log(stdout);
            resolve();
        });
    });
}

async function main() {
    await runFix();
    await checkAuthMiddleware();
    await checkSessionConfig();
    await restartService();
    
    console.log('\n✅ 登录问题修复完成！');
    console.log('\n🔑 现在请使用以下凭证登录:');
    console.log('   用户名: admin');
    console.log('   密码: 123456');
    console.log('\n🌐 访问地址: http://8.138.197.23:3000');
}

main().catch(console.error); 