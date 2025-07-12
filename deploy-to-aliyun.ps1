# 阿里云项目部署脚本
# 功能：清空服务器现有项目和数据库，上传并部署新项目

Write-Host "🚀 开始阿里云项目部署流程" -ForegroundColor Green
Write-Host "=" * 50

# 获取阿里云连接信息
$ECS_IP = Read-Host "请输入阿里云ECS服务器IP地址"
$ECS_USER = Read-Host "请输入SSH用户名 (默认root)"
if ([string]::IsNullOrEmpty($ECS_USER)) { $ECS_USER = "root" }

$SSH_KEY = "fullme-zhfumi-key.pem"
$PROJECT_NAME = "feedback_new"
$REMOTE_PATH = "/opt/$PROJECT_NAME"

Write-Host ""
Write-Host "📋 部署配置信息:" -ForegroundColor Yellow
Write-Host "服务器地址: $ECS_IP"
Write-Host "SSH用户: $ECS_USER"
Write-Host "SSH密钥: $SSH_KEY"
Write-Host "远程路径: $REMOTE_PATH"
Write-Host ""

# 确认继续
$confirm = Read-Host "确认开始部署? (y/N)"
if ($confirm -ne "y" -and $confirm -ne "Y") {
    Write-Host "❌ 部署已取消" -ForegroundColor Red
    exit
}

# 创建项目打包脚本
Write-Host "📦 准备项目文件..." -ForegroundColor Blue

# 排除不需要的文件和目录
$excludeList = @(
    "node_modules",
    ".git",
    "logs/*.log",
    "*.pem",
    "create-ssh-key.ps1",
    "deploy-to-aliyun.ps1"
)

# 创建临时目录并复制项目文件
$tempDir = "temp_deploy"
if (Test-Path $tempDir) { Remove-Item $tempDir -Recurse -Force }
New-Item -ItemType Directory -Path $tempDir | Out-Null

# 复制项目文件（排除不需要的）
Write-Host "复制项目文件到临时目录..."
Get-ChildItem -Path . -Recurse | Where-Object {
    $item = $_
    $shouldExclude = $false
    foreach ($exclude in $excludeList) {
        if ($item.FullName -like "*$exclude*") {
            $shouldExclude = $true
            break
        }
    }
    return -not $shouldExclude -and $item.Name -ne $tempDir
} | Copy-Item -Destination { Join-Path $tempDir $_.FullName.Substring((Get-Location).Path.Length + 1) } -Force

Write-Host "✅ 项目文件准备完成" -ForegroundColor Green

# SSH连接命令
$sshCmd = "ssh -i $SSH_KEY -o StrictHostKeyChecking=no $ECS_USER@$ECS_IP"
$scpCmd = "scp -i $SSH_KEY -o StrictHostKeyChecking=no"

Write-Host ""
Write-Host "🔗 测试SSH连接..." -ForegroundColor Blue

# 测试SSH连接
$testResult = Invoke-Expression "$sshCmd 'echo Connected successfully'"
if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ SSH连接失败，请检查:" -ForegroundColor Red
    Write-Host "  1. ECS IP地址是否正确"
    Write-Host "  2. SSH密钥是否匹配"
    Write-Host "  3. 安全组是否开放22端口"
    Write-Host "  4. ECS实例是否运行中"
    exit 1
}
Write-Host "✅ SSH连接成功" -ForegroundColor Green

Write-Host ""
Write-Host "🗑️ 清空服务器现有数据..." -ForegroundColor Yellow

# 停止现有服务
Write-Host "停止现有Node.js进程..."
Invoke-Expression "$sshCmd 'pkill -f node; exit 0'"
Invoke-Expression "$sshCmd 'pkill -f npm; exit 0'"

# 清空项目目录
Write-Host "清空项目目录..."
Invoke-Expression "$sshCmd 'rm -rf $REMOTE_PATH'"
Invoke-Expression "$sshCmd 'mkdir -p $REMOTE_PATH'"

# 清空数据库（如果是SQLite）
Write-Host "清空数据库..."
Invoke-Expression "$sshCmd 'rm -f /opt/databases/*.db; exit 0'"
Invoke-Expression "$sshCmd 'rm -f /var/lib/*.db; exit 0'"

Write-Host "✅ 服务器清理完成" -ForegroundColor Green

Write-Host ""
Write-Host "⬆️ 上传项目文件..." -ForegroundColor Blue

# 上传项目文件
Invoke-Expression "$scpCmd -r $tempDir/* $ECS_USER@${ECS_IP}:$REMOTE_PATH/"

if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ 文件上传失败" -ForegroundColor Red
    exit 1
}
Write-Host "✅ 项目文件上传完成" -ForegroundColor Green

Write-Host ""
Write-Host "🔧 配置服务器环境..." -ForegroundColor Blue

# 服务器环境配置脚本
$serverSetupScript = @"
#!/bin/bash
cd $REMOTE_PATH

echo "🔍 检查Node.js环境..."
if ! command -v node &> /dev/null; then
    echo "📦 安装Node.js..."
    curl -fsSL https://rpm.nodesource.com/setup_18.x | sudo bash -
    sudo yum install -y nodejs
fi

echo "📦 安装项目依赖..."
npm install --production

echo "🔧 创建.env配置文件..."
cat > .env << EOF
NODE_ENV=production
PORT=3000
SESSION_SECRET=fumi-guest-service-secret-key-2024
BASE_URL=http://$ECS_IP:3000
DB_TYPE=sqlite
WECHAT_APP_ID=wx87977770524c8d03
WECHAT_APP_SECRET=70d73693489452131628943278c02fa8
WECHAT_TOKEN=zhhyzs582
WECHAT_ADMIN_OPENIDS=opN8Q5wPFuAQeuqaPfykeMxhiGCo
WECHAT_TEMPLATE_NEW_FEEDBACK=XXouyrYizQG3L57gJYM44xx257tkhIIYCZo59M87f2o
EOF

echo "🗄️ 初始化数据库..."
node -e "
const path = require('path');
const fs = require('fs');
const dbDir = path.join(__dirname, 'database');
if (!fs.existsSync(dbDir)) fs.mkdirSync(dbDir, { recursive: true });
console.log('数据库目录已创建');
"

if [ -f "check-table-structure.js" ]; then
    node check-table-structure.js
fi

echo "🔥 配置防火墙..."
sudo firewall-cmd --permanent --add-port=3000/tcp; exit 0
sudo firewall-cmd --reload; exit 0

echo "🚀 启动应用..."
nohup npm start > app.log 2>&1 &

echo "✅ 应用启动完成"
echo "🌐 访问地址: http://$ECS_IP:3000"
"@

# 上传并执行配置脚本
$serverSetupScript | Out-File -FilePath "server-setup.sh" -Encoding UTF8
Invoke-Expression "$scpCmd server-setup.sh $ECS_USER@${ECS_IP}:$REMOTE_PATH/"
Invoke-Expression "$sshCmd 'chmod +x $REMOTE_PATH/server-setup.sh'"
Invoke-Expression "$sshCmd 'cd $REMOTE_PATH; ./server-setup.sh'"

Write-Host ""
Write-Host "🧹 清理临时文件..." -ForegroundColor Blue
Remove-Item $tempDir -Recurse -Force
Remove-Item "server-setup.sh" -Force

Write-Host ""
Write-Host "🎉 部署完成！" -ForegroundColor Green
Write-Host "=" * 50
Write-Host "🌐 应用访问地址: http://$ECS_IP:3000" -ForegroundColor Cyan
Write-Host "👤 管理员登录: admin / 123456" -ForegroundColor Cyan
Write-Host "📱 微信接口地址: http://$ECS_IP:3000/wechat" -ForegroundColor Cyan
Write-Host ""
Write-Host "📋 后续步骤："
Write-Host "1. 在微信公众号后台更新服务器地址"
Write-Host "2. 更新IP白名单"
Write-Host "3. 测试完整的微信工单流程"
Write-Host ""
Write-Host "💡 提示: 如需查看应用日志，请执行:"
Write-Host "   ssh -i $SSH_KEY $ECS_USER@$ECS_IP 'cd $REMOTE_PATH; tail -f app.log'" 