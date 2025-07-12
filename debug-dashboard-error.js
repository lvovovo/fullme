const { exec } = require('child_process');

console.log('🔍 全面调试Dashboard错误\n');

const sshBase = 'ssh -i public/fullme-zhfumi-key.pem root@8.138.197.23';

// 步骤1: 查看详细日志
async function checkLogs() {
    console.log('1️⃣ 检查应用日志...');
    console.log('─'.repeat(50));
    
    return new Promise((resolve) => {
        const cmd = `${sshBase} "cd feedback_system && pm2 logs feedback-final --lines 20"`;
        
        exec(cmd, { timeout: 15000 }, (error, stdout, stderr) => {
            console.log('🔥 应用日志:');
            console.log(stdout);
            if (stderr) console.log('错误输出:', stderr);
            resolve();
        });
    });
}

// 步骤2: 测试具体的dashboard访问
async function testDashboardAccess() {
    console.log('\n2️⃣ 测试Dashboard访问...');
    console.log('─'.repeat(50));
    
    return new Promise((resolve) => {
        const testScript = `
        echo "=== 测试未登录直接访问dashboard ==="
        curl -v http://localhost:3000/dashboard 2>&1
        
        echo "\\n\\n=== 测试登录流程 ==="
        # 先登录获取session
        curl -c login_cookies.txt -d 'username=admin&password=admin123' -X POST http://localhost:3000/auth/login -L -v 2>&1
        
        echo "\\n\\n=== 使用session访问dashboard ==="
        curl -b login_cookies.txt http://localhost:3000/dashboard -v 2>&1
        `;
        
        exec(`${sshBase} "${testScript}"`, { timeout: 20000 }, (error, stdout, stderr) => {
            console.log(stdout);
            resolve();
        });
    });
}

// 步骤3: 检查数据库状态
async function checkDatabaseStatus() {
    console.log('\n3️⃣ 检查数据库状态...');
    console.log('─'.repeat(50));
    
    return new Promise((resolve) => {
        const dbScript = `
        cd feedback_system
        echo "=== 数据库文件状态 ==="
        ls -la data/
        
        echo "\\n=== 测试数据库连接 ==="
        sqlite3 data/fumi_service.db "SELECT COUNT(*) as user_count FROM users;"
        
        echo "\\n=== 测试关键表 ==="
        sqlite3 data/fumi_service.db "SELECT COUNT(*) as store_count FROM stores;"
        sqlite3 data/fumi_service.db "SELECT COUNT(*) as room_count FROM rooms;"
        sqlite3 data/fumi_service.db "SELECT COUNT(*) as feedback_count FROM feedback;"
        
        echo "\\n=== 检查表结构 ==="
        sqlite3 data/fumi_service.db ".schema users" | head -5
        `;
        
        exec(`${sshBase} "${dbScript}"`, { timeout: 15000 }, (error, stdout, stderr) => {
            console.log(stdout);
            resolve();
        });
    });
}

// 步骤4: 检查控制器文件
async function checkControllerFile() {
    console.log('\n4️⃣ 检查Dashboard控制器...');
    console.log('─'.repeat(50));
    
    return new Promise((resolve) => {
        const cmd = `${sshBase} "cd feedback_system && echo '=== Dashboard控制器文件存在性 ===' && ls -la controllers/dashboardController.js && echo '\\n=== 控制器文件内容预览 ===' && head -30 controllers/dashboardController.js"`;
        
        exec(cmd, { timeout: 10000 }, (error, stdout, stderr) => {
            console.log(stdout);
            resolve();
        });
    });
}

// 步骤5: 检查路由配置
async function checkRoutes() {
    console.log('\n5️⃣ 检查路由配置...');
    console.log('─'.repeat(50));
    
    return new Promise((resolve) => {
        const cmd = `${sshBase} "cd feedback_system && echo '=== Dashboard路由文件 ===' && ls -la routes/dashboard.js && echo '\\n=== 路由内容 ===' && head -20 routes/dashboard.js"`;
        
        exec(cmd, { timeout: 10000 }, (error, stdout, stderr) => {
            console.log(stdout);
            resolve();
        });
    });
}

// 步骤6: 检查app.js配置
async function checkAppConfig() {
    console.log('\n6️⃣ 检查App.js配置...');
    console.log('─'.repeat(50));
    
    return new Promise((resolve) => {
        const cmd = `${sshBase} "cd feedback_system && echo '=== 检查app.js中的路由挂载 ===' && grep -n 'dashboard' app.js"`;
        
        exec(cmd, { timeout: 10000 }, (error, stdout, stderr) => {
            console.log(stdout);
            if (error) console.log('在app.js中未找到dashboard相关配置');
            resolve();
        });
    });
}

// 步骤7: 重新启动并实时查看日志
async function restartAndWatch() {
    console.log('\n7️⃣ 重新启动并观察日志...');
    console.log('─'.repeat(50));
    
    return new Promise((resolve) => {
        const cmd = `${sshBase} "cd feedback_system && pm2 restart feedback-final && sleep 2 && pm2 logs feedback-final --lines 5"`;
        
        exec(cmd, { timeout: 15000 }, (error, stdout, stderr) => {
            console.log(stdout);
            resolve();
        });
    });
}

async function main() {
    console.log('🚨 开始全面调试Dashboard问题...\n');
    
    try {
        await checkLogs();
        await testDashboardAccess();
        await checkDatabaseStatus();
        await checkControllerFile();
        await checkRoutes();
        await checkAppConfig();
        await restartAndWatch();
        
        console.log('\n📋 调试完成');
        console.log('═'.repeat(50));
        console.log('请查看以上输出，特别注意：');
        console.log('1. 应用日志中的错误信息');
        console.log('2. 数据库连接状态');
        console.log('3. 控制器和路由文件是否存在');
        console.log('4. 是否有明显的代码错误');
        
    } catch (error) {
        console.error('❌ 调试过程中发生错误:', error);
    }
}

main().catch(console.error); 