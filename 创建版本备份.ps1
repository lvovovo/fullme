# 富米内部系统 - 版本备份脚本
# 功能：创建当前修复版本的完整备份

param(
    [string]$BackupName = "feedback_v1.2.0_fixed",
    [string]$BackupDir = "backups",
    [switch]$IncludeNodeModules = $false,
    [switch]$CreateZip = $true
)

Write-Host "💾 富米内部系统 - 版本备份工具" -ForegroundColor Green
Write-Host "=" * 50
Write-Host ""

$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$backupFullName = "${BackupName}_${timestamp}"
$backupPath = Join-Path $BackupDir $backupFullName

Write-Host "📋 备份配置:" -ForegroundColor Cyan
Write-Host "  备份名称: $backupFullName"
Write-Host "  备份目录: $backupPath"
Write-Host "  包含node_modules: $IncludeNodeModules"
Write-Host "  创建压缩包: $CreateZip"
Write-Host ""

# 确认备份
$confirm = Read-Host "确认开始备份? (y/N)"
if ($confirm -ne "y" -and $confirm -ne "Y") {
    Write-Host "❌ 备份已取消" -ForegroundColor Red
    exit
}

Write-Host ""
Write-Host "🚀 开始创建备份..." -ForegroundColor Blue

try {
    # 创建备份目录
    if (-not (Test-Path $BackupDir)) {
        New-Item -ItemType Directory -Path $BackupDir | Out-Null
        Write-Host "✅ 创建备份根目录: $BackupDir" -ForegroundColor Green
    }

    if (Test-Path $backupPath) {
        Remove-Item $backupPath -Recurse -Force
    }
    New-Item -ItemType Directory -Path $backupPath | Out-Null
    Write-Host "✅ 创建备份目录: $backupPath" -ForegroundColor Green

    # 定义要备份的核心文件和目录
    $coreItems = @(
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
        "sql",
        ".env"
    )

    # 定义要排除的文件模式
    $excludePatterns = @(
        "node_modules",
        ".git",
        "logs/*.log",
        "temp_*",
        "test-*.js",
        "check-*.js",
        "fix-*.js",
        "deploy-*.ps1",
        "*.pem",
        "backups"
    )

    Write-Host ""
    Write-Host "📁 复制核心文件..." -ForegroundColor Blue

    # 复制核心文件和目录
    foreach ($item in $coreItems) {
        if (Test-Path $item) {
            $destPath = Join-Path $backupPath $item
            
            if (Test-Path $item -PathType Container) {
                # 目录
                Copy-Item $item -Destination $destPath -Recurse -Force
                Write-Host "  ✅ 目录: $item" -ForegroundColor Gray
            } else {
                # 文件
                Copy-Item $item -Destination $destPath -Force
                Write-Host "  ✅ 文件: $item" -ForegroundColor Gray
            }
        } else {
            Write-Host "  ⚠️ 跳过不存在的项目: $item" -ForegroundColor Yellow
        }
    }

    # 可选：复制node_modules
    if ($IncludeNodeModules -and (Test-Path "node_modules")) {
        Write-Host ""
        Write-Host "📦 复制node_modules..." -ForegroundColor Blue
        Copy-Item "node_modules" -Destination (Join-Path $backupPath "node_modules") -Recurse -Force
        Write-Host "  ✅ node_modules已复制" -ForegroundColor Gray
    }

    # 清理不需要的文件
    Write-Host ""
    Write-Host "🧹 清理备份文件..." -ForegroundColor Blue
    
    # 删除日志文件
    $logFiles = Get-ChildItem -Path $backupPath -Recurse -Filter "*.log"
    foreach ($logFile in $logFiles) {
        Remove-Item $logFile.FullName -Force
        Write-Host "  🗑️ 删除日志: $($logFile.Name)" -ForegroundColor Gray
    }

    # 删除临时文件
    $tempFiles = Get-ChildItem -Path $backupPath -Recurse | Where-Object { $_.Name -like "temp_*" }
    foreach ($tempFile in $tempFiles) {
        Remove-Item $tempFile.FullName -Recurse -Force
        Write-Host "  🗑️ 删除临时文件: $($tempFile.Name)" -ForegroundColor Gray
    }

    # 创建版本信息文件
    Write-Host ""
    Write-Host "📝 创建版本信息..." -ForegroundColor Blue
    
    $versionInfo = @"
# 富米内部系统 - 版本信息

## 版本详情
- 版本号: v1.2.0-fixed
- 创建时间: $(Get-Date -Format "yyyy-MM-dd HH:mm:ss")
- 备份名称: $backupFullName
- 创建者: $env:USERNAME
- 计算机: $env:COMPUTERNAME

## 修复内容
1. ✅ 反馈页面显示问题 - 修复了模板变量传递问题
2. ✅ 二维码生成功能 - 修复了数据结构不匹配和前端JavaScript错误  
3. ✅ 反馈数据保存 - 重写了submitFeedbackFixed函数，确保数据正确保存
4. ✅ 前端JavaScript错误 - 修复了控制器返回格式问题
5. ✅ 数据库结构 - 完善了qr_codes表和相关索引

## 核心修复文件
- controllers/guestServiceController.js
- models/Room.js  
- models/Feedback.js
- views/guest-service/rooms.ejs
- sql/init.js

## 部署信息
- 目标服务器: 8.138.197.23:3000
- 数据库类型: SQLite
- Node.js版本要求: >= 14.0.0

## 回滚说明
如需回滚到此版本：
1. 解压备份文件到目标目录
2. 运行 npm install --production
3. 配置.env文件
4. 启动服务: pm2 start ecosystem.config.js --env production

## 验证步骤
1. 访问管理后台并登录
2. 检查反馈管理页面数据显示
3. 测试房间管理二维码生成
4. 测试反馈提交功能
"@

    $versionInfo | Out-File -FilePath (Join-Path $backupPath "VERSION_INFO.md") -Encoding UTF8
    Write-Host "  ✅ 版本信息文件已创建" -ForegroundColor Gray

    # 创建恢复脚本
    $restoreScript = @"
# 富米内部系统 - 版本恢复脚本
# 使用方法: .\restore.ps1

Write-Host "🔄 开始恢复 $backupFullName 版本..." -ForegroundColor Green

# 停止当前服务
Write-Host "🛑 停止当前服务..."
try { pm2 stop all } catch { Write-Host "PM2未运行或未安装" }

# 备份当前版本
Write-Host "💾 备份当前版本..."
if (Test-Path "../current_backup") { Remove-Item "../current_backup" -Recurse -Force }
Copy-Item ".." -Destination "../current_backup" -Recurse -Force

# 复制文件
Write-Host "📁 恢复文件..."
Copy-Item "./*" -Destination ".." -Recurse -Force

# 安装依赖
Write-Host "📦 安装依赖..."
Set-Location ".."
npm install --production

# 启动服务
Write-Host "🚀 启动服务..."
pm2 start ecosystem.config.js --env production

Write-Host "✅ 版本恢复完成！" -ForegroundColor Green
"@

    $restoreScript | Out-File -FilePath (Join-Path $backupPath "restore.ps1") -Encoding UTF8
    Write-Host "  ✅ 恢复脚本已创建" -ForegroundColor Gray

    # 计算备份大小
    $backupSize = (Get-ChildItem -Path $backupPath -Recurse | Measure-Object -Property Length -Sum).Sum
    $backupSizeMB = [math]::Round($backupSize / 1MB, 2)

    Write-Host ""
    Write-Host "📊 备份统计:" -ForegroundColor Cyan
    Write-Host "  备份大小: $backupSizeMB MB"
    Write-Host "  文件数量: $((Get-ChildItem -Path $backupPath -Recurse -File).Count)"
    Write-Host "  目录数量: $((Get-ChildItem -Path $backupPath -Recurse -Directory).Count)"

    # 创建压缩包
    if ($CreateZip) {
        Write-Host ""
        Write-Host "📦 创建压缩包..." -ForegroundColor Blue
        
        $zipPath = "$backupPath.zip"
        if (Test-Path $zipPath) {
            Remove-Item $zipPath -Force
        }
        
        Compress-Archive -Path $backupPath -DestinationPath $zipPath -CompressionLevel Optimal
        
        $zipSize = (Get-Item $zipPath).Length
        $zipSizeMB = [math]::Round($zipSize / 1MB, 2)
        
        Write-Host "  ✅ 压缩包已创建: $zipPath" -ForegroundColor Green
        Write-Host "  📊 压缩后大小: $zipSizeMB MB" -ForegroundColor Gray
        Write-Host "  📊 压缩率: $([math]::Round((1 - $zipSize / $backupSize) * 100, 1))%" -ForegroundColor Gray
    }

    Write-Host ""
    Write-Host "🎉 备份创建完成！" -ForegroundColor Green
    Write-Host "=" * 50
    Write-Host ""
    Write-Host "📁 备份位置:" -ForegroundColor Cyan
    Write-Host "  目录: $backupPath"
    if ($CreateZip) {
        Write-Host "  压缩包: $backupPath.zip"
    }
    Write-Host ""
    Write-Host "🔄 恢复方法:" -ForegroundColor Yellow
    Write-Host "  1. 解压备份文件到目标位置"
    Write-Host "  2. 运行备份目录中的 restore.ps1 脚本"
    Write-Host "  3. 或按照 VERSION_INFO.md 中的说明手动恢复"
    Write-Host ""
    Write-Host "💡 建议:" -ForegroundColor Gray
    Write-Host "  - 将备份文件保存到安全位置"
    Write-Host "  - 定期测试恢复流程"
    Write-Host "  - 保留多个版本的备份"

} catch {
    Write-Host ""
    Write-Host "❌ 备份过程中出现错误: $($_.Exception.Message)" -ForegroundColor Red
    Write-Host ""
    Write-Host "💡 可能的解决方案:" -ForegroundColor Yellow
    Write-Host "  1. 检查磁盘空间是否充足"
    Write-Host "  2. 确认文件权限正确"
    Write-Host "  3. 关闭可能占用文件的程序"
    Write-Host "  4. 以管理员身份运行脚本"
    
    # 清理失败的备份
    if (Test-Path $backupPath) {
        try {
            Remove-Item $backupPath -Recurse -Force
            Write-Host "  🧹 已清理失败的备份目录" -ForegroundColor Gray
        } catch {
            Write-Host "  ⚠️ 无法清理备份目录，请手动删除: $backupPath" -ForegroundColor Yellow
        }
    }
    
    exit 1
}
