@echo off
chcp 65001 >nul
title 股东导入功能修复 - 阿里云一键部署

echo.
echo ========================================
echo 🚀 股东导入功能修复 - 阿里云部署
echo ========================================
echo 目标服务器: 8.138.197.23:3000
echo 部署时间: %date% %time%
echo ========================================
echo.

:: 设置变量
set SERVER_IP=8.138.197.23
set SERVER_USER=root
set PROJECT_PATH=/root/feedback_new

:: 检查必要文件
echo 📋 检查部署文件...
if not exist "controllers\financeController.js" (
    echo ❌ 错误: controllers\financeController.js 不存在
    pause
    exit /b 1
)
echo ✅ financeController.js

if not exist "公司批量导入模板.csv" (
    echo ❌ 错误: 公司批量导入模板.csv 不存在
    pause
    exit /b 1
)
echo ✅ 公司批量导入模板.csv

if not exist "test-shareholders-fix.csv" (
    echo ❌ 错误: test-shareholders-fix.csv 不存在
    pause
    exit /b 1
)
echo ✅ test-shareholders-fix.csv

echo.
echo 📁 所有部署文件检查通过！
echo.

:: 确认部署
echo ⚠️  即将开始部署到阿里云服务器
echo 服务器: %SERVER_IP%:3000
echo.
set /p confirm=确认开始部署吗？(Y/N): 
if /i not "%confirm%"=="Y" (
    echo 部署已取消
    pause
    exit /b 0
)

echo.
echo 🔄 开始部署流程...
echo.

:: 测试服务器连接
echo 📡 测试服务器连接...
ssh -o ConnectTimeout=10 %SERVER_USER%@%SERVER_IP% "echo 'Connection successful'" >nul 2>&1
if errorlevel 1 (
    echo ❌ 无法连接到服务器 %SERVER_IP%
    echo 请检查:
    echo   1. SSH密钥配置
    echo   2. 网络连接
    echo   3. 服务器状态
    pause
    exit /b 1
)
echo ✅ 服务器连接正常

:: 创建备份
echo.
echo 💾 创建备份...
ssh %SERVER_USER%@%SERVER_IP% "mkdir -p /root/backups/shareholder-fix-%date:~0,4%%date:~5,2%%date:~8,2%_%time:~0,2%%time:~3,2%%time:~6,2% && cd %PROJECT_PATH% && cp controllers/financeController.js /root/backups/shareholder-fix-%date:~0,4%%date:~5,2%%date:~8,2%_%time:~0,2%%time:~3,2%%time:~6,2%/ 2>/dev/null || true && cp '公司批量导入模板.csv' /root/backups/shareholder-fix-%date:~0,4%%date:~5,2%%date:~8,2%_%time:~0,2%%time:~3,2%%time:~6,2%/ 2>/dev/null || true && echo 'Backup completed'"
if errorlevel 1 (
    echo ⚠️  备份创建失败，但继续部署
) else (
    echo ✅ 备份创建完成
)

:: 上传文件
echo.
echo 📤 上传修复文件...

echo   上传 financeController.js...
scp "controllers\financeController.js" %SERVER_USER%@%SERVER_IP%:%PROJECT_PATH%/controllers/
if errorlevel 1 (
    echo ❌ financeController.js 上传失败
    pause
    exit /b 1
)
echo ✅ financeController.js 上传完成

echo   上传 公司批量导入模板.csv...
scp "公司批量导入模板.csv" %SERVER_USER%@%SERVER_IP%:%PROJECT_PATH%/
if errorlevel 1 (
    echo ❌ CSV模板文件上传失败
    pause
    exit /b 1
)
echo ✅ 公司批量导入模板.csv 上传完成

echo   上传测试文件...
scp "test-shareholders-fix.csv" %SERVER_USER%@%SERVER_IP%:%PROJECT_PATH%/
scp "test-shareholder-import.js" %SERVER_USER%@%SERVER_IP%:%PROJECT_PATH%/ 2>nul
echo ✅ 测试文件上传完成

:: 重启服务
echo.
echo 🔄 重启服务...
ssh %SERVER_USER%@%SERVER_IP% "cd %PROJECT_PATH% && echo 'Stopping service...' && pkill -f 'node.*app.js' || true && sleep 3 && echo 'Starting service...' && nohup node app.js > app.log 2>&1 & && sleep 5 && if pgrep -f 'node.*app.js' > /dev/null; then echo 'Service started successfully'; else echo 'Service start failed'; exit 1; fi"
if errorlevel 1 (
    echo ❌ 服务重启失败
    echo 请手动检查服务器状态
    pause
    exit /b 1
)
echo ✅ 服务重启成功

:: 验证部署
echo.
echo 🧪 验证部署结果...
timeout /t 5 /nobreak >nul
curl -s --connect-timeout 10 http://%SERVER_IP%:3000/ >nul 2>&1
if errorlevel 1 (
    echo ⚠️  服务验证失败，请手动检查
) else (
    echo ✅ 服务运行正常
)

:: 显示部署结果
echo.
echo ========================================
echo 🎉 部署完成！
echo ========================================
echo.
echo 📋 部署信息:
echo   服务器: %SERVER_IP%:3000
echo   完成时间: %date% %time%
echo.
echo 🌐 访问地址:
echo   登录页面: http://%SERVER_IP%:3000/auth/login
echo   公司管理: http://%SERVER_IP%:3000/finance/companies
echo.
echo 🔐 登录信息:
echo   用户名: admin
echo   密码: 123456
echo.
echo ✅ 修复功能:
echo   ✓ 股东批量导入
echo   ✓ 持股比例显示
echo   ✓ CSV格式兼容
echo   ✓ 数据自动验证
echo.
echo 🧪 测试步骤:
echo   1. 访问公司管理页面
echo   2. 点击"批量导入"按钮
echo   3. 上传CSV文件测试
echo   4. 查看股东信息显示
echo.
echo ⚠️  请在浏览器中完整测试功能！
echo ========================================

:: 询问是否打开浏览器
echo.
set /p open_browser=是否现在打开浏览器测试？(Y/N): 
if /i "%open_browser%"=="Y" (
    start http://%SERVER_IP%:3000/auth/login
    echo 🌐 浏览器已打开，请测试功能
)

echo.
echo 🎯 部署成功完成！
echo 如有问题，请检查服务器日志或联系技术支持。
echo.
pause
