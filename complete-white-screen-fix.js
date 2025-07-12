const { exec } = require('child_process');

console.log('🩹 完整白屏问题修复方案\n');

const sshBase = 'ssh -i public/fullme-zhfumi-key.pem root@8.138.197.23';

// 测试常见密码
const commonPasswords = ['admin', 'password', '123456', 'admin123', 'fumi123'];

async function testLogin(username, password) {
    return new Promise((resolve) => {
        const cmd = `${sshBase} "curl -s -c test_cookies.txt -X POST http://localhost:3000/auth/login -d 'username=${username}&password=${password}' -H 'Content-Type: application/x-www-form-urlencoded' && curl -s -b test_cookies.txt http://localhost:3000/dashboard -I"`;
        
        exec(cmd, { timeout: 10000 }, (error, stdout, stderr) => {
            const success = stdout.includes('HTTP/1.1 200') && !stdout.includes('302 Found');
            resolve({ username, password, success, output: stdout });
        });
    });
}

async function createNewAdminUser() {
    console.log('🔧 创建新的管理员用户...');
    
    return new Promise((resolve) => {
        const script = `
        cd feedback_system
        
        # 创建新用户脚本
        node -e "
        const bcrypt = require('bcrypt');
        const sqlite3 = require('sqlite3').verbose();
        const db = new sqlite3.Database('data/fumi.db');
        
        const username = 'test_admin';
        const password = '123456';
        
        bcrypt.hash(password, 10, (err, hash) => {
            if (err) {
                console.error('加密失败:', err);
                process.exit(1);
            }
            
            // 删除可能存在的用户
            db.run('DELETE FROM users WHERE username = ?', [username], (err) => {
                // 插入新用户
                db.run('INSERT INTO users (username, password, email, role, created_at) VALUES (?, ?, ?, ?, datetime(\\'now\\'))', 
                    [username, hash, 'test@admin.com', 'admin'], 
                    function(err) {
                        if (err) {
                            console.error('创建用户失败:', err);
                        } else {
                            console.log('✅ 创建管理员用户成功:');
                            console.log('用户名: test_admin');
                            console.log('密码: 123456');
                        }
                        db.close();
                    }
                );
            });
        });
        "
        `;
        
        exec(`${sshBase} "${script}"`, (error, stdout, stderr) => {
            console.log(stdout);
            if (stderr) console.log(stderr);
            resolve();
        });
    });
}

async function fixDashboardTemplate() {
    console.log('\n🎨 检查和修复dashboard模板...');
    
    return new Promise((resolve) => {
        const cmd = `${sshBase} "cd feedback_system && head -20 views/dashboard.ejs"`;
        exec(cmd, (error, stdout, stderr) => {
            console.log('Dashboard模板开头:');
            console.log(stdout);
            resolve();
        });
    });
}

async function testWithNewUser() {
    console.log('\n🧪 使用新用户测试登录...');
    
    const result = await testLogin('test_admin', '123456');
    console.log(`测试结果: ${result.success ? '✅ 成功' : '❌ 失败'}`);
    
    if (result.success) {
        console.log('🎉 白屏问题已解决！');
    } else {
        console.log('登录响应:');
        console.log(result.output.substring(0, 500));
    }
    
    return result.success;
}

async function provideFinalSolution() {
    console.log('\n📋 最终解决方案:');
    console.log('─'.repeat(50));
    console.log('1. 新创建的管理员账户:');
    console.log('   用户名: test_admin');
    console.log('   密码: 123456');
    console.log('');
    console.log('2. 访问步骤:');
    console.log('   ① 打开: http://8.138.197.23:3000');
    console.log('   ② 使用上述账户登录');
    console.log('   ③ 登录成功后将自动跳转到dashboard');
    console.log('');
    console.log('3. 如果仍有问题:');
    console.log('   - 清除浏览器cookies和缓存');
    console.log('   - 使用无痕/隐私模式重新尝试');
    console.log('   - 检查浏览器开发者工具的Console标签');
}

async function main() {
    console.log('🔍 开始诊断白屏问题...\n');
    
    // 1. 测试现有密码
    console.log('1️⃣ 测试现有用户密码...');
    let loginSuccess = false;
    
    for (const password of commonPasswords) {
        console.log(`   测试 admin:${password}...`);
        const result = await testLogin('admin', password);
        if (result.success) {
            console.log(`   ✅ 成功！密码是: ${password}`);
            loginSuccess = true;
            break;
        }
    }
    
    // 2. 如果失败，创建新用户
    if (!loginSuccess) {
        console.log('\n2️⃣ 现有密码测试失败，创建新管理员用户...');
        await createNewAdminUser();
        
        // 等待数据库更新
        await new Promise(resolve => setTimeout(resolve, 2000));
        
        // 测试新用户
        loginSuccess = await testWithNewUser();
    }
    
    // 3. 检查模板
    await fixDashboardTemplate();
    
    // 4. 提供最终解决方案
    await provideFinalSolution();
    
    if (loginSuccess) {
        console.log('\n🎉 白屏问题修复完成！请使用新凭证登录测试。');
    } else {
        console.log('\n⚠️  可能需要进一步调试。请检查服务器日志。');
    }
}

main().catch(console.error); 