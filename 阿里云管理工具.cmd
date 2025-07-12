@echo off
chcp 65001 >nul
title 阿里云开发环境管理
color 0B

:MENU
cls
echo.
echo    ███╗   ███╗ █████╗ ███╗   ██╗ █████╗  ██████╗ ███████╗██████╗ 
echo    ████╗ ████║██╔══██╗████╗  ██║██╔══██╗██╔════╝ ██╔════╝██╔══██╗
echo    ██╔████╔██║███████║██╔██╗ ██║███████║██║  ███╗█████╗  ██████╔╝
echo    ██║╚██╔╝██║██╔══██║██║╚██╗██║██╔══██║██║   ██║██╔══╝  ██╔══██╗
echo    ██║ ╚═╝ ██║██║  ██║██║ ╚████║██║  ██║╚██████╔╝███████╗██║  ██║
echo    ╚═╝     ╚═╝╚═╝  ╚═╝╚═╝  ╚═══╝╚═╝  ╚═╝ ╚═════╝ ╚══════╝╚═╝  ╚═╝
echo.
echo    🚀 阿里云开发环境管理工具 v1.0
echo    =============================================
echo    服务器: 8.138.197.23 | 状态: 已连接
echo    =============================================
echo.
echo    📋 请选择操作:
echo.
echo    1. 🔧 启动/修复服务
echo    2. 📊 查看服务状态  
echo    3. 🔄 重启服务
echo    4. 📱 连接服务器终端
echo    5. 🌐 检查网站访问
echo    6. 📋 查看服务日志
echo    7. 🔧 重新部署项目
echo    8. 📂 浏览项目文件
echo    9. ❌ 退出程序
echo.
set /p choice="请输入选择 (1-9): "

if "%choice%"=="1" goto START_SERVICE
if "%choice%"=="2" goto CHECK_STATUS
if "%choice%"=="3" goto RESTART_SERVICE
if "%choice%"=="4" goto CONNECT_SSH
if "%choice%"=="5" goto CHECK_WEBSITE
if "%choice%"=="6" goto VIEW_LOGS
if "%choice%"=="7" goto REDEPLOY
if "%choice%"=="8" goto BROWSE_FILES
if "%choice%"=="9" goto EXIT

echo 无效选择，请重新输入！
timeout /t 2 >nul
goto MENU

:START_SERVICE
echo.
echo 🔧 正在启动/修复服务...
echo ================================
ssh -o StrictHostKeyChecking=no -i public/fullme-zhfumi-key.pem root@8.138.197.23 "pm2 delete all 2>/dev/null || true && cd feedback_system && pm2 start app.js --name feedback"
echo.
echo ✅ 服务启动完成！
pause
goto MENU

:CHECK_STATUS
echo.
echo 📊 检查服务状态...
echo ================================
ssh -o StrictHostKeyChecking=no -i public/fullme-zhfumi-key.pem root@8.138.197.23 "echo '=== PM2进程状态 ===' && pm2 list && echo '' && echo '=== 端口监听状态 ===' && netstat -tlnp | grep :3000 && echo '' && echo '=== 系统资源 ===' && free -h"
echo.
pause
goto MENU

:RESTART_SERVICE
echo.
echo 🔄 重启服务...
echo ================================
ssh -o StrictHostKeyChecking=no -i public/fullme-zhfumi-key.pem root@8.138.197.23 "pm2 restart feedback"
echo.
echo ✅ 服务重启完成！
pause
goto MENU

:CONNECT_SSH
echo.
echo 📱 连接到服务器终端...
echo ================================
echo 💡 提示: 使用 'exit' 命令退出服务器连接
echo.
ssh -o StrictHostKeyChecking=no -i public/fullme-zhfumi-key.pem root@8.138.197.23
goto MENU

:CHECK_WEBSITE
echo.
echo 🌐 检查网站访问...
echo ================================
ssh -o StrictHostKeyChecking=no -i public/fullme-zhfumi-key.pem root@8.138.197.23 "curl -I http://localhost:3000"
echo.
echo 🌍 外部访问地址: http://8.138.197.23:3000
pause
goto MENU

:VIEW_LOGS
echo.
echo 📋 查看服务日志...
echo ================================
ssh -o StrictHostKeyChecking=no -i public/fullme-zhfumi-key.pem root@8.138.197.23 "pm2 logs feedback --lines 30"
echo.
pause
goto MENU

:REDEPLOY
echo.
echo 🔧 重新部署项目...
echo ================================
ssh -o StrictHostKeyChecking=no -i public/fullme-zhfumi-key.pem root@8.138.197.23 "cd feedback_system && git pull origin main 2>/dev/null || echo '未配置Git' && npm install && pm2 restart feedback"
echo.
echo ✅ 项目重新部署完成！
pause
goto MENU

:BROWSE_FILES
echo.
echo 📂 浏览项目文件...
echo ================================
ssh -o StrictHostKeyChecking=no -i public/fullme-zhfumi-key.pem root@8.138.197.23 "echo '=== 根目录 ===' && ls -la && echo '' && echo '=== feedback_system ===' && ls -la feedback_system/"
echo.
pause
goto MENU

:EXIT
echo.
echo 👋 感谢使用阿里云管理工具！
timeout /t 2 >nul
exit 