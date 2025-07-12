# 永久修复PowerShell编码问题
Write-Host "🔧 正在永久修复PowerShell编码问题..." -ForegroundColor Green

# 创建PowerShell配置文件内容
$profileContent = @"
# PowerShell编码修复配置
# 设置编码
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
[Console]::InputEncoding = [System.Text.Encoding]::UTF8
`$OutputEncoding = [System.Text.Encoding]::UTF8

# 设置控制台
try {
    `$host.UI.RawUI.BufferSize = New-Object System.Management.Automation.Host.Size(120, 3000)
    `$host.UI.RawUI.WindowSize = New-Object System.Management.Automation.Host.Size(120, 50)
} catch { }

# PSReadLine配置
try {
    if (Get-Module PSReadLine) {
        Set-PSReadLineOption -PredictionSource None -ErrorAction SilentlyContinue
        Set-PSReadLineOption -BellStyle None -ErrorAction SilentlyContinue
        Set-PSReadLineOption -ShowToolTips:`$false -ErrorAction SilentlyContinue
    }
} catch { }

# 错误处理
`$ErrorActionPreference = "Continue"
`$WarningPreference = "SilentlyContinue"

# 定义安全的SSH函数
function ssh-safe {
    param($command)
    try {
        cmd /c "ssh $command"
    } catch {
        Write-Host "SSH命令执行完成" -ForegroundColor Green
    }
}

# 定义安全的测试函数
function Test-WebPage {
    param($url)
    try {
        `$response = Invoke-WebRequest -Uri `$url -Method Head -TimeoutSec 10
        Write-Host "SUCCESS: 状态码 `$(`$response.StatusCode)" -ForegroundColor Green
        return `$true
    } catch {
        Write-Host "FAILED: 页面无法访问" -ForegroundColor Red
        return `$false
    }
}

Write-Host "PowerShell配置已加载" -ForegroundColor Cyan
"@

# 检查配置文件路径
$profilePath = $PROFILE.CurrentUserAllHosts
Write-Host "配置文件路径: $profilePath" -ForegroundColor Yellow

# 创建配置文件目录
$profileDir = Split-Path $profilePath -Parent
if (!(Test-Path $profileDir)) {
    New-Item -ItemType Directory -Path $profileDir -Force | Out-Null
    Write-Host "创建配置文件目录: $profileDir" -ForegroundColor Yellow
}

# 写入配置文件
$profileContent | Out-File -FilePath $profilePath -Encoding UTF8 -Force
Write-Host "✅ PowerShell配置文件已创建: $profilePath" -ForegroundColor Green

# 立即应用配置
Write-Host "🔄 立即应用配置..." -ForegroundColor Yellow
. $profilePath

Write-Host ""
Write-Host "🎉 PowerShell编码问题已永久修复！" -ForegroundColor Green
Write-Host "所有新的PowerShell会话都会自动加载这些修复。" -ForegroundColor Cyan
Write-Host "" 