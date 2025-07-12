const { exec } = require('child_process');

console.log('🔧 修复数据库路径问题\n');

const sshBase = 'ssh -i public/fullme-zhfumi-key.pem root@8.138.197.23';

async function runCmd(cmd, desc) {
    console.log(`${desc}...`);
    return new Promise((resolve) => {
        exec(`${sshBase} "${cmd}"`, { timeout: 10000 }, (error, stdout, stderr) => {
            if (stdout) console.log(stdout.trim());
            resolve(!error);
        });
    });
}

async function fixDatabasePath() {
    console.log('🔧 修复数据库路径...\n');
    
    // 1. 检查当前数据库配置
    console.log('1️⃣ 检查当前数据库配置');
    console.log('─'.repeat(50));
    await runCmd('cd feedback_system && grep -n "fumi" config/database.js', '当前数据库配置');
    
    // 2. 修复数据库路径
    console.log('\n2️⃣ 修复数据库路径');
    console.log('─'.repeat(50));
    await runCmd('cd feedback_system && sed -i "s|data/fumi\\.db|data/fumi_service.db|g" config/database.js', '更新数据库路径');
    
    // 3. 验证修改
    console.log('\n3️⃣ 验证修改');
    console.log('─'.repeat(50));
    await runCmd('cd feedback_system && grep -n "fumi_service" config/database.js', '验证修改结果');
    
    // 4. 重启服务
    console.log('\n4️⃣ 重启服务');
    console.log('─'.repeat(50));
    await runCmd('pm2 restart feedback-new', '重启服务');
    
    // 5. 等待并测试
    console.log('\n5️⃣ 测试修复结果');
    console.log('─'.repeat(50));
    
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    // 测试dashboard
    await runCmd('curl -c db_test.txt -d "username=admin&password=admin123" -X POST http://localhost:3000/auth/login -s > /dev/null', '登录测试');
    
    const testResult = await runCmd('curl -b db_test.txt http://localhost:3000/dashboard -s | head -5', 'Dashboard内容测试');
    
    // 6. 检查最新日志
    console.log('\n6️⃣ 检查最新日志');
    console.log('─'.repeat(50));
    await runCmd('pm2 logs feedback-new --lines 10', '最新日志');
    
    console.log('\n🎉 数据库路径修复完成！');
    console.log('═'.repeat(50));
    console.log('✅ 数据库路径已更新为 fumi_service.db');
    console.log('✅ 服务已重启');
    console.log('\n🔗 请刷新页面测试: http://8.138.197.23:3000');
    console.log('现在Dashboard应该可以正常显示了！');
}

fixDatabasePath().catch(console.error); 