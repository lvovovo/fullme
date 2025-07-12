Write-Host "========================================" -ForegroundColor Green
Write-Host "富米内部系统 - 修复版本快速部署" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "版本信息:" -ForegroundColor Cyan
Write-Host "  版本号: v2.1.0"
Write-Host "  修复日期: 2025-07-03"
Write-Host "  修复内容: Session持久性、二维码显示、批量导入"
Write-Host ""

$ServerIP = "8.138.197.23"
$SSHUser = "root"
$SSHKey = "public/fullme-zhfumi-key.pem"
$RemotePath = "/opt/feedback_new"

$sshCmd = "ssh -i $SSHKey -o StrictHostKeyChecking=no $SSHUser@$ServerIP"
$scpCmd = "scp -i $SSHKey -o StrictHostKeyChecking=no"

Write-Host "🔧 开始部署修复版本..." -ForegroundColor Yellow
Write-Host ""

# 1. 停止应用
Write-Host "1. 停止应用服务..." -ForegroundColor Blue
Invoke-Expression "$sshCmd 'cd $RemotePath && pm2 stop all'"
Write-Host "✅ 应用已停止" -ForegroundColor Green
Write-Host ""

# 2. 备份当前版本
Write-Host "2. 备份当前版本..." -ForegroundColor Blue
$backupName = "feedback_backup_$(Get-Date -Format 'yyyyMMdd_HHmmss')"
Invoke-Expression "$sshCmd 'cd $RemotePath && cp -r . ../$backupName'"
Write-Host "✅ 当前版本已备份到 $backupName" -ForegroundColor Green
Write-Host ""

# 3. 上传修复文件
Write-Host "3. 上传修复后的文件..." -ForegroundColor Blue
$files = @(
    @{Local="app.js"; Remote="$RemotePath/"; Desc="Session修复后的app.js"},
    @{Local="views/guest-service/rooms.ejs"; Remote="$RemotePath/views/guest-service/"; Desc="房间管理页面"},
    @{Local="controllers/guestServiceController.js"; Remote="$RemotePath/controllers/"; Desc="控制器"},
    @{Local="routes/guest-service.js"; Remote="$RemotePath/routes/"; Desc="路由配置"},
    @{Local="package.json"; Remote="$RemotePath/"; Desc="依赖配置"}
)

foreach ($file in $files) {
    Write-Host "  - 上传 $($file.Desc)..." -ForegroundColor Gray
    Invoke-Expression "$scpCmd $($file.Local) $SSHUser@${ServerIP}:$($file.Remote)"
}

# 上传模板文件
Write-Host "  - 上传Excel模板..." -ForegroundColor Gray
Invoke-Expression "$scpCmd -r public/templates $SSHUser@${ServerIP}:$RemotePath/public/"

# 上传数据库修复脚本
Write-Host "  - 上传数据库修复脚本..." -ForegroundColor Gray
Invoke-Expression "$scpCmd 修复云端数据库.js $SSHUser@${ServerIP}:$RemotePath/"

Write-Host "✅ 文件上传完成" -ForegroundColor Green
Write-Host ""

# 4. 安装依赖
Write-Host "4. 安装新依赖..." -ForegroundColor Blue
Invoke-Expression "$sshCmd 'cd $RemotePath && npm install session-file-store xlsx'"
Write-Host "✅ 依赖安装完成" -ForegroundColor Green
Write-Host ""

# 5. 创建目录
Write-Host "5. 创建必要目录..." -ForegroundColor Blue
Invoke-Expression "$sshCmd 'cd $RemotePath && mkdir -p sessions && chmod 755 sessions'"
Write-Host "✅ sessions目录已创建" -ForegroundColor Green
Write-Host ""

# 6. 修复数据库
Write-Host "6. 修复数据库..." -ForegroundColor Blue
Invoke-Expression "$sshCmd 'cd $RemotePath && node 修复云端数据库.js'"
Write-Host "✅ 数据库修复完成" -ForegroundColor Green
Write-Host ""

# 7. 重启应用
Write-Host "7. 重启应用..." -ForegroundColor Blue
Invoke-Expression "$sshCmd 'cd $RemotePath && pm2 start ecosystem.config.js --env production'"
Invoke-Expression "$sshCmd 'pm2 save'"
Write-Host "✅ 应用已重启" -ForegroundColor Green
Write-Host ""

# 8. 等待启动
Write-Host "8. 等待应用启动..." -ForegroundColor Blue
Start-Sleep -Seconds 8
Write-Host ""

# 9. 检查状态
Write-Host "9. 检查应用状态..." -ForegroundColor Blue
Invoke-Expression "$sshCmd 'pm2 list'"
Write-Host ""

Write-Host "========================================" -ForegroundColor Green
Write-Host "🎉 修复版本部署完成！" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "📋 修复内容总结:" -ForegroundColor Cyan
Write-Host "  ✅ Session持久性问题已修复"
Write-Host "  ✅ 二维码显示问题已解决"
Write-Host "  ✅ 数据库qr_codes表已创建"
Write-Host "  ✅ 添加了二维码缩略图预览功能"
Write-Host "  ✅ 实现了Excel批量导入房间功能"
Write-Host "  ✅ 提供了Excel模板文件下载"
Write-Host ""
Write-Host "🌐 访问地址:" -ForegroundColor Yellow
Write-Host "  管理后台: http://$ServerIP:3000/auth/login"
Write-Host "  房间管理: http://$ServerIP:3000/guest-service/rooms"
Write-Host ""
Write-Host "👤 默认管理员账户:" -ForegroundColor Yellow
Write-Host "  用户名: admin"
Write-Host "  密码: 123456"
Write-Host ""
Write-Host "🆕 新功能使用说明:" -ForegroundColor Cyan
Write-Host "  1. 二维码预览: 点击房间状态旁的二维码图标"
Write-Host "  2. 批量导入: 点击'批量导入'按钮上传Excel文件"
Write-Host "  3. 模板下载: 在批量导入对话框中下载模板"
Write-Host ""
Write-Host "📞 如有问题请检查PM2日志: pm2 logs" -ForegroundColor Gray
Write-Host "========================================" -ForegroundColor Green
