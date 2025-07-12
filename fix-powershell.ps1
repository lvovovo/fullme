# PowerShell编码问题修复脚本
Write-Host "正在修复PowerShell编码问题..." -ForegroundColor Green

# 1. 设置编码
Write-Host "1. 设置编码..." -ForegroundColor Yellow
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
[Console]::InputEncoding = [System.Text.Encoding]::UTF8
$OutputEncoding = [System.Text.Encoding]::UTF8

# 2. 设置控制台缓冲区大小
Write-Host "2. 设置控制台缓冲区..." -ForegroundColor Yellow
try {
    $host.UI.RawUI.BufferSize = New-Object System.Management.Automation.Host.Size(120, 3000)
    $host.UI.RawUI.WindowSize = New-Object System.Management.Automation.Host.Size(120, 50)
} catch {
    Write-Host "缓冲区设置跳过（可能是ISE环境）" -ForegroundColor DarkYellow
}

# 3. 禁用PSReadLine（避免光标位置错误）
Write-Host "3. 配置PSReadLine..." -ForegroundColor Yellow
try {
    Remove-Module PSReadLine -Force -ErrorAction SilentlyContinue
    Import-Module PSReadLine -Force
    
    # 设置PSReadLine选项
    Set-PSReadLineOption -PredictionSource None
    Set-PSReadLineOption -HistorySearchCursorMovesToEnd
    Set-PSReadLineOption -ShowToolTips:$false
    Set-PSReadLineOption -BellStyle None
} catch {
    Write-Host "PSReadLine配置跳过" -ForegroundColor DarkYellow
}

# 4. 设置错误处理
Write-Host "4. 配置错误处理..." -ForegroundColor Yellow
$ErrorActionPreference = "SilentlyContinue"
$WarningPreference = "SilentlyContinue"

# 5. 清除屏幕
Clear-Host

Write-Host "✅ PowerShell编码问题修复完成！" -ForegroundColor Green
Write-Host ""
Write-Host "现在可以安全执行命令了。" -ForegroundColor Cyan 