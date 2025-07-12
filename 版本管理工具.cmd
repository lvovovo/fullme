@echo off
chcp 65001 >nul
title 富米内部系统 - 版本管理工具

:MAIN_MENU
cls
echo.
echo ========================================
echo 🔧 富米内部系统 - 版本管理工具
echo ========================================
echo.
echo 📋 当前版本: v1.2.0-fixed
echo 📅 修复日期: 2025-07-02
echo.
echo 🛠️ 可用操作:
echo.
echo   1. 💾 创建完整备份
echo   2. 🏷️ 创建Git版本标签
echo   3. 🌿 创建Git稳定分支
echo   4. 📊 查看Git仓库状态
echo   5. 🚀 初始化Git仓库
echo   6. 🔄 紧急回滚到稳定版本
echo   7. 🔍 检查阿里云服务器状态
echo   8. 📋 查看版本管理指南
echo   9. ❌ 退出
echo.
set /p choice="请选择操作 (1-9): "

if "%choice%"=="1" goto CREATE_BACKUP
if "%choice%"=="2" goto CREATE_TAG
if "%choice%"=="3" goto CREATE_BRANCH
if "%choice%"=="4" goto GIT_STATUS
if "%choice%"=="5" goto INIT_GIT
if "%choice%"=="6" goto EMERGENCY_ROLLBACK
if "%choice%"=="7" goto CHECK_SERVER
if "%choice%"=="8" goto VIEW_GUIDE
if "%choice%"=="9" goto EXIT

echo ❌ 无效选择，请重新输入
pause
goto MAIN_MENU

:CREATE_BACKUP
cls
echo.
echo 💾 创建完整备份
echo ========================================
echo.
echo 📋 备份配置:
echo   版本名称: feedback_v1.2.0_fixed
echo   包含内容: 所有核心文件和配置
echo   创建压缩包: 是
echo.
set /p confirm="确认创建备份? (y/N): "
if /i not "%confirm%"=="y" goto MAIN_MENU

echo.
echo 🚀 开始创建备份...
powershell -ExecutionPolicy Bypass -File "创建版本备份.ps1"

if errorlevel 1 (
    echo.
    echo ❌ 备份创建失败
    pause
    goto MAIN_MENU
)

echo.
echo ✅ 备份创建完成！
echo.
echo 💡 备份文件位置: backups\feedback_v1.2.0_fixed_*
echo 💡 建议将备份文件保存到安全位置
echo.
pause
goto MAIN_MENU

:CREATE_TAG
cls
echo.
echo 🏷️ 创建Git版本标签
echo ========================================
echo.
set /p tag_name="请输入标签名称 (默认: v1.2.0-fixed): "
if "%tag_name%"=="" set tag_name=v1.2.0-fixed

set /p tag_message="请输入标签描述 (默认: 完整修复版本): "
if "%tag_message%"=="" set tag_message=完整修复版本 - 反馈系统所有问题已解决

echo.
echo 🚀 创建版本标签...
powershell -ExecutionPolicy Bypass -File "Git版本管理.ps1" -Action tag -TagName "%tag_name%" -CommitMessage "%tag_message%"

pause
goto MAIN_MENU

:CREATE_BRANCH
cls
echo.
echo 🌿 创建Git稳定分支
echo ========================================
echo.
set /p branch_name="请输入分支名称 (默认: stable-v1.2.0-fixed): "
if "%branch_name%"=="" set branch_name=stable-v1.2.0-fixed

echo.
echo 🚀 创建稳定分支...
powershell -ExecutionPolicy Bypass -File "Git版本管理.ps1" -Action branch -BranchName "%branch_name%"

pause
goto MAIN_MENU

:GIT_STATUS
cls
echo.
echo 📊 Git仓库状态
echo ========================================
echo.
powershell -ExecutionPolicy Bypass -File "Git版本管理.ps1" -Action status

pause
goto MAIN_MENU

:INIT_GIT
cls
echo.
echo 🚀 初始化Git仓库
echo ========================================
echo.
echo ⚠️ 这将初始化Git仓库并创建初始提交
echo.
set /p confirm="确认初始化Git仓库? (y/N): "
if /i not "%confirm%"=="y" goto MAIN_MENU

echo.
echo 🚀 初始化Git仓库...
powershell -ExecutionPolicy Bypass -File "Git版本管理.ps1" -Action init

pause
goto MAIN_MENU

:EMERGENCY_ROLLBACK
cls
echo.
echo 🚨 紧急回滚到稳定版本
echo ========================================
echo.
echo ⚠️ 警告: 这将回滚阿里云服务器到最后稳定版本
echo ⚠️ 当前运行的服务将被停止并替换
echo.
echo 📋 回滚信息:
echo   目标服务器: 8.138.197.23
echo   回滚版本: 最新稳定版本
echo   数据备份: 自动创建紧急备份
echo.
set /p confirm="确认执行紧急回滚? 请输入 'yes' 确认: "
if not "%confirm%"=="yes" (
    echo ❌ 回滚已取消
    pause
    goto MAIN_MENU
)

echo.
echo 🚨 开始紧急回滚...
powershell -ExecutionPolicy Bypass -File "紧急回滚.ps1"

pause
goto MAIN_MENU

:CHECK_SERVER
cls
echo.
echo 🔍 检查阿里云服务器状态
echo ========================================
echo.
echo 🚀 连接服务器检查状态...
powershell -ExecutionPolicy Bypass -File "检查阿里云状态.ps1"

pause
goto MAIN_MENU

:VIEW_GUIDE
cls
echo.
echo 📋 版本管理指南
echo ========================================
echo.
if exist "版本保存和回滚指南.md" (
    echo 📖 正在打开版本管理指南...
    start "" "版本保存和回滚指南.md"
    echo ✅ 指南文档已打开
) else (
    echo ❌ 指南文档不存在
)

echo.
echo 📚 相关文档:
echo   - 版本保存和回滚指南.md
echo   - 阿里云部署修复版.md
echo   - Git版本管理.ps1
echo   - 创建版本备份.ps1
echo   - 紧急回滚.ps1
echo.
pause
goto MAIN_MENU

:EXIT
cls
echo.
echo 👋 感谢使用富米内部系统版本管理工具
echo.
echo 📋 版本管理最佳实践提醒:
echo   ✅ 定期创建备份
echo   ✅ 重要更新前打标签
echo   ✅ 保持稳定分支更新
echo   ✅ 测试回滚流程
echo.
echo 🔗 相关链接:
echo   - 网站: http://8.138.197.23:3000
echo   - 管理后台: http://8.138.197.23:3000/auth/login
echo.
pause
exit /b 0
