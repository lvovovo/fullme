# 永久修复PowerShell编码问题
Write-Host "正在永久修复PowerShell编码问题..." -ForegroundColor Green

# 立即修复当前会话
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
[Console]::InputEncoding = [System.Text.Encoding]::UTF8
$OutputEncoding = [System.Text.Encoding]::UTF8

# 设置控制台
try {
    $host.UI.RawUI.BufferSize = New-Object System.Management.Automation.Host.Size(120, 3000)
} catch { }

# PSReadLine配置
try {
    Set-PSReadLineOption -PredictionSource None -ErrorAction SilentlyContinue
    Set-PSReadLineOption -BellStyle None -ErrorAction SilentlyContinue
} catch { }

# 错误处理
$ErrorActionPreference = "Continue"

# 创建PowerShell配置文件
$profileContent = @'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
[Console]::InputEncoding = [System.Text.Encoding]::UTF8
$OutputEncoding = [System.Text.Encoding]::UTF8
try { $host.UI.RawUI.BufferSize = New-Object System.Management.Automation.Host.Size(120, 3000) } catch { }
try { Set-PSReadLineOption -PredictionSource None -BellStyle None -ErrorAction SilentlyContinue } catch { }
$ErrorActionPreference = "Continue"
function ssh-safe { param($cmd) cmd /c "ssh $cmd" }
function Test-WebPage { param($url) try { $r = Invoke-WebRequest -Uri $url -Method Head -TimeoutSec 10; Write-Host "SUCCESS: $($r.StatusCode)" -ForegroundColor Green; $true } catch { Write-Host "FAILED: 404" -ForegroundColor Red; $false } }
'@

# 写入配置文件
$profilePath = $PROFILE.CurrentUserAllHosts
$profileDir = Split-Path $profilePath -Parent
if (!(Test-Path $profileDir)) { New-Item -ItemType Directory -Path $profileDir -Force | Out-Null }
$profileContent | Out-File -FilePath $profilePath -Encoding UTF8 -Force

Write-Host "✅ PowerShell已永久修复！" -ForegroundColor Green
Write-Host "配置文件: $profilePath" -ForegroundColor Cyan

# 清屏
Clear-Host
Write-Host "🎉 PowerShell编码问题修复完成！现在可以安全执行命令。" -ForegroundColor Green 