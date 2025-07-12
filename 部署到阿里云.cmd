@echo off
chcp 65001 >nul
title 富米内部系统 - 阿里云部署修复版

echo.
echo ========================================
echo 🚀 富米内部系统 - 阿里云部署修复版
echo ========================================
echo.

echo 📋 部署信息:
echo   服务器IP: 8.138.197.23
echo   SSH用户: root
echo   项目路径: /opt/feedback_new
echo.

echo 🔧 修复内容:
echo   ✅ 反馈页面显示问题已修复
echo   ✅ 二维码生成功能已修复
echo   ✅ 反馈数据保存问题已修复
echo   ✅ 前端JavaScript错误已修复
echo   ✅ 数据库结构已完善
echo.

set /p confirm="确认开始部署? (y/N): "
if /i not "%confirm%"=="y" (
    echo ❌ 部署已取消
    pause
    exit /b
)

echo.
echo 🚀 开始部署...
echo.

REM 检查PowerShell
where powershell >nul 2>&1
if errorlevel 1 (
    echo ❌ 未找到PowerShell，请安装PowerShell
    pause
    exit /b 1
)

REM 执行PowerShell部署脚本
powershell -ExecutionPolicy Bypass -File "一键部署修复版.ps1"

if errorlevel 1 (
    echo.
    echo ❌ 部署失败，请检查错误信息
    echo.
    echo 💡 常见问题解决方案:
    echo   1. 检查SSH密钥文件是否存在
    echo   2. 确认网络连接正常
    echo   3. 验证服务器IP地址
    echo   4. 检查防火墙设置
    echo.
    pause
    exit /b 1
)

echo.
echo 🎉 部署完成！
echo.
echo 🔍 是否运行验证测试? (y/N): 
set /p verify=""
if /i "%verify%"=="y" (
    echo.
    echo 🧪 开始验证部署...
    node "部署后验证.js"
)

echo.
echo 📱 微信公众号配置提醒:
echo   需要在微信公众号后台更新服务器地址:
echo   http://8.138.197.23:3000/wechat
echo.

pause
