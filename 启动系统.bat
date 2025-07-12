@echo off
echo 🚀 启动富米内部系统 + Localtunnel
echo =====================================

echo 📡 启动本地服务器...
start "富米服务器" cmd /k "cd /d %~dp0 && npm start"

echo ⏳ 等待服务器启动...
timeout /t 5 /nobreak >nul

echo 🌍 创建公网隧道...
start "Localtunnel" cmd /k "lt --port 3000 --subdomain fumi-service-2025"

echo.
echo ✅ 启动完成！
echo 📱 微信配置URL: https://fumi-service-2025.loca.lt/wechat
echo 🌐 系统访问地址: https://fumi-service-2025.loca.lt
echo.
echo ⚠️  请在微信公众号后台设置以上URL，这样就不用再担心IP变化了！
echo.
pause