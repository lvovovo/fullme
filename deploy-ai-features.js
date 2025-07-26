/**
 * 部署AI功能到阿里云服务器
 * 添加Claude API集成功能
 */

const { exec, spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const SERVER_IP = '8.138.197.23';
const SERVER_USER = 'root';
const SSH_KEY = 'public/fullme-zhfumi-key.pem';
const REMOTE_PATH = '/root/feedback_new';

console.log('🚀 开始部署AI功能到阿里云服务器...\n');

async function executeSSH(command, description) {
  return new Promise((resolve, reject) => {
    console.log(`📋 ${description}...`);
    
    const sshCommand = `ssh -o StrictHostKeyChecking=no -i ${SSH_KEY} ${SERVER_USER}@${SERVER_IP} "${command}"`;
    
    exec(sshCommand, (error, stdout, stderr) => {
      if (error) {
        console.log(`❌ ${description}失败:`, error.message);
        reject(error);
        return;
      }
      
      if (stdout) {
        console.log(`✅ ${description}完成:`);
        console.log(stdout);
      }
      
      if (stderr) {
        console.log(`⚠️ ${description}警告:`, stderr);
      }
      
      resolve(stdout);
    });
  });
}

async function uploadFile(localPath, remotePath, description) {
  return new Promise((resolve, reject) => {
    console.log(`📤 ${description}...`);
    
    const scp = spawn('scp', [
      '-o', 'StrictHostKeyChecking=no',
      '-i', SSH_KEY,
      localPath,
      `${SERVER_USER}@${SERVER_IP}:${remotePath}`
    ]);

    let output = '';
    
    scp.stdout.on('data', (data) => {
      output += data.toString();
    });

    scp.stderr.on('data', (data) => {
      output += data.toString();
    });

    scp.on('close', (code) => {
      if (code === 0) {
        console.log(`✅ ${description}完成`);
        resolve();
      } else {
        console.log(`❌ ${description}失败 (退出码: ${code})`);
        console.log(output);
        reject(new Error(`SCP failed with code ${code}`));
      }
    });
  });
}

async function deployAIFeatures() {
  try {
    // 1. 检查服务器状态
    console.log('1️⃣ 检查服务器状态');
    await executeSSH('pm2 status', '检查PM2进程状态');
    
    // 2. 备份当前版本
    console.log('\n2️⃣ 备份当前版本');
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    await executeSSH(`cp -r ${REMOTE_PATH} ${REMOTE_PATH}_backup_${timestamp}`, '创建备份');
    
    // 3. 上传AI配置文件
    console.log('\n3️⃣ 上传AI配置文件');
    await uploadFile('config/ai.js', `${REMOTE_PATH}/config/ai.js`, '上传AI配置文件');
    
    // 4. 上传AI服务文件
    console.log('\n4️⃣ 上传AI服务文件');
    await uploadFile('services/aiService.js', `${REMOTE_PATH}/services/aiService.js`, '上传AI服务文件');
    
    // 5. 上传AI路由文件
    console.log('\n5️⃣ 上传AI路由文件');
    await uploadFile('routes/ai.js', `${REMOTE_PATH}/routes/ai.js`, '上传AI路由文件');
    
    // 6. 上传AI管理页面
    console.log('\n6️⃣ 上传AI管理页面');
    await executeSSH(`mkdir -p ${REMOTE_PATH}/views/admin`, '创建admin视图目录');
    await uploadFile('views/admin/ai-management.ejs', `${REMOTE_PATH}/views/admin/ai-management.ejs`, '上传AI管理页面');
    
    // 7. 更新环境变量文件
    console.log('\n7️⃣ 更新环境变量配置');
    await uploadFile('.env', `${REMOTE_PATH}/.env`, '上传环境变量文件');
    
    // 8. 更新主应用文件
    console.log('\n8️⃣ 更新主应用文件');
    await uploadFile('app.js', `${REMOTE_PATH}/app.js`, '上传主应用文件');
    
    // 9. 更新管理员路由
    console.log('\n9️⃣ 更新管理员路由');
    await uploadFile('routes/admin.js', `${REMOTE_PATH}/routes/admin.js`, '上传管理员路由文件');
    
    // 10. 更新侧边栏
    console.log('\n🔟 更新侧边栏');
    await uploadFile('views/partials/sidebar.ejs', `${REMOTE_PATH}/views/partials/sidebar.ejs`, '上传侧边栏文件');
    
    // 11. 安装依赖（如果需要）
    console.log('\n1️⃣1️⃣ 检查并安装依赖');
    await executeSSH(`cd ${REMOTE_PATH} && npm install axios`, '安装axios依赖');
    
    // 12. 重启应用
    console.log('\n1️⃣2️⃣ 重启应用');
    await executeSSH('pm2 restart all', '重启PM2进程');
    
    // 13. 等待服务启动
    console.log('\n1️⃣3️⃣ 等待服务启动');
    await new Promise(resolve => setTimeout(resolve, 5000));
    
    // 14. 验证部署
    console.log('\n1️⃣4️⃣ 验证部署');
    await executeSSH('pm2 status', '检查服务状态');
    await executeSSH(`curl -s http://localhost:3000/admin/ai-management | head -20`, '测试AI管理页面');
    
    console.log('\n🎉 AI功能部署完成！');
    console.log('📋 部署总结:');
    console.log('- ✅ AI配置文件已上传');
    console.log('- ✅ AI服务已集成');
    console.log('- ✅ AI管理界面已添加');
    console.log('- ✅ 环境变量已更新');
    console.log('- ✅ 应用已重启');
    console.log('\n🌐 访问地址:');
    console.log(`- AI管理页面: http://${SERVER_IP}:3000/admin/ai-management`);
    console.log(`- API测试: http://${SERVER_IP}:3000/api/ai/health`);
    
  } catch (error) {
    console.error('\n❌ 部署过程中发生错误:', error.message);
    console.log('\n🔄 建议操作:');
    console.log('1. 检查SSH连接和密钥权限');
    console.log('2. 确认服务器磁盘空间充足');
    console.log('3. 检查网络连接状态');
    console.log('4. 如需回滚，使用备份目录恢复');
    process.exit(1);
  }
}

// 运行部署
if (require.main === module) {
  deployAIFeatures();
}

module.exports = deployAIFeatures;
