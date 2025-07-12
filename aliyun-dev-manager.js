const { exec, spawn } = require('child_process');
const readline = require('readline');

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

const sshBase = 'ssh -o StrictHostKeyChecking=no -i public/fullme-zhfumi-key.pem root@8.138.197.23';

console.log(`
🚀 阿里云开发环境管理工具
====================================
服务器信息:
- IP: 8.138.197.23
- 用户: root
- Node.js: v18.20.8
- NPM: 10.8.2
====================================
`);

const commands = {
    '1': {
        name: '🔧 修复并启动服务',
        action: fixAndStartServices
    },
    '2': {
        name: '📊 查看服务状态',
        action: checkStatus
    },
    '3': {
        name: '🔄 重启所有服务',
        action: restartServices
    },
    '4': {
        name: '📱 连接到服务器终端',
        action: connectTerminal
    },
    '5': {
        name: '📂 查看项目文件',
        action: listProjects
    },
    '6': {
        name: '🌐 检查网站访问',
        action: checkWebsite
    },
    '7': {
        name: '📋 查看日志',
        action: viewLogs
    },
    '0': {
        name: '❌ 退出',
        action: () => process.exit(0)
    }
};

function showMenu() {
    console.log('\n📋 选择操作:');
    Object.entries(commands).forEach(([key, cmd]) => {
        console.log(`  ${key}. ${cmd.name}`);
    });
    console.log('');
}

async function runSSHCommand(command, description = '') {
    console.log(`\n⚡ ${description || '执行命令'}: ${command}`);
    console.log('─'.repeat(50));
    
    return new Promise((resolve, reject) => {
        const fullCmd = `${sshBase} "${command}"`;
        exec(fullCmd, { timeout: 30000 }, (error, stdout, stderr) => {
            if (error) {
                console.log(`❌ 错误: ${error.message}`);
                resolve(false);
            } else {
                console.log(stdout);
                if (stderr) console.log(`⚠️ ${stderr}`);
                resolve(true);
            }
        });
    });
}

async function fixAndStartServices() {
    console.log('\n🔧 正在修复并启动服务...');
    
    // 停止错误的进程
    await runSSHCommand('pm2 delete all || true', '删除所有PM2进程');
    
    // 进入项目目录并启动服务
    await runSSHCommand('cd feedback_system && npm install', '安装项目依赖');
    await runSSHCommand('cd feedback_system && pm2 start app.js --name "feedback-system"', '启动feedback系统');
    
    // 检查启动状态
    await runSSHCommand('pm2 list', '检查PM2进程状态');
    await runSSHCommand('netstat -tlnp | grep :3000', '检查端口状态');
    
    console.log('\n✅ 服务修复完成！');
}

async function checkStatus() {
    console.log('\n📊 检查服务状态...');
    await runSSHCommand('pm2 list', 'PM2进程状态');
    await runSSHCommand('netstat -tlnp | grep -E ":3000|:8080|:80"', '端口监听状态');
    await runSSHCommand('free -h', '内存使用情况');
    await runSSHCommand('df -h | head -5', '磁盘使用情况');
}

async function restartServices() {
    console.log('\n🔄 重启所有服务...');
    await runSSHCommand('pm2 restart all', '重启PM2进程');
    await runSSHCommand('pm2 list', '检查重启状态');
}

async function connectTerminal() {
    console.log('\n📱 正在连接到服务器终端...');
    console.log('💡 提示: 使用 exit 命令退出服务器连接');
    console.log('─'.repeat(50));
    
    const sshProcess = spawn('ssh', [
        '-o', 'StrictHostKeyChecking=no',
        '-i', 'public/fullme-zhfumi-key.pem',
        'root@8.138.197.23'
    ], {
        stdio: 'inherit'
    });
    
    sshProcess.on('close', (code) => {
        console.log(`\n📱 SSH连接已关闭 (退出代码: ${code})`);
        showMenu();
        promptUser();
    });
}

async function listProjects() {
    console.log('\n📂 查看项目文件...');
    await runSSHCommand('ls -la', '根目录文件');
    await runSSHCommand('ls -la feedback_system/', 'feedback_system项目');
    await runSSHCommand('ls -la fumi-complete-system/', 'fumi-complete-system项目');
}

async function checkWebsite() {
    console.log('\n🌐 检查网站访问...');
    await runSSHCommand('curl -I http://localhost:3000 || echo "服务未启动"', '本地3000端口检查');
    await runSSHCommand('curl -I http://8.138.197.23:3000 || echo "外部访问检查失败"', '外部访问检查');
}

async function viewLogs() {
    console.log('\n📋 查看最新日志...');
    await runSSHCommand('pm2 logs --lines 20', 'PM2日志');
    await runSSHCommand('tail -20 feedback_system/app.log 2>/dev/null || echo "应用日志文件不存在"', '应用日志');
}

function promptUser() {
    rl.question('请选择操作 (0-7): ', (answer) => {
        const command = commands[answer.trim()];
        if (command) {
            command.action().then(() => {
                if (answer !== '0' && answer !== '4') {
                    showMenu();
                    promptUser();
                }
            }).catch(err => {
                console.error('❌ 执行错误:', err);
                showMenu();
                promptUser();
            });
        } else {
            console.log('❌ 无效选择，请重新输入');
            promptUser();
        }
    });
}

// 启动管理工具
async function start() {
    // 首先检查连接
    console.log('🔍 检查服务器连接...');
    const connected = await runSSHCommand('echo "连接成功"', '测试SSH连接');
    
    if (connected) {
        console.log('✅ 阿里云服务器连接正常！');
        showMenu();
        promptUser();
    } else {
        console.log('❌ 无法连接到阿里云服务器，请检查网络和SSH密钥');
        process.exit(1);
    }
}

start(); 