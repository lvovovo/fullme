Write-Host "🔧 部署Session修复到阿里云" -ForegroundColor Green
Write-Host "=" * 50

$ServerIP = "8.138.197.23"
$SSHUser = "root"
$SSHKey = "public/fullme-zhfumi-key.pem"
$RemotePath = "/opt/feedback_new"

Write-Host "📋 修复内容:" -ForegroundColor Cyan
Write-Host "  1. Session存储从内存改为文件存储"
Write-Host "  2. 添加session-file-store依赖"
Write-Host "  3. 优化Cookie配置"
Write-Host "  4. 添加rolling选项保持Session活跃"
Write-Host ""

if (-not (Test-Path $SSHKey)) {
    Write-Host "❌ SSH密钥文件不存在: $SSHKey" -ForegroundColor Red
    exit 1
}

$sshCmd = "ssh -i $SSHKey -o StrictHostKeyChecking=no $SSHUser@$ServerIP"
$scpCmd = "scp -i $SSHKey -o StrictHostKeyChecking=no"

Write-Host "🔍 测试SSH连接..." -ForegroundColor Cyan
try {
    $testResult = Invoke-Expression "$sshCmd 'echo SSH连接成功'"
    if ($LASTEXITCODE -ne 0) {
        throw "SSH连接失败"
    }
    Write-Host "✅ SSH连接正常" -ForegroundColor Green
} catch {
    Write-Host "❌ SSH连接失败" -ForegroundColor Red
    exit 1
}

Write-Host "🛑 停止应用..." -ForegroundColor Yellow
Invoke-Expression "$sshCmd 'cd $RemotePath && pm2 stop all'"
Write-Host "✅ 应用已停止" -ForegroundColor Green

Write-Host "📦 上传修复后的文件..." -ForegroundColor Blue

# 上传修复后的app.js
Invoke-Expression "$scpCmd app.js $SSHUser@${ServerIP}:$RemotePath/"
Write-Host "  ✅ app.js已上传"

# 上传修复后的package.json
Invoke-Expression "$scpCmd package.json $SSHUser@${ServerIP}:$RemotePath/"
Write-Host "  ✅ package.json已上传"

Write-Host "📦 安装新依赖..." -ForegroundColor Blue
Invoke-Expression "$sshCmd 'cd $RemotePath && npm install session-file-store'"
Write-Host "✅ session-file-store依赖已安装" -ForegroundColor Green

Write-Host "📁 创建sessions目录..." -ForegroundColor Blue
Invoke-Expression "$sshCmd 'cd $RemotePath && mkdir -p sessions && chmod 755 sessions'"
Write-Host "✅ sessions目录已创建" -ForegroundColor Green

Write-Host "🚀 重启应用..." -ForegroundColor Blue
Invoke-Expression "$sshCmd 'cd $RemotePath && pm2 start ecosystem.config.js --env production'"
Invoke-Expression "$sshCmd 'pm2 save'"
Write-Host "✅ 应用已重启" -ForegroundColor Green

Write-Host "⏳ 等待应用启动..." -ForegroundColor Yellow
Start-Sleep -Seconds 5

Write-Host "🔍 检查应用状态..." -ForegroundColor Cyan
Invoke-Expression "$sshCmd 'pm2 list'"

Write-Host ""
Write-Host "🎉 Session修复部署完成！" -ForegroundColor Green
Write-Host "=" * 50
Write-Host ""
Write-Host "🔧 修复效果:" -ForegroundColor Cyan
Write-Host "  ✅ Session现在使用文件存储，不会在进程重启时丢失"
Write-Host "  ✅ 用户登录后不会频繁被要求重新登录"
Write-Host "  ✅ 提交操作不会导致Session丢失"
Write-Host "  ✅ Session在24小时内保持活跃"
Write-Host ""
Write-Host "🌐 测试地址:" -ForegroundColor Yellow
Write-Host "  管理后台: http://$ServerIP:3000/auth/login"
Write-Host "  房间管理: http://$ServerIP:3000/guest-service/rooms"
Write-Host ""
Write-Host "💡 验证步骤:" -ForegroundColor Gray
Write-Host "  1. 登录管理后台"
Write-Host "  2. 添加或编辑房间信息"
Write-Host "  3. 确认提交后不会跳转到登录页面"
Write-Host "  4. 在不同页面间切换，确认保持登录状态"
