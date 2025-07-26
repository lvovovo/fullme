Write-Host "🤖 设置Claude Code环境" -ForegroundColor Green
Write-Host "================================"

Write-Host "📋 设置环境变量..." -ForegroundColor Cyan

# 设置用户环境变量
[Environment]::SetEnvironmentVariable("ANTHROPIC_AUTH_TOKEN", "sk-Nj9PKU9CxXmtKk944yJLlzzyldkhVQg63weJXNAi01R2iWKD", "User")
[Environment]::SetEnvironmentVariable("ANTHROPIC_BASE_URL", "https://anyrouter.top", "User")

# 设置当前会话环境变量
$env:ANTHROPIC_AUTH_TOKEN = "sk-Nj9PKU9CxXmtKk944yJLlzzyldkhVQg63weJXNAi01R2iWKD"
$env:ANTHROPIC_BASE_URL = "https://anyrouter.top"

Write-Host "✅ 环境变量设置完成！" -ForegroundColor Green
Write-Host ""

Write-Host "📝 使用说明：" -ForegroundColor Yellow
Write-Host "1. 环境变量已设置，当前会话立即生效"
Write-Host "2. 在项目目录下运行: claude"
Write-Host "3. 选择主题并确认安全须知"
Write-Host "4. 使用默认Terminal配置"
Write-Host "5. 信任工作目录"
Write-Host ""

Write-Host "🌐 配置信息：" -ForegroundColor Cyan
Write-Host "- API密钥: sk-Nj9PKU9CxXmtKk944yJLlzzyldkhVQg63weJXNAi01R2iWKD"
Write-Host "- API地址: https://anyrouter.top"
Write-Host ""

Write-Host "🚀 现在可以运行 'claude' 命令了！" -ForegroundColor Green

# 验证环境变量
Write-Host "🔍 验证环境变量：" -ForegroundColor Magenta
Write-Host "ANTHROPIC_AUTH_TOKEN: $env:ANTHROPIC_AUTH_TOKEN"
Write-Host "ANTHROPIC_BASE_URL: $env:ANTHROPIC_BASE_URL"

Write-Host ""
Write-Host "按任意键继续..."
Read-Host
