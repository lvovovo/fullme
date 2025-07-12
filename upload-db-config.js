const { exec } = require('child_process');

console.log('📤 上传修复的数据库配置\n');

async function uploadDbConfig() {
    console.log('🚀 开始上传数据库配置...\n');
    
    return new Promise((resolve) => {
        // 上传修复的数据库配置文件
        const scpCmd = 'scp -i public/fullme-zhfumi-key.pem fixed-database.js root@8.138.197.23:/root/feedback_system/config/database.js';
        
        exec(scpCmd, { timeout: 20000 }, (error, stdout, stderr) => {
            if (error) {
                console.log('❌ 上传失败:', error.message);
                resolve(false);
            } else {
                console.log('✅ 数据库配置上传成功');
                
                // 重启服务
                const sshBase = 'ssh -i public/fullme-zhfumi-key.pem root@8.138.197.23';
                const restartCmd = `${sshBase} "pm2 restart feedback-new"`;
                
                exec(restartCmd, { timeout: 10000 }, (restartError, restartStdout) => {
                    console.log(restartStdout || '服务重启完成');
                    
                    // 等待并检查日志
                    setTimeout(() => {
                        const logCmd = `${sshBase} "pm2 logs feedback-new --lines 5"`;
                        exec(logCmd, { timeout: 10000 }, (logError, logStdout) => {
                            console.log('\n启动日志:');
                            console.log(logStdout || '日志检查完成');
                            
                            const success = logStdout && logStdout.includes('fumi_service.db');
                            console.log(`\n数据库修复: ${success ? '✅ 成功' : '❌ 需要检查'}`);
                            console.log('\n🔗 请测试: http://8.138.197.23:3000');
                            
                            resolve(success);
                        });
                    }, 3000);
                });
            }
        });
    });
}

uploadDbConfig().catch(console.error); 