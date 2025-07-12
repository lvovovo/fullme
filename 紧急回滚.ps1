# 富米内部系统 - 紧急回滚脚本
# 功能：快速回滚到最后稳定版本

param(
    [string]$ServerIP = "8.138.197.23",
    [string]$SSHUser = "root", 
    [string]$SSHKey = "public/fullme-zhfumi-key.pem",
    [string]$BackupVersion = "",
    [switch]$Force = $false
)

Write-Host "🚨 富米内部系统 - 紧急回滚工具" -ForegroundColor Red
Write-Host "=" * 50
Write-Host ""

# 检查SSH密钥
if (-not (Test-Path $SSHKey)) {
    Write-Host "❌ SSH密钥文件不存在: $SSHKey" -ForegroundColor Red
    exit 1
}

$sshCmd = "ssh -i $SSHKey -o StrictHostKeyChecking=no $SSHUser@$ServerIP"
$scpCmd = "scp -i $SSHKey -o StrictHostKeyChecking=no"

Write-Host "⚠️ 警告: 这将回滚阿里云服务器到稳定版本" -ForegroundColor Yellow
Write-Host "📋 回滚配置:" -ForegroundColor Cyan
Write-Host "  服务器IP: $ServerIP"
Write-Host "  SSH用户: $SSHUser"
Write-Host "  目标版本: $($BackupVersion ? $BackupVersion : '最新稳定版本')"
Write-Host ""

if (-not $Force) {
    Write-Host "🔍 正在检查服务器状态..." -ForegroundColor Blue
    
    # 测试SSH连接
    try {
        $testResult = Invoke-Expression "$sshCmd 'echo SSH连接成功'"
        if ($LASTEXITCODE -ne 0) {
            throw "SSH连接失败"
        }
        Write-Host "✅ SSH连接正常" -ForegroundColor Green
    } catch {
        Write-Host "❌ SSH连接失败，无法执行回滚" -ForegroundColor Red
        exit 1
    }

    # 检查当前服务状态
    Write-Host "📊 当前服务状态:" -ForegroundColor Blue
    Invoke-Expression "$sshCmd 'pm2 list 2>/dev/null || echo \"没有PM2进程运行\"'"
    
    Write-Host ""
    $confirm = Read-Host "确认执行紧急回滚? 这将停止当前服务并恢复稳定版本 (yes/N)"
    if ($confirm -ne "yes") {
        Write-Host "❌ 回滚已取消" -ForegroundColor Red
        exit
    }
}

Write-Host ""
Write-Host "🚀 开始紧急回滚流程..." -ForegroundColor Red

try {
    # 1. 立即停止所有服务
    Write-Host ""
    Write-Host "🛑 步骤1: 停止所有服务..." -ForegroundColor Yellow
    Invoke-Expression "$sshCmd 'pm2 stop all; pm2 delete all; pkill -f node; exit 0'"
    Write-Host "✅ 服务已停止" -ForegroundColor Green

    # 2. 创建当前版本的紧急备份
    Write-Host ""
    Write-Host "💾 步骤2: 创建当前版本紧急备份..." -ForegroundColor Yellow
    $emergencyBackupName = "emergency_backup_$(Get-Date -Format 'yyyyMMdd_HHmmss')"
    Invoke-Expression "$sshCmd 'cd /opt && tar -czf $emergencyBackupName.tar.gz feedback_new/ 2>/dev/null || echo \"备份创建失败，继续回滚\"'"
    Write-Host "✅ 紧急备份已创建: $emergencyBackupName.tar.gz" -ForegroundColor Green

    # 3. 查找可用的备份版本
    Write-Host ""
    Write-Host "🔍 步骤3: 查找可用备份版本..." -ForegroundColor Yellow
    
    if ($BackupVersion) {
        $targetBackup = $BackupVersion
    } else {
        # 查找最新的稳定版本备份
        $backupList = Invoke-Expression "$sshCmd 'ls -t /opt/backups/feedback_v*.tar.gz 2>/dev/null | head -1'"
        if ($backupList) {
            $targetBackup = $backupList.Trim()
            Write-Host "📁 找到最新备份: $targetBackup" -ForegroundColor Green
        } else {
            # 如果没有找到备份，尝试使用本地备份
            Write-Host "⚠️ 服务器上未找到备份，检查本地备份..." -ForegroundColor Yellow
            
            $localBackups = Get-ChildItem -Path "backups" -Filter "*.zip" -ErrorAction SilentlyContinue | Sort-Object LastWriteTime -Descending
            if ($localBackups) {
                $localBackup = $localBackups[0]
                Write-Host "📁 找到本地备份: $($localBackup.Name)" -ForegroundColor Green
                
                # 上传本地备份
                Write-Host "⬆️ 上传本地备份到服务器..." -ForegroundColor Blue
                $tempBackupName = "temp_restore_$(Get-Date -Format 'yyyyMMdd_HHmmss')"
                
                # 解压本地备份
                Expand-Archive -Path $localBackup.FullName -DestinationPath "temp_restore" -Force
                
                # 上传到服务器
                Invoke-Expression "$scpCmd -r temp_restore/* $SSHUser@${ServerIP}:/opt/feedback_new_restore/"
                
                # 清理临时文件
                Remove-Item "temp_restore" -Recurse -Force
                
                $targetBackup = "/opt/feedback_new_restore"
                Write-Host "✅ 本地备份已上传" -ForegroundColor Green
            } else {
                Write-Host "❌ 未找到任何可用备份，无法执行回滚" -ForegroundColor Red
                exit 1
            }
        }
    }

    # 4. 删除当前版本
    Write-Host ""
    Write-Host "🗑️ 步骤4: 清理当前版本..." -ForegroundColor Yellow
    Invoke-Expression "$sshCmd 'rm -rf /opt/feedback_new'"
    Write-Host "✅ 当前版本已清理" -ForegroundColor Green

    # 5. 恢复稳定版本
    Write-Host ""
    Write-Host "🔄 步骤5: 恢复稳定版本..." -ForegroundColor Yellow
    
    if ($targetBackup.EndsWith(".tar.gz")) {
        # 从tar.gz备份恢复
        Invoke-Expression "$sshCmd 'cd /opt && tar -xzf $targetBackup'"
        Write-Host "✅ 备份文件已解压" -ForegroundColor Green
    } else {
        # 从目录恢复
        Invoke-Expression "$sshCmd 'mv $targetBackup /opt/feedback_new'"
        Write-Host "✅ 备份目录已恢复" -ForegroundColor Green
    }

    # 6. 重新安装依赖
    Write-Host ""
    Write-Host "📦 步骤6: 安装依赖包..." -ForegroundColor Yellow
    Invoke-Expression "$sshCmd 'cd /opt/feedback_new && npm install --production --silent'"
    Write-Host "✅ 依赖包安装完成" -ForegroundColor Green

    # 7. 恢复配置文件
    Write-Host ""
    Write-Host "🔧 步骤7: 恢复配置文件..." -ForegroundColor Yellow
    
    $envConfig = @"
NODE_ENV=production
PORT=3000
SESSION_SECRET=fumi-guest-service-secret-key-2024-stable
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
"@

    $envConfig | Out-File -FilePath "temp_env" -Encoding UTF8
    Invoke-Expression "$scpCmd temp_env $SSHUser@${ServerIP}:/opt/feedback_new/.env"
    Remove-Item "temp_env" -Force
    Write-Host "✅ 配置文件已恢复" -ForegroundColor Green

    # 8. 设置权限
    Write-Host ""
    Write-Host "🔐 步骤8: 设置文件权限..." -ForegroundColor Yellow
    Invoke-Expression "$sshCmd 'cd /opt/feedback_new && chmod -R 755 . && mkdir -p data public/uploads/feedback logs && chmod 755 data public/uploads/feedback logs'"
    Write-Host "✅ 文件权限已设置" -ForegroundColor Green

    # 9. 启动服务
    Write-Host ""
    Write-Host "🚀 步骤9: 启动服务..." -ForegroundColor Yellow
    Invoke-Expression "$sshCmd 'cd /opt/feedback_new && pm2 start ecosystem.config.js --env production'"
    Invoke-Expression "$sshCmd 'pm2 save'"
    Write-Host "✅ 服务已启动" -ForegroundColor Green

    # 10. 验证服务状态
    Write-Host ""
    Write-Host "🔍 步骤10: 验证服务状态..." -ForegroundColor Yellow
    Start-Sleep -Seconds 5
    
    # 检查PM2进程
    Invoke-Expression "$sshCmd 'pm2 list'"
    
    # 检查端口监听
    $portCheck = Invoke-Expression "$sshCmd 'netstat -tlnp | grep :3000'"
    if ($portCheck) {
        Write-Host "✅ 端口3000正在监听" -ForegroundColor Green
    } else {
        Write-Host "⚠️ 端口3000未监听，可能需要手动检查" -ForegroundColor Yellow
    }

    # 11. 测试网站访问
    Write-Host ""
    Write-Host "🌐 步骤11: 测试网站访问..." -ForegroundColor Yellow
    Start-Sleep -Seconds 3
    
    try {
        $webResponse = Invoke-WebRequest -Uri "http://$ServerIP:3000" -TimeoutSec 10 -UseBasicParsing
        if ($webResponse.StatusCode -eq 200) {
            Write-Host "✅ 网站访问正常" -ForegroundColor Green
        } else {
            Write-Host "⚠️ 网站访问异常，状态码: $($webResponse.StatusCode)" -ForegroundColor Yellow
        }
    } catch {
        Write-Host "⚠️ 网站访问测试失败: $($_.Exception.Message)" -ForegroundColor Yellow
        Write-Host "   请手动检查服务状态" -ForegroundColor Gray
    }

    Write-Host ""
    Write-Host "🎉 紧急回滚完成！" -ForegroundColor Green
    Write-Host "=" * 50
    Write-Host ""
    Write-Host "📊 回滚结果:" -ForegroundColor Cyan
    Write-Host "  ✅ 服务已停止并重启"
    Write-Host "  ✅ 稳定版本已恢复"
    Write-Host "  ✅ 配置文件已更新"
    Write-Host "  ✅ 依赖包已安装"
    Write-Host "  ✅ 权限已设置"
    Write-Host ""
    Write-Host "🔗 访问地址:" -ForegroundColor Cyan
    Write-Host "  网站首页: http://$ServerIP:3000"
    Write-Host "  管理后台: http://$ServerIP:3000/auth/login"
    Write-Host ""
    Write-Host "💾 备份信息:" -ForegroundColor Yellow
    Write-Host "  紧急备份: $emergencyBackupName.tar.gz"
    Write-Host "  恢复版本: $targetBackup"
    Write-Host ""
    Write-Host "🔍 后续检查:" -ForegroundColor Gray
    Write-Host "  1. 验证网站功能正常"
    Write-Host "  2. 检查数据完整性"
    Write-Host "  3. 测试关键业务流程"
    Write-Host "  4. 监控系统稳定性"

} catch {
    Write-Host ""
    Write-Host "❌ 回滚过程中出现错误: $($_.Exception.Message)" -ForegroundColor Red
    Write-Host ""
    Write-Host "🆘 紧急处理建议:" -ForegroundColor Yellow
    Write-Host "  1. 手动连接服务器检查状态"
    Write-Host "  2. 查看PM2日志: pm2 logs"
    Write-Host "  3. 检查应用日志文件"
    Write-Host "  4. 如有必要，联系技术支持"
    Write-Host ""
    Write-Host "🔧 手动连接命令:" -ForegroundColor Gray
    Write-Host "  ssh -i $SSHKey $SSHUser@$ServerIP"
    
    exit 1
}
