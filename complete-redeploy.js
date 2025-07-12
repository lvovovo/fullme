const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🚀 完整重新部署方案\n');

const sshBase = 'ssh -i public/fullme-zhfumi-key.pem root@8.138.197.23';
const scpBase = 'scp -i public/fullme-zhfumi-key.pem';

// 步骤1: 检查本地项目
async function checkLocalProject() {
    console.log('1️⃣ 检查本地项目完整性...');
    console.log('─'.repeat(50));
    
    const requiredFiles = [
        'app.js',
        'package.json',
        'views',
        'controllers',
        'models',
        'routes',
        'public',
        'database'
    ];
    
    let allExists = true;
    for (const file of requiredFiles) {
        if (fs.existsSync(file)) {
            console.log(`✅ ${file} - 存在`);
        } else {
            console.log(`❌ ${file} - 缺失`);
            allExists = false;
        }
    }
    
    return allExists;
}

// 步骤2: 创建项目压缩包
async function createProjectZip() {
    console.log('\n2️⃣ 创建项目压缩包...');
    console.log('─'.repeat(50));
    
    return new Promise((resolve) => {
        // 排除不需要的文件和目录
        const excludeList = [
            '--exclude=node_modules/*',
            '--exclude=.git/*', 
            '--exclude=logs/*',
            '--exclude=*.log',
            '--exclude=.env',
            '--exclude=public/uploads/*',
            '--exclude=data/*',
            '--exclude=*.zip'
        ].join(' ');
        
        const cmd = `tar -czf feedback_new_deploy.tar.gz ${excludeList} .`;
        
        exec(cmd, (error, stdout, stderr) => {
            if (error) {
                console.log('❌ 压缩失败:', error.message);
                resolve(false);
            } else {
                console.log('✅ 项目压缩完成: feedback_new_deploy.tar.gz');
                resolve(true);
            }
        });
    });
}

// 步骤3: 删除阿里云旧项目
async function cleanupOldProject() {
    console.log('\n3️⃣ 清理阿里云旧项目...');
    console.log('─'.repeat(50));
    
    return new Promise((resolve) => {
        const cleanupScript = `
        # 停止所有服务
        pm2 delete all 2>/dev/null || true
        pkill -f node 2>/dev/null || true
        
        # 删除旧项目
        rm -rf feedback_system
        rm -rf fumi-complete-system  
        rm -rf fumi-system
        
        # 清理其他文件
        rm -f *.js *.sql *.log *.txt
        
        # 创建新的工作目录
        mkdir -p feedback_system
        
        echo "✅ 旧项目清理完成"
        `;
        
        exec(`${sshBase} "${cleanupScript}"`, { timeout: 30000 }, (error, stdout, stderr) => {
            console.log(stdout);
            if (error) console.log('清理警告:', error.message);
            resolve();
        });
    });
}

// 步骤4: 上传新项目
async function uploadProject() {
    console.log('\n4️⃣ 上传新项目到阿里云...');
    console.log('─'.repeat(50));
    
    return new Promise((resolve) => {
        const cmd = `${scpBase} feedback_new_deploy.tar.gz root@8.138.197.23:/root/`;
        
        exec(cmd, { timeout: 60000 }, (error, stdout, stderr) => {
            if (error) {
                console.log('❌ 上传失败:', error.message);
                resolve(false);
            } else {
                console.log('✅ 项目上传完成');
                resolve(true);
            }
        });
    });
}

// 步骤5: 解压并配置项目
async function extractAndSetup() {
    console.log('\n5️⃣ 解压并配置项目...');
    console.log('─'.repeat(50));
    
    return new Promise((resolve) => {
        const setupScript = `
        # 解压项目
        cd /root
        tar -xzf feedback_new_deploy.tar.gz -C feedback_system
        cd feedback_system
        
        # 安装依赖
        npm install
        
        # 创建必要目录
        mkdir -p public/uploads data logs
        
        # 初始化数据库
        if [ -f "database/init.js" ]; then
            node database/init.js
        fi
        
        # 设置权限
        chmod -R 755 public
        chmod -R 755 views
        
        echo "✅ 项目配置完成"
        ls -la
        `;
        
        exec(`${sshBase} "${setupScript}"`, { timeout: 120000 }, (error, stdout, stderr) => {
            console.log(stdout);
            if (error) {
                console.log('配置错误:', error.message);
                resolve(false);
            } else {
                resolve(true);
            }
        });
    });
}

// 步骤6: 启动服务
async function startService() {
    console.log('\n6️⃣ 启动新服务...');
    console.log('─'.repeat(50));
    
    return new Promise((resolve) => {
        const cmd = `${sshBase} "cd feedback_system && pm2 start app.js --name feedback-new && sleep 3 && pm2 list"`;
        
        exec(cmd, { timeout: 20000 }, (error, stdout, stderr) => {
            console.log(stdout);
            resolve(!error);
        });
    });
}

// 步骤7: 测试服务
async function testService() {
    console.log('\n7️⃣ 测试新服务...');
    console.log('─'.repeat(50));
    
    return new Promise((resolve) => {
        const cmd = `${sshBase} "curl -I http://localhost:3000 && echo '\\n测试登录页面:' && curl -s http://localhost:3000 | grep -i 'title\\|富米' | head -3"`;
        
        exec(cmd, { timeout: 15000 }, (error, stdout, stderr) => {
            console.log(stdout);
            const success = stdout.includes('200 OK') || stdout.includes('富米');
            console.log(`服务测试: ${success ? '✅ 成功' : '❌ 失败'}`);
            resolve(success);
        });
    });
}

// 主函数
async function main() {
    console.log('🚨 开始完整重新部署...\n');
    
    // 检查本地项目
    const localOk = await checkLocalProject();
    if (!localOk) {
        console.log('❌ 本地项目不完整，请检查文件');
        return;
    }
    
    // 创建压缩包
    const zipOk = await createProjectZip();
    if (!zipOk) {
        console.log('❌ 项目压缩失败');
        return;
    }
    
    // 清理旧项目
    await cleanupOldProject();
    
    // 上传项目
    const uploadOk = await uploadProject();
    if (!uploadOk) {
        console.log('❌ 项目上传失败');
        return;
    }
    
    // 配置项目
    const setupOk = await extractAndSetup();
    if (!setupOk) {
        console.log('❌ 项目配置失败');
        return;
    }
    
    // 启动服务
    const serviceOk = await startService();
    if (!serviceOk) {
        console.log('❌ 服务启动失败');
        return;
    }
    
    // 测试服务
    const testOk = await testService();
    
    // 清理本地文件
    try {
        fs.unlinkSync('feedback_new_deploy.tar.gz');
        console.log('✅ 清理本地临时文件');
    } catch (e) {}
    
    console.log('\n📋 重新部署结果:');
    console.log('─'.repeat(50));
    
    if (testOk) {
        console.log('🎉 重新部署成功！');
        console.log('\n🔑 登录信息:');
        console.log('网址: http://8.138.197.23:3000');
        console.log('用户名: admin');
        console.log('密码: admin123 (或查看本地用户配置)');
        console.log('\n💡 请使用全新的浏览器会话登录测试');
    } else {
        console.log('⚠️ 部署完成但服务可能有问题，请手动检查');
        console.log('可以使用: ssh -i public/fullme-zhfumi-key.pem root@8.138.197.23');
    }
}

main().catch(console.error); 