@echo off
chcp 65001 >nul
title 富米内部系统 - 阿里云修复版部署

echo.
echo ========================================
echo 🚀 富米内部系统 - 阿里云修复版部署
echo ========================================
echo.

echo 📋 部署信息:
echo   目标服务器: 8.138.197.23
echo   SSH用户: root
echo   项目路径: /opt/feedback_new
echo   端口: 3000
echo.

echo 🔧 本次修复内容:
echo   ✅ 反馈页面显示问题已修复
echo   ✅ 二维码生成功能已修复
echo   ✅ 反馈数据保存问题已修复
echo   ✅ 前端JavaScript错误已修复
echo   ✅ 数据库结构已完善
echo.

echo 💡 部署前检查:
echo   [1] SSH密钥文件存在
echo   [2] 网络连接正常
echo   [3] 服务器可访问
echo.

REM 检查SSH密钥文件
if not exist "public\fullme-zhfumi-key.pem" (
    echo ❌ SSH密钥文件不存在: public\fullme-zhfumi-key.pem
    echo 请确保SSH密钥文件在正确位置
    pause
    exit /b 1
)
echo ✅ SSH密钥文件检查通过

REM 检查PowerShell
where powershell >nul 2>&1
if errorlevel 1 (
    echo ❌ 未找到PowerShell，请安装PowerShell
    pause
    exit /b 1
)
echo ✅ PowerShell环境检查通过

echo.
set /p confirm="确认开始部署修复版本? (y/N): "
if /i not "%confirm%"=="y" (
    echo ❌ 部署已取消
    pause
    exit /b
)

echo.
echo 🚀 开始部署修复版本...
echo.

REM 执行PowerShell部署脚本
powershell -ExecutionPolicy Bypass -Command "& {
    Write-Host '🔗 连接阿里云服务器...' -ForegroundColor Blue
    
    $ServerIP = '8.138.197.23'
    $SSHUser = 'root'
    $SSHKey = 'public/fullme-zhfumi-key.pem'
    $RemotePath = '/opt/feedback_new'
    
    $sshCmd = \"ssh -i $SSHKey -o StrictHostKeyChecking=no $SSHUser@$ServerIP\"
    $scpCmd = \"scp -i $SSHKey -o StrictHostKeyChecking=no\"
    
    try {
        # 测试SSH连接
        Write-Host '🔍 测试SSH连接...' -ForegroundColor Cyan
        $testResult = Invoke-Expression \"$sshCmd 'echo SSH连接成功'\"
        if ($LASTEXITCODE -ne 0) {
            throw 'SSH连接失败'
        }
        Write-Host '✅ SSH连接正常' -ForegroundColor Green
        
        # 停止现有服务
        Write-Host '🛑 停止现有服务...' -ForegroundColor Yellow
        Invoke-Expression \"$sshCmd 'pm2 stop all; pm2 delete all; pkill -f node; exit 0'\"
        Write-Host '✅ 现有服务已停止' -ForegroundColor Green
        
        # 备份当前版本
        Write-Host '💾 备份当前版本...' -ForegroundColor Blue
        $backupDate = Get-Date -Format 'yyyyMMdd_HHmmss'
        Invoke-Expression \"$sshCmd 'mkdir -p /opt/backups'\"
        Invoke-Expression \"$sshCmd 'if [ -d $RemotePath ]; then cp -r $RemotePath /opt/backups/feedback_backup_$backupDate; fi'\"
        Write-Host '✅ 当前版本已备份' -ForegroundColor Green
        
        # 创建临时目录并复制核心文件
        Write-Host '📦 准备项目文件...' -ForegroundColor Blue
        $tempDir = 'temp_deploy_fixed'
        if (Test-Path $tempDir) { Remove-Item $tempDir -Recurse -Force }
        New-Item -ItemType Directory -Path $tempDir | Out-Null
        
        # 复制核心文件
        $coreFiles = @('app.js', 'package.json', 'package-lock.json', 'ecosystem.config.js', 'controllers', 'models', 'routes', 'views', 'public', 'middleware', 'services', 'config', 'data', 'sql')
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
        Write-Host '✅ 项目文件准备完成' -ForegroundColor Green
        
        # 清理现有项目并上传新文件
        Write-Host '🗑️ 清理服务器项目目录...' -ForegroundColor Yellow
        Invoke-Expression \"$sshCmd 'rm -rf $RemotePath'\"
        Invoke-Expression \"$sshCmd 'mkdir -p $RemotePath'\"
        
        Write-Host '⬆️ 上传项目文件...' -ForegroundColor Blue
        Invoke-Expression \"$scpCmd -r $tempDir/* $SSHUser@${ServerIP}:$RemotePath/\"
        if ($LASTEXITCODE -ne 0) {
            throw '文件上传失败'
        }
        Write-Host '✅ 项目文件上传完成' -ForegroundColor Green
        
        # 服务器端配置
        Write-Host '🔧 配置服务器环境...' -ForegroundColor Blue
        
        $serverScript = @\"
#!/bin/bash
set -e
cd $RemotePath

echo '📦 安装项目依赖...'
npm install --production --silent

echo '🔧 创建环境配置...'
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

# 微信功能开关
WECHAT_NOTIFICATION_ENABLED=true

# 微信模板消息ID配置
WECHAT_TEMPLATE_NEW_FEEDBACK=wBArlOcFWkvvdgYJVZworyFy4tylnLEyKfOBKjjNS1Q
WECHAT_TEMPLATE_PROGRESS_UPDATE=wBArlOcFWkvvdgYJVZworyFy4tylnLEyKfOBKjjNS1Q
WECHAT_TEMPLATE_COMPLETION=wBArlOcFWkvvdgYJVZworyFy4tylnLEyKfOBKjjNS1Q

# 微信管理员配置（可配置多个OpenID，用逗号分隔）
WECHAT_ADMIN_OPENIDS=opN8Q5wPFuAQeuqaPfykeMxhiGCo,opN8Q5_BzQt-7Muy-jtsUjpd-JSc
EOF

echo '📁 创建必要目录...'
mkdir -p data public/uploads/feedback logs

echo '🔐 设置文件权限...'
chmod 755 data public/uploads/feedback logs
if [ -f data/fumi.db ]; then chmod 644 data/fumi.db; fi

echo '🗄️ 恢复数据库...'
if [ -f /opt/backups/feedback_backup_$backupDate/data/fumi.db ]; then
    cp /opt/backups/feedback_backup_$backupDate/data/fumi.db data/fumi.db
    echo '✅ 数据库已恢复'
else
    echo 'ℹ️ 未找到备份数据库，将使用新数据库'
fi

echo '📂 恢复上传文件...'
if [ -d /opt/backups/feedback_backup_$backupDate/public/uploads ]; then
    cp -r /opt/backups/feedback_backup_$backupDate/public/uploads/* public/uploads/ 2>/dev/null || true
    echo '✅ 上传文件已恢复'
fi

echo '🔥 配置防火墙...'
firewall-cmd --permanent --add-port=3000/tcp 2>/dev/null || true
firewall-cmd --reload 2>/dev/null || true

echo '🚀 启动应用...'
pm2 start ecosystem.config.js --env production
pm2 save
pm2 startup

echo ''
echo '✅ 部署完成！'
echo '🌐 访问地址: http://$ServerIP:3000'
echo '👤 管理员账户: admin / 123456'
\"@
        
        # 上传并执行配置脚本
        $serverScript | Out-File -FilePath 'server-setup.sh' -Encoding UTF8
        Invoke-Expression \"$scpCmd server-setup.sh $SSHUser@${ServerIP}:$RemotePath/\"
        Invoke-Expression \"$sshCmd 'chmod +x $RemotePath/server-setup.sh && cd $RemotePath && ./server-setup.sh'\"
        
        # 清理临时文件
        Remove-Item $tempDir -Recurse -Force
        Remove-Item 'server-setup.sh' -Force
        
        Write-Host ''
        Write-Host '🎉 部署完成！' -ForegroundColor Green
        Write-Host '=' * 50
        Write-Host ''
        Write-Host '🌐 访问地址:' -ForegroundColor Cyan
        Write-Host '  网站首页: http://$ServerIP:3000'
        Write-Host '  管理后台: http://$ServerIP:3000/auth/login'
        Write-Host '  反馈管理: http://$ServerIP:3000/guest-service/feedback'
        Write-Host '  房间管理: http://$ServerIP:3000/guest-service/rooms'
        Write-Host ''
        Write-Host '👤 默认账户:' -ForegroundColor Cyan
        Write-Host '  用户名: admin 或 fumi'
        Write-Host '  密码: 123456'
        Write-Host ''
        Write-Host '📱 微信配置:' -ForegroundColor Cyan
        Write-Host '  接口地址: http://$ServerIP:3000/wechat'
        Write-Host ''
        
    } catch {
        Write-Host ''
        Write-Host '❌ 部署过程中出现错误:' -ForegroundColor Red
        Write-Host $_.Exception.Message -ForegroundColor Red
        exit 1
    }
}"

if errorlevel 1 (
    echo.
    echo ❌ 部署失败，请检查错误信息
    echo.
    echo 💡 常见问题解决方案:
    echo   1. 检查SSH密钥文件权限
    echo   2. 确认网络连接正常
    echo   3. 验证服务器状态
    echo   4. 检查防火墙设置
    echo.
    pause
    exit /b 1
)

echo.
echo 🔍 是否运行验证测试? (y/N): 
set /p verify=""
if /i "%verify%"=="y" (
    echo.
    echo 🧪 开始验证部署...
    if exist "部署后验证.js" (
        node "部署后验证.js"
    ) else (
        echo ⚠️ 验证脚本不存在，请手动验证功能
    )
)

echo.
echo 📱 微信公众号配置提醒:
echo   需要在微信公众号后台更新服务器地址:
echo   http://8.138.197.23:3000/wechat
echo.
echo 🎉 修复版本部署完成！
echo.
pause
