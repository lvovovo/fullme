const { exec } = require('child_process');

console.log('🧹 完全清理阿里云服务器并重启项目\n');

const sshBase = 'ssh -i public/fullme-zhfumi-key.pem root@8.138.197.23';

// 步骤1: 停止所有服务
async function stopAllServices() {
    console.log('1️⃣ 停止所有服务...');
    console.log('─'.repeat(50));
    
    return new Promise((resolve) => {
        const cmd = `${sshBase} "pm2 delete all 2>/dev/null || true && pkill -f node 2>/dev/null || true && ps aux | grep node | grep -v grep"`;
        
        exec(cmd, (error, stdout, stderr) => {
            console.log('停止服务结果:');
            console.log(stdout || '所有Node.js进程已停止');
            resolve();
        });
    });
}

// 步骤2: 彻底清理
async function thoroughCleanup() {
    console.log('\n2️⃣ 彻底清理服务器...');
    console.log('─'.repeat(50));
    
    return new Promise((resolve) => {
        const cleanupScript = `
        cd /root
        
        # 停止所有可能的服务
        pm2 kill 2>/dev/null || true
        pkill -f node 2>/dev/null || true
        pkill -f npm 2>/dev/null || true
        
        # 删除所有旧项目和文件
        rm -rf fumi-complete-system
        rm -rf fumi-system  
        rm -rf fumi
        
        # 删除散落的文件
        rm -f *.js *.sql *.log *.txt *.json *.tar.gz *.zip
        rm -f add-dashboard-api.js admin-api.js app-*.js
        rm -f complete*.js database*.js fix*.js
        rm -f install_panel.sh keep-fumi-stable.sh*
        rm -f package*.json cookies.txt
        
        # 清理缓存和临时文件
        rm -rf .pm2/logs/*
        rm -rf .cache/*
        
        # 保留feedback_system，但清理其临时文件
        if [ -d "feedback_system" ]; then
            cd feedback_system
            rm -f *.log *.txt cookies.txt test*.txt final_test.txt
            rm -rf node_modules/.cache
            cd /root
        fi
        
        echo "✅ 服务器清理完成"
        echo "当前目录内容:"
        ls -la
        `;
        
        exec(`${sshBase} "${cleanupScript}"`, { timeout: 30000 }, (error, stdout, stderr) => {
            console.log(stdout);
            if (error) console.log('清理警告:', error.message);
            resolve();
        });
    });
}

// 步骤3: 验证项目完整性
async function verifyProject() {
    console.log('\n3️⃣ 验证项目完整性...');
    console.log('─'.repeat(50));
    
    return new Promise((resolve) => {
        const cmd = `${sshBase} "cd feedback_system && echo '检查项目文件:' && ls -la && echo '\\n检查package.json:' && head -5 package.json && echo '\\n检查数据库:' && ls -la data/"`;
        
        exec(cmd, (error, stdout, stderr) => {
            console.log(stdout);
            resolve(!error);
        });
    });
}

// 步骤4: 重新安装依赖
async function reinstallDependencies() {
    console.log('\n4️⃣ 重新安装依赖...');
    console.log('─'.repeat(50));
    
    return new Promise((resolve) => {
        const cmd = `${sshBase} "cd feedback_system && rm -rf node_modules package-lock.json && npm install"`;
        
        exec(cmd, { timeout: 60000 }, (error, stdout, stderr) => {
            console.log(stdout);
            if (error) {
                console.log('安装错误:', error.message);
                resolve(false);
            } else {
                console.log('✅ 依赖安装完成');
                resolve(true);
            }
        });
    });
}

// 步骤5: 验证数据库
async function verifyDatabase() {
    console.log('\n5️⃣ 验证数据库状态...');
    console.log('─'.repeat(50));
    
    return new Promise((resolve) => {
        const cmd = `${sshBase} "cd feedback_system && sqlite3 data/fumi_service.db '.tables' && echo '\\n用户数量:' && sqlite3 data/fumi_service.db 'SELECT COUNT(*) FROM users;'"`;
        
        exec(cmd, (error, stdout, stderr) => {
            console.log(stdout);
            if (stdout.includes('users') && !error) {
                console.log('✅ 数据库状态正常');
                resolve(true);
            } else {
                console.log('⚠️ 需要重新初始化数据库');
                resolve(false);
            }
        });
    });
}

// 步骤6: 重新初始化数据库（如果需要）
async function reinitializeDatabase() {
    console.log('\n6️⃣ 重新初始化数据库...');
    console.log('─'.repeat(50));
    
    return new Promise((resolve) => {
        const cmd = `${sshBase} "cd feedback_system && node database/init.js"`;
        
        exec(cmd, { timeout: 30000 }, (error, stdout, stderr) => {
            console.log(stdout);
            resolve(!error);
        });
    });
}

// 步骤7: 启动服务
async function startService() {
    console.log('\n7️⃣ 启动服务...');
    console.log('─'.repeat(50));
    
    return new Promise((resolve) => {
        const cmd = `${sshBase} "cd feedback_system && pm2 start app.js --name feedback-clean && sleep 3 && pm2 list"`;
        
        exec(cmd, { timeout: 20000 }, (error, stdout, stderr) => {
            console.log(stdout);
            const success = stdout.includes('online') && !error;
            console.log(`服务启动: ${success ? '✅ 成功' : '❌ 失败'}`);
            resolve(success);
        });
    });
}

// 步骤8: 最终测试
async function finalTest() {
    console.log('\n8️⃣ 最终测试...');
    console.log('─'.repeat(50));
    
    return new Promise((resolve) => {
        const testScript = `
        echo "测试网站访问..."
        curl -I http://localhost:3000
        
        echo "\\n测试登录功能..."
        curl -s -c test_clean.txt -d 'username=admin&password=admin123' -X POST http://localhost:3000/auth/login > /dev/null
        
        echo "测试dashboard访问..."
        curl -s -b test_clean.txt http://localhost:3000/dashboard | head -20
        `;
        
        exec(`${sshBase} "${testScript}"`, { timeout: 15000 }, (error, stdout, stderr) => {
            console.log(stdout);
            
            const success = stdout.includes('200 OK') || stdout.includes('302 Found');
            console.log(`网站测试: ${success ? '✅ 成功' : '❌ 失败'}`);
            
            resolve(success);
        });
    });
}

// 主函数
async function main() {
    console.log('🚨 开始完全清理和重启...\n');
    
    try {
        // 步骤1: 停止服务
        await stopAllServices();
        
        // 步骤2: 彻底清理
        await thoroughCleanup();
        
        // 步骤3: 验证项目
        const projectOk = await verifyProject();
        if (!projectOk) {
            console.log('❌ 项目验证失败');
            return;
        }
        
        // 步骤4: 重新安装依赖
        const depsOk = await reinstallDependencies();
        if (!depsOk) {
            console.log('❌ 依赖安装失败');
            return;
        }
        
        // 步骤5: 验证数据库
        const dbOk = await verifyDatabase();
        
        // 步骤6: 如果需要，重新初始化数据库
        if (!dbOk) {
            const dbInit = await reinitializeDatabase();
            if (!dbInit) {
                console.log('❌ 数据库初始化失败');
                return;
            }
        }
        
        // 步骤7: 启动服务
        const serviceOk = await startService();
        if (!serviceOk) {
            console.log('❌ 服务启动失败');
            return;
        }
        
        // 步骤8: 最终测试
        const testOk = await finalTest();
        
        // 最终报告
        console.log('\n📋 清理和重启结果:');
        console.log('═'.repeat(50));
        
        if (testOk) {
            console.log('🎉 清理和重启完全成功！');
            console.log('\n🔧 服务器状态:');
            console.log('✅ 所有旧项目已清理');
            console.log('✅ 只保留当前feedback_system项目');
            console.log('✅ 依赖重新安装');
            console.log('✅ 数据库正常');
            console.log('✅ 服务正常运行');
            
            console.log('\n🔑 登录信息:');
            console.log('网址: http://8.138.197.23:3000');
            console.log('用户名: admin');
            console.log('密码: admin123');
            
            console.log('\n💡 现在可以正常使用系统了！');
        } else {
            console.log('⚠️ 清理完成但服务可能有问题');
            console.log('请检查服务器状态');
        }
        
    } catch (error) {
        console.error('❌ 清理过程中发生错误:', error);
    }
}

main().catch(console.error); 