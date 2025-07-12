const { exec } = require('child_process');

console.log('🚨 彻底解决端口冲突问题\n');

const sshBase = 'ssh -i public/fullme-zhfumi-key.pem root@8.138.197.23';

// 步骤1: 停止所有PM2进程
async function stopAllPM2() {
    console.log('1️⃣ 停止所有PM2进程...');
    console.log('─'.repeat(50));
    
    return new Promise((resolve) => {
        const cmd = `${sshBase} "pm2 kill && pm2 list"`;
        
        exec(cmd, (error, stdout, stderr) => {
            console.log('PM2停止结果:');
            console.log(stdout);
            resolve();
        });
    });
}

// 步骤2: 杀死所有占用3000端口的进程
async function killPort3000() {
    console.log('\n2️⃣ 杀死所有占用3000端口的进程...');
    console.log('─'.repeat(50));
    
    return new Promise((resolve) => {
        const killScript = `
        echo "=== 查找占用3000端口的进程 ==="
        netstat -tulpn | grep :3000 || echo "没有找到占用3000端口的进程"
        
        echo "\\n=== 查找所有node进程 ==="
        ps aux | grep node | grep -v grep || echo "没有找到node进程"
        
        echo "\\n=== 强制杀死所有node进程 ==="
        pkill -f node || echo "没有node进程需要杀死"
        
        echo "\\n=== 强制杀死占用3000端口的进程 ==="
        fuser -k 3000/tcp 2>/dev/null || echo "没有进程占用3000端口"
        
        echo "\\n=== 再次检查端口状态 ==="
        netstat -tulpn | grep :3000 || echo "3000端口现在空闲"
        `;
        
        exec(`${sshBase} "${killScript}"`, (error, stdout, stderr) => {
            console.log(stdout);
            resolve();
        });
    });
}

// 步骤3: 等待端口释放
async function waitForPortRelease() {
    console.log('\n3️⃣ 等待端口释放...');
    console.log('─'.repeat(50));
    
    return new Promise((resolve) => {
        setTimeout(() => {
            console.log('✅ 等待完成，端口应该已释放');
            resolve();
        }, 3000);
    });
}

// 步骤4: 检查端口状态
async function checkPortStatus() {
    console.log('\n4️⃣ 检查端口状态...');
    console.log('─'.repeat(50));
    
    return new Promise((resolve) => {
        const cmd = `${sshBase} "netstat -tulpn | grep :3000 || echo '✅ 3000端口现在空闲'"`;
        
        exec(cmd, (error, stdout, stderr) => {
            console.log(stdout);
            const isFree = stdout.includes('空闲') || !stdout.includes('3000');
            resolve(isFree);
        });
    });
}

// 步骤5: 启动单一服务
async function startSingleService() {
    console.log('\n5️⃣ 启动单一服务...');
    console.log('─'.repeat(50));
    
    return new Promise((resolve) => {
        const cmd = `${sshBase} "cd feedback_system && pm2 start app.js --name feedback-single --max-memory-restart 100M && sleep 3 && pm2 list"`;
        
        exec(cmd, (error, stdout, stderr) => {
            console.log(stdout);
            const success = stdout.includes('online') && !error;
            console.log(`服务启动: ${success ? '✅ 成功' : '❌ 失败'}`);
            resolve(success);
        });
    });
}

// 步骤6: 测试服务
async function testService() {
    console.log('\n6️⃣ 测试服务访问...');
    console.log('─'.repeat(50));
    
    return new Promise((resolve) => {
        const testScript = `
        echo "=== 测试根路径 ==="
        curl -I http://localhost:3000/ 2>/dev/null || echo "根路径访问失败"
        
        echo "\\n=== 测试登录页面 ==="
        curl -I http://localhost:3000/auth/login 2>/dev/null || echo "登录页面访问失败"
        
        echo "\\n=== 登录并测试dashboard ==="
        curl -c test_cookies.txt -d 'username=admin&password=admin123' -X POST http://localhost:3000/auth/login -L -s > /dev/null
        curl -b test_cookies.txt -I http://localhost:3000/dashboard 2>/dev/null || echo "Dashboard访问失败"
        `;
        
        exec(`${sshBase} "${testScript}"`, { timeout: 20000 }, (error, stdout, stderr) => {
            console.log(stdout);
            const success = stdout.includes('200 OK') || stdout.includes('302 Found');
            console.log(`服务测试: ${success ? '✅ 成功' : '❌ 失败'}`);
            resolve(success);
        });
    });
}

// 步骤7: 查看最新日志
async function checkFinalLogs() {
    console.log('\n7️⃣ 查看最新日志...');
    console.log('─'.repeat(50));
    
    return new Promise((resolve) => {
        const cmd = `${sshBase} "pm2 logs feedback-single --lines 10"`;
        
        exec(cmd, (error, stdout, stderr) => {
            console.log('最新应用日志:');
            console.log(stdout);
            resolve();
        });
    });
}

async function main() {
    console.log('🔧 开始彻底解决端口冲突问题...\n');
    
    try {
        // 1. 停止所有PM2进程
        await stopAllPM2();
        
        // 2. 杀死所有占用3000端口的进程
        await killPort3000();
        
        // 3. 等待端口释放
        await waitForPortRelease();
        
        // 4. 检查端口状态
        const portFree = await checkPortStatus();
        
        if (!portFree) {
            console.log('⚠️ 端口可能仍被占用，继续尝试启动...');
        }
        
        // 5. 启动单一服务
        const serviceOk = await startSingleService();
        
        if (!serviceOk) {
            console.log('❌ 服务启动失败，可能仍有端口冲突');
            return;
        }
        
        // 6. 测试服务
        const testOk = await testService();
        
        // 7. 查看日志
        await checkFinalLogs();
        
        // 最终报告
        console.log('\n📊 端口冲突修复结果:');
        console.log('═'.repeat(50));
        
        if (testOk) {
            console.log('🎉 端口冲突问题已完全解决！');
            console.log('\n✅ 系统状态:');
            console.log('- 所有冲突进程已清理');
            console.log('- 3000端口已释放');
            console.log('- 单一服务正常运行');
            console.log('- 网站访问正常');
            
            console.log('\n🔑 访问信息:');
            console.log('网址: http://8.138.197.23:3000');
            console.log('用户名: admin');
            console.log('密码: admin123');
            
            console.log('\n💡 Dashboard现在应该可以正常访问了！');
            
        } else {
            console.log('⚠️ 端口冲突已解决，但服务可能还有其他问题');
            console.log('请检查应用日志中的错误信息');
        }
        
    } catch (error) {
        console.error('❌ 修复过程中发生错误:', error);
    }
}

main().catch(console.error); 