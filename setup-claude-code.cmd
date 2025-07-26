@echo off
echo 🤖 设置Claude Code环境
echo ================================

echo 📋 设置环境变量...
setx ANTHROPIC_AUTH_TOKEN "sk-Nj9PKU9CxXmtKk944yJLlzzyldkhVQg63weJXNAi01R2iWKD"
setx ANTHROPIC_BASE_URL "https://anyrouter.top"

echo ✅ 环境变量设置完成！
echo.
echo 📝 使用说明：
echo 1. 重启终端或命令提示符
echo 2. 在项目目录下运行: claude
echo 3. 选择主题并确认安全须知
echo 4. 使用默认Terminal配置
echo 5. 信任工作目录
echo.
echo 🌐 配置信息：
echo - API密钥: sk-Nj9PKU9CxXmtKk944yJLlzzyldkhVQg63weJXNAi01R2iWKD
echo - API地址: https://anyrouter.top
echo.
echo 💡 如果需要立即生效，请运行以下命令：
echo set ANTHROPIC_AUTH_TOKEN=sk-Nj9PKU9CxXmtKk944yJLlzzyldkhVQg63weJXNAi01R2iWKD
echo set ANTHROPIC_BASE_URL=https://anyrouter.top
echo.
pause
