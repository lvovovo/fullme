# 富米内部系统 - 阿里云一键部署修复版
# 功能：部署修复后的完整系统到阿里云

param(
    [string]$ServerIP = "8.138.197.23",
    [string]$SSHUser = "root",
    [string]$SSHKey = "public/fullme-zhfumi-key.pem",
    [string]$RemotePath = "/opt/feedback_new"
)

Write-Host "🚀 富米内部系统 - 阿里云一键部署修复版" -ForegroundColor Green
Write-Host "=" * 60
Write-Host ""

# 检查SSH密钥文件
if (-not (Test-Path $SSHKey)) {
    Write-Host "❌ SSH密钥文件不存在: $SSHKey" -ForegroundColor Red
    Write-Host "请确保SSH密钥文件在正确位置" -ForegroundColor Yellow
    exit 1
}

Write-Host "📋 部署配置:" -ForegroundColor Cyan
Write-Host "  服务器IP: $ServerIP"
Write-Host "  SSH用户: $SSHUser"
Write-Host "  SSH密钥: $SSHKey"
Write-Host "  远程路径: $RemotePath"
Write-Host ""

# 确认部署
$confirm = Read-Host "确认开始部署修复版本? (y/N)"
if ($confirm -ne "y" -and $confirm -ne "Y") {
    Write-Host "❌ 部署已取消" -ForegroundColor Red
    exit
}

# SSH命令前缀
$sshCmd = "ssh -i $SSHKey -o StrictHostKeyChecking=no $SSHUser@$ServerIP"
$scpCmd = "scp -i $SSHKey -o StrictHostKeyChecking=no"

Write-Host ""
Write-Host "🔗 测试SSH连接..." -ForegroundColor Blue
try {
    $testResult = Invoke-Expression "$sshCmd 'echo SSH连接成功'"
    if ($LASTEXITCODE -ne 0) {
        throw "SSH连接失败"
    }
    Write-Host "✅ SSH连接正常" -ForegroundColor Green
} catch {
    Write-Host "❌ SSH连接失败，请检查:" -ForegroundColor Red
    Write-Host "  1. 服务器IP是否正确"
    Write-Host "  2. SSH密钥是否有效"
    Write-Host "  3. 网络连接是否正常"
    exit 1
}

Write-Host ""
Write-Host "🛑 停止现有服务..." -ForegroundColor Yellow
Invoke-Expression "$sshCmd 'pm2 stop all; pm2 delete all; pkill -f node; exit 0'"
Write-Host "✅ 现有服务已停止" -ForegroundColor Green

Write-Host ""
Write-Host "💾 备份现有数据..." -ForegroundColor Blue
$backupDate = Get-Date -Format "yyyyMMdd_HHmmss"
Invoke-Expression "$sshCmd 'mkdir -p /opt/backups'"
Invoke-Expression "$sshCmd 'if [ -f $RemotePath/data/fumi.db ]; then cp $RemotePath/data/fumi.db /opt/backups/fumi_backup_$backupDate.db; fi'"
Invoke-Expression "$sshCmd 'if [ -d $RemotePath/public/uploads ]; then cp -r $RemotePath/public/uploads /opt/backups/uploads_backup_$backupDate; fi'"
Write-Host "✅ 数据备份完成" -ForegroundColor Green

Write-Host ""
Write-Host "🗑️ 清理现有项目..." -ForegroundColor Yellow
Invoke-Expression "$sshCmd 'rm -rf $RemotePath'"
Invoke-Expression "$sshCmd 'mkdir -p $RemotePath'"
Write-Host "✅ 项目目录已清理" -ForegroundColor Green

Write-Host ""
Write-Host "📦 准备项目文件..." -ForegroundColor Blue

# 创建临时目录
$tempDir = "temp_deploy_fixed"
if (Test-Path $tempDir) { Remove-Item $tempDir -Recurse -Force }
New-Item -ItemType Directory -Path $tempDir | Out-Null

# 排除文件列表
$excludePatterns = @(
    "node_modules",
    ".git",
    "temp_*",
    "*.log",
    "*.pem",
    "deploy-*.ps1",
    "test-*.js",
    "check-*.js",
    "fix-*.js",
    "*.md",
    "*.bat",
    "*.cmd"
)

# 复制核心文件
$coreFiles = @(
    "app.js",
    "package.json",
    "package-lock.json",
    "ecosystem.config.js",
    "controllers",
    "models",
    "routes",
    "views",
    "public",
    "middleware",
    "services",
    "config",
    "data",
    "sql"
)

foreach ($file in $coreFiles) {
    if (Test-Path $file) {
        $destPath = Join-Path $tempDir $file
        if (Test-Path $file -PathType Container) {
            Copy-Item $file -Destination $destPath -Recurse -Force
        } else {
            Copy-Item $file -Destination $destPath -Force
        }
    }
}

Write-Host "✅ 项目文件准备完成" -ForegroundColor Green

Write-Host ""
Write-Host "⬆️ 上传项目文件..." -ForegroundColor Blue
Invoke-Expression "$scpCmd -r $tempDir/* $SSHUser@${ServerIP}:$RemotePath/"

if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ 文件上传失败" -ForegroundColor Red
    exit 1
}
Write-Host "✅ 项目文件上传完成" -ForegroundColor Green

Write-Host ""
Write-Host "🔧 配置服务器环境..." -ForegroundColor Blue

# 创建服务器配置脚本
$serverScript = @"
#!/bin/bash
set -e

cd $RemotePath

echo "📦 安装项目依赖..."
npm install --production --silent

echo "🔧 创建环境配置..."
cat > .env << 'EOF'
NODE_ENV=production
PORT=3000
SESSION_SECRET=fumi-guest-service-secret-key-2024-fixed
BASE_URL=http://$ServerIP:3000
DB_TYPE=sqlite

# 微信公众号配置
WECHAT_APP_ID=wx87977770524c8d03
WECHAT_APP_SECRET=70d73693489452131628943278c02fa8
WECHAT_TOKEN=zhhyzs582
WECHAT_ENCODING_AES_KEY=C0IvbOaNK22lshQ1vOpxXnbeJZdCP00W1KEjDc4ziog
WECHAT_NOTIFICATION_ENABLED=true
WECHAT_TEMPLATE_NEW_FEEDBACK=wBArlOcFWkvvdgYJVZworyFy4tylnLEyKfOBKjjNS1Q
WECHAT_ADMIN_OPENIDS=opN8Q5wPFuAQeuqaPfykeMxhiGCo
EOF

echo "📁 创建必要目录..."
mkdir -p data
mkdir -p public/uploads/feedback
mkdir -p logs

echo "🔐 设置文件权限..."
chmod 755 data public/uploads/feedback logs
if [ -f data/fumi.db ]; then
    chmod 644 data/fumi.db
fi

echo "🗄️ 恢复数据库..."
if [ -f /opt/backups/fumi_backup_$backupDate.db ]; then
    cp /opt/backups/fumi_backup_$backupDate.db data/fumi.db
    echo "✅ 数据库已恢复"
else
    echo "ℹ️ 未找到备份数据库，将使用新数据库"
fi

echo "📂 恢复上传文件..."
if [ -d /opt/backups/uploads_backup_$backupDate ]; then
    cp -r /opt/backups/uploads_backup_$backupDate/* public/uploads/
    echo "✅ 上传文件已恢复"
fi

echo "🔥 配置防火墙..."
firewall-cmd --permanent --add-port=3000/tcp 2>/dev/null || true
firewall-cmd --reload 2>/dev/null || true

echo "🚀 启动应用..."
pm2 start ecosystem.config.js --env production
pm2 save
pm2 startup

echo ""
echo "✅ 部署完成！"
echo "🌐 访问地址: http://$ServerIP:3000"
echo "👤 管理员账户: admin / 123456"
echo ""
"@

# 上传并执行配置脚本
$serverScript | Out-File -FilePath "server-setup.sh" -Encoding UTF8
Invoke-Expression "$scpCmd server-setup.sh $SSHUser@${ServerIP}:$RemotePath/"
Invoke-Expression "$sshCmd 'chmod +x $RemotePath/server-setup.sh && cd $RemotePath && ./server-setup.sh'"

Write-Host ""
Write-Host "🧹 清理临时文件..." -ForegroundColor Blue
Remove-Item $tempDir -Recurse -Force
Remove-Item "server-setup.sh" -Force

Write-Host ""
Write-Host "🎉 部署完成！" -ForegroundColor Green
Write-Host "=" * 60
Write-Host ""
Write-Host "🌐 访问地址:" -ForegroundColor Cyan
Write-Host "  网站首页: http://$ServerIP:3000"
Write-Host "  管理后台: http://$ServerIP:3000/auth/login"
Write-Host "  反馈管理: http://$ServerIP:3000/guest-service/feedback"
Write-Host "  房间管理: http://$ServerIP:3000/guest-service/rooms"
Write-Host ""
Write-Host "👤 默认账户:" -ForegroundColor Cyan
Write-Host "  用户名: admin 或 fumi"
Write-Host "  密码: 123456"
Write-Host ""
Write-Host "📱 微信配置:" -ForegroundColor Cyan
Write-Host "  接口地址: http://$ServerIP:3000/wechat"
Write-Host "  需要在微信公众号后台更新服务器地址"
Write-Host ""
Write-Host "🔍 验证步骤:" -ForegroundColor Yellow
Write-Host "  1. 访问管理后台并登录"
Write-Host "  2. 检查反馈管理页面数据显示"
Write-Host "  3. 测试房间管理二维码生成"
Write-Host "  4. 测试反馈提交功能"
Write-Host ""
Write-Host "💡 查看日志命令:" -ForegroundColor Gray
Write-Host "  ssh -i $SSHKey $SSHUser@$ServerIP 'pm2 logs'"
