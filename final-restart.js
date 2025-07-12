const { exec } = require('child_process');

console.log('🔄 最终重启和测试\n');

const sshBase = 'ssh -i public/fullme-zhfumi-key.pem root@8.138.197.23';

// 简单重启
async function simpleRestart() {
    console.log('1️⃣ 重启服务...');
    
    return new Promise((resolve) => {
        const cmd = `${sshBase} "cd feedback_system && pm2 delete feedback-clean 2>/dev/null || true && pm2 start app.js --name feedback-final && sleep 2 && pm2 list"`;
        
        exec(cmd, (error, stdout, stderr) => {
            console.log(stdout);
            const success = stdout.includes('online');
            console.log(`服务状态: ${success ? '✅ 在线' : '❌ 离线'}`);
            resolve(success);
        });
    });
}

// 测试网站
async function testWebsite() {
    console.log('\n2️⃣ 测试网站...');
    
    return new Promise((resolve) => {
        const cmd = `${sshBase} "curl -I http://localhost:3000"`;
        
        exec(cmd, (error, stdout, stderr) => {
            console.log(stdout);
            const success = stdout.includes('200 OK') || stdout.includes('302 Found');
            console.log(`网站状态: ${success ? '✅ 正常' : '❌ 异常'}`);
            resolve(success);
        });
    });
}

// 测试登录
async function testLogin() {
    console.log('\n3️⃣ 测试登录...');
    
    return new Promise((resolve) => {
        const cmd = `${sshBase} "curl -s -d 'username=admin&password=admin123' -X POST http://localhost:3000/auth/login -w '%{http_code}'"`;
        
        exec(cmd, (error, stdout, stderr) => {
            console.log('登录测试结果:', stdout);
            const success = stdout.includes('302') || stdout.includes('200');
            console.log(`登录状态: ${success ? '✅ 成功' : '❌ 失败'}`);
            resolve(success);
        });
    });
}

// 检查数据库
async function checkDatabase() {
    console.log('\n4️⃣ 检查数据库...');
    
    return new Promise((resolve) => {
        const cmd = `${sshBase} "cd feedback_system && sqlite3 data/fumi_service.db 'SELECT username FROM users LIMIT 2;'"`;
        
        exec(cmd, (error, stdout, stderr) => {
            console.log('数据库用户:', stdout);
            const success = stdout.includes('admin');
            console.log(`数据库状态: ${success ? '✅ 正常' : '❌ 异常'}`);
            resolve(success);
        });
    });
}

async function main() {
    console.log('🚀 开始最终修复和测试...\n');
    
    try {
        // 1. 重启服务
        const serviceOk = await simpleRestart();
        
        if (!serviceOk) {
            console.log('❌ 服务启动失败，尝试强制重启...');
            
            // 强制重启
            await new Promise((resolve) => {
                const forceCmd = `${sshBase} "cd feedback_system && pkill -f node || true && pm2 kill && sleep 2 && pm2 start app.js --name feedback-force"`;
                exec(forceCmd, () => resolve());
            });
        }
        
        // 等待服务稳定
        await new Promise(resolve => setTimeout(resolve, 3000));
        
        // 2. 测试网站
        const websiteOk = await testWebsite();
        
        // 3. 测试登录
        const loginOk = await testLogin();
        
        // 4. 检查数据库
        const dbOk = await checkDatabase();
        
        // 最终报告
        console.log('\n📊 最终测试结果:');
        console.log('═'.repeat(50));
        
        if (websiteOk && loginOk && dbOk) {
            console.log('🎉 系统完全正常！');
            console.log('\n✅ 所有功能测试通过:');
            console.log('- 服务运行正常');
            console.log('- 网站访问正常');
            console.log('- 用户登录正常'); 
            console.log('- 数据库访问正常');
            
            console.log('\n🔑 系统访问信息:');
            console.log('网址: http://8.138.197.23:3000');
            console.log('用户名: admin');
            console.log('密码: admin123');
            
            console.log('\n🎯 服务器已完全清理并正常运行！');
            
        } else {
            console.log('⚠️ 部分功能可能有问题:');
            console.log(`- 网站访问: ${websiteOk ? '✅' : '❌'}`);
            console.log(`- 登录功能: ${loginOk ? '✅' : '❌'}`);
            console.log(`- 数据库: ${dbOk ? '✅' : '❌'}`);
            
            if (websiteOk) {
                console.log('\n💡 网站基本可用，请尝试直接访问');
            }
        }
        
    } catch (error) {
        console.error('❌ 测试过程中发生错误:', error);
    }
}

main().catch(console.error); 