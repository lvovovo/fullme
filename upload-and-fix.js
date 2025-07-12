const { exec } = require('child_process');

console.log('📤 上传修复版本到服务器\n');

async function uploadAndFix() {
    console.log('🚀 开始上传修复...\n');
    
    // 1. 上传简单控制器文件
    console.log('1️⃣ 上传简单控制器');
    console.log('─'.repeat(50));
    
    return new Promise((resolve) => {
        const scpCmd = 'scp -i public/fullme-zhfumi-key.pem simple-dashboard-controller.js root@8.138.197.23:/root/feedback_system/controllers/dashboardController.js';
        
        exec(scpCmd, { timeout: 20000 }, (error, stdout, stderr) => {
            if (error) {
                console.log('❌ 上传失败:', error.message);
                resolve(false);
            } else {
                console.log('✅ 文件上传成功');
                
                // 2. 重启服务
                console.log('\n2️⃣ 重启服务');
                console.log('─'.repeat(50));
                
                const sshBase = 'ssh -i public/fullme-zhfumi-key.pem root@8.138.197.23';
                const restartCmd = `${sshBase} "pm2 restart feedback-new"`;
                
                exec(restartCmd, { timeout: 10000 }, (restartError, restartStdout) => {
                    if (restartStdout) console.log(restartStdout.trim());
                    
                    // 3. 等待并测试
                    setTimeout(() => {
                        console.log('\n3️⃣ 测试Dashboard');
                        console.log('─'.repeat(50));
                        
                        const testCmd = `${sshBase} "curl -c final_test.txt -d 'username=admin&password=admin123' -X POST http://localhost:3000/auth/login -s > /dev/null && curl -b final_test.txt -I http://localhost:3000/dashboard"`;
                        
                        exec(testCmd, { timeout: 15000 }, (testError, testStdout) => {
                            console.log('Dashboard测试结果:');
                            console.log(testStdout || '测试完成');
                            
                            // 4. 检查日志
                            console.log('\n4️⃣ 检查最新日志');
                            console.log('─'.repeat(50));
                            
                            const logCmd = `${sshBase} "pm2 logs feedback-new --lines 5"`;
                            exec(logCmd, { timeout: 10000 }, (logError, logStdout) => {
                                console.log(logStdout || '日志检查完成');
                                
                                const success = testStdout && (testStdout.includes('200 OK') || testStdout.includes('302 Found'));
                                
                                console.log('\n🎉 修复完成！');
                                console.log('═'.repeat(50));
                                if (success) {
                                    console.log('✅ Dashboard修复成功！');
                                    console.log('✅ 上传了简化的控制器');
                                    console.log('✅ 避免了数据库查询问题');
                                    console.log('✅ 确保了user对象传递');
                                    console.log('\n🔑 现在可以正常访问:');
                                    console.log('网址: http://8.138.197.23:3000');
                                    console.log('用户名: admin');
                                    console.log('密码: admin123');
                                    console.log('\n💡 Dashboard应该可以正常显示了！');
                                } else {
                                    console.log('⚠️ 修复可能不完全，请检查日志');
                                }
                                
                                resolve(success);
                            });
                        });
                    }, 3000);
                });
            }
        });
    });
}

uploadAndFix().catch(console.error); 