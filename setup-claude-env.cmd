@echo off
chcp 65001 >nul
echo Setting up Claude Code environment...
echo ================================

echo Setting environment variables...
set ANTHROPIC_AUTH_TOKEN=sk-Nj9PKU9CxXmtKk944yJLlzzyldkhVQg63weJXNAi01R2iWKD
set ANTHROPIC_BASE_URL=https://anyrouter.top

echo Environment variables set for current session!
echo.
echo Configuration:
echo - API Key: sk-Nj9PKU9CxXmtKk944yJLlzzyldkhVQg63weJXNAi01R2iWKD
echo - Base URL: https://anyrouter.top
echo.
echo Now you can run 'claude' command in this terminal!
echo.
pause
