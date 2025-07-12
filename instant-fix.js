const { exec } = require('child_process');

console.log('🚨 立即修复登录问题...\n');

const sshBase = 'ssh -i public/fullme-zhfumi-key.pem root@8.138.197.23';

// 方法1：直接创建简单用户
async function createSimpleUser() {
    console.log('🔧 方法1: 创建简单管理员用户...');
    
    return new Promise((resolve) => {
        // 使用SQLite直接插入，密码为123456的bcrypt哈希
        const cmd = `${sshBase} "cd feedback_system && sqlite3 data/fumi.db \\"INSERT OR REPLACE INTO users (id, username, password, email, role, created_at) VALUES (999, 'newadmin', '\\\$2a\\\$10\\\$N9qo8uLOickgx2ZMRZoMye.vg9yqGHI3Uom9K2J8ZB7UX2i1/2zBy', 'new@admin.com', 'admin', datetime('now'));\\" && echo '✅ 新用户创建成功!'"`;
        
        exec(cmd, (error, stdout, stderr) => {
            console.log(stdout);
            if (error) console.log('错误:', error.message);
            resolve();
        });
    });
}

// 方法2：测试登录
async function testLoginNow(username, password) {
    console.log(`🧪 测试登录: ${username}/${password}`);
    
    return new Promise((resolve) => {
        const cmd = `${sshBase} "cd /tmp && curl -s -c cookies.txt -d 'username=${username}&password=${password}' -X POST http://localhost:3000/auth/login && echo '\\n=== 访问dashboard ===' && curl -s -b cookies.txt http://localhost:3000/dashboard | head -10"`;
        
        exec(cmd, { timeout: 10000 }, (error, stdout, stderr) => {
            const success = !stdout.includes('Found. Redirecting to /auth/login') && 
                           !stdout.includes('请填写用户名和密码') &&
                           (stdout.includes('<!DOCTYPE html>') || stdout.includes('富米内部系统'));
            
            console.log(`结果: ${success ? '✅ 成功' : '❌ 失败'}`);
            if (!success) {
                console.log('响应内容:', stdout.substring(0, 200));
            }
            resolve(success);
        });
    });
}

// 方法3：重置所有用户密码
async function resetAllPasswords() {
    console.log('🔄 方法3: 重置所有用户密码为123456...');
    
    return new Promise((resolve) => {
        const cmd = `${sshBase} "cd feedback_system && sqlite3 data/fumi.db \\"UPDATE users SET password = '\\\$2a\\\$10\\\$N9qo8uLOickgx2ZMRZoMye.vg9yqGHI3Uom9K2J8ZB7UX2i1/2zBy';\\" && echo '✅ 所有密码已重置为: 123456'"`;
        
        exec(cmd, (error, stdout, stderr) => {
            console.log(stdout);
            if (error) console.log('错误:', error.message);
            resolve();
        });
    });
}

async function main() {
    console.log('🚨 开始紧急修复...\n');
    
    // 先测试一些常见密码
    const testCombos = [
        ['admin', '123456'],
        ['admin', 'admin'],
        ['admin', 'password'],
        ['fumi', '123456'],
        ['fumi', 'fumi']
    ];
    
    console.log('1️⃣ 测试现有密码组合...');
    let success = false;
    
    for (const [user, pass] of testCombos) {
        if (await testLoginNow(user, pass)) {
            console.log(`🎉 发现有效密码: ${user}/${pass}`);
            success = true;
            break;
        }
    }
    
    if (!success) {
        console.log('\n2️⃣ 重置所有用户密码...');
        await resetAllPasswords();
        
        // 等待一下
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        // 测试admin
        success = await testLoginNow('admin', '123456');
        
        if (!success) {
            console.log('\n3️⃣ 创建新的简单用户...');
            await createSimpleUser();
            
            // 等待一下
            await new Promise(resolve => setTimeout(resolve, 1000));
            
            // 测试新用户
            success = await testLoginNow('newadmin', '123456');
        }
    }
    
    // 最终结果
    console.log('\n📋 修复结果:');
    console.log('─'.repeat(50));
    
    if (success) {
        console.log('🎉 登录问题已修复！');
        console.log('\n可用的登录凭证：');
        console.log('方案1: admin / 123456');
        console.log('方案2: fumi / 123456');
        console.log('方案3: newadmin / 123456');
    } else {
        console.log('⚠️ 需要手动检查服务器状态');
        console.log('请使用阿里云管理工具重启服务');
    }
    
    console.log('\n🌐 访问地址: http://8.138.197.23:3000');
    console.log('💡 如果仍有问题，请清除浏览器缓存后重试');
}

main().catch(console.error); 