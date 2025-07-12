# 富米内部系统 - 简化部署脚本

Write-Host "🚀 富米内部系统 - 阿里云修复版部署" -ForegroundColor Green
Write-Host "=" * 50
Write-Host ""

$ServerIP = "8.138.197.23"
$SSHUser = "root"
$SSHKey = "public/fullme-zhfumi-key.pem"
$RemotePath = "/opt/feedback_new"

# 检查SSH密钥
if (-not (Test-Path $SSHKey)) {
    Write-Host "❌ SSH密钥文件不存在: $SSHKey" -ForegroundColor Red
    exit 1
}

$sshCmd = "ssh -i $SSHKey -o StrictHostKeyChecking=no $SSHUser@$ServerIP"
$scpCmd = "scp -i $SSHKey -o StrictHostKeyChecking=no"

Write-Host "📋 部署配置:" -ForegroundColor Cyan
Write-Host "  服务器IP: $ServerIP"
Write-Host "  SSH用户: $SSHUser"
Write-Host "  远程路径: $RemotePath"
Write-Host ""

Write-Host "🔧 修复内容:" -ForegroundColor Yellow
Write-Host "  ✅ 反馈页面显示问题已修复"
Write-Host "  ✅ 二维码生成功能已修复"
Write-Host "  ✅ 反馈数据保存问题已修复"
Write-Host "  ✅ 前端JavaScript错误已修复"
Write-Host "  ✅ 数据库结构已完善"
Write-Host ""

Write-Host "🚀 开始部署..." -ForegroundColor Blue

try {
    # 1. 测试SSH连接
    Write-Host "🔍 测试SSH连接..." -ForegroundColor Cyan
    $testResult = Invoke-Expression "$sshCmd 'echo SSH连接成功'"
    if ($LASTEXITCODE -ne 0) {
        throw "SSH连接失败"
    }
    Write-Host "✅ SSH连接正常" -ForegroundColor Green

    # 2. 停止现有服务
    Write-Host "🛑 停止现有服务..." -ForegroundColor Yellow
    Invoke-Expression "$sshCmd 'pm2 stop all; pm2 delete all; pkill -f node; exit 0'"
    Write-Host "✅ 现有服务已停止" -ForegroundColor Green

    # 3. 备份当前版本
    Write-Host "💾 备份当前版本..." -ForegroundColor Blue
    $backupDate = Get-Date -Format "yyyyMMdd_HHmmss"
    Invoke-Expression "$sshCmd 'mkdir -p /opt/backups'"
    Invoke-Expression "$sshCmd 'if [ -d $RemotePath ]; then cp -r $RemotePath /opt/backups/feedback_backup_$backupDate; fi'"
    Write-Host "✅ 当前版本已备份" -ForegroundColor Green

    # 4. 准备项目文件
    Write-Host "📦 准备项目文件..." -ForegroundColor Blue
    $tempDir = "temp_deploy_fixed"
    if (Test-Path $tempDir) { Remove-Item $tempDir -Recurse -Force }
    New-Item -ItemType Directory -Path $tempDir | Out-Null

    # 复制核心文件
    $coreFiles = @("app.js", "package.json", "package-lock.json", "ecosystem.config.js", "controllers", "models", "routes", "views", "public", "middleware", "services", "config", "data", "sql")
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

    # 5. 清理并上传
    Write-Host "🗑️ 清理服务器项目目录..." -ForegroundColor Yellow
    Invoke-Expression "$sshCmd 'rm -rf $RemotePath'"
    Invoke-Expression "$sshCmd 'mkdir -p $RemotePath'"

    Write-Host "⬆️ 上传项目文件..." -ForegroundColor Blue
    Invoke-Expression "$scpCmd -r $tempDir/* $SSHUser@${ServerIP}:$RemotePath/"
    if ($LASTEXITCODE -ne 0) {
        throw "文件上传失败"
    }
    Write-Host "✅ 项目文件上传完成" -ForegroundColor Green

    # 6. 服务器端配置
    Write-Host "🔧 配置服务器环境..." -ForegroundColor Blue
    
    # 创建环境配置文件
    $envContent = @"
NODE_ENV=production
PORT=3000
SESSION_SECRET=fumi-guest-service-secret-key-2024-fixed
BASE_URL=http://$ServerIP:3000
DB_TYPE=sqlite

WECHAT_APP_ID=wx87977770524c8d03
WECHAT_APP_SECRET=70d73693489452131628943278c02fa8
WECHAT_TOKEN=zhhyzs582
WECHAT_ENCODING_AES_KEY=C0IvbOaNK22lshQ1vOpxXnbeJZdCP00W1KEjDc4ziog
WECHAT_NOTIFICATION_ENABLED=true
WECHAT_TEMPLATE_NEW_FEEDBACK=wBArlOcFWkvvdgYJVZworyFy4tylnLEyKfOBKjjNS1Q
WECHAT_ADMIN_OPENIDS=opN8Q5wPFuAQeuqaPfykeMxhiGCo
"@

    $envContent | Out-File -FilePath "temp_env" -Encoding UTF8
    Invoke-Expression "$scpCmd temp_env $SSHUser@${ServerIP}:$RemotePath/.env"
    Remove-Item "temp_env" -Force

    # 安装依赖和配置
    Invoke-Expression "$sshCmd 'cd $RemotePath && npm install --production --silent'"
    Invoke-Expression "$sshCmd 'cd $RemotePath && mkdir -p data public/uploads/feedback logs'"
    Invoke-Expression "$sshCmd 'cd $RemotePath && chmod 755 data public/uploads/feedback logs'"
    
    # 恢复数据库
    Invoke-Expression "$sshCmd 'if [ -f /opt/backups/feedback_backup_$backupDate/data/fumi.db ]; then cp /opt/backups/feedback_backup_$backupDate/data/fumi.db $RemotePath/data/fumi.db; fi'"
    
    # 恢复上传文件
    Invoke-Expression "$sshCmd 'if [ -d /opt/backups/feedback_backup_$backupDate/public/uploads ]; then cp -r /opt/backups/feedback_backup_$backupDate/public/uploads/* $RemotePath/public/uploads/ 2>/dev/null || true; fi'"

    Write-Host "✅ 服务器环境配置完成" -ForegroundColor Green

    # 7. 启动服务
    Write-Host "🚀 启动应用..." -ForegroundColor Blue
    Invoke-Expression "$sshCmd 'cd $RemotePath && pm2 start ecosystem.config.js --env production'"
    Invoke-Expression "$sshCmd 'pm2 save'"
    Write-Host "✅ 应用已启动" -ForegroundColor Green

    # 8. 清理临时文件
    Remove-Item $tempDir -Recurse -Force

    Write-Host ""
    Write-Host "🎉 部署完成！" -ForegroundColor Green
    Write-Host "=" * 50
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

} catch {
    Write-Host ""
    Write-Host "❌ 部署过程中出现错误: $($_.Exception.Message)" -ForegroundColor Red
    
    # 清理临时文件
    if (Test-Path $tempDir) {
        Remove-Item $tempDir -Recurse -Force
    }
    
    exit 1
}
