@echo off
chcp 65001 >nul
echo ===========================================
echo        快速部署反馈详情页面功能
echo ===========================================
echo.

echo 正在连接阿里云服务器并执行部署...
echo.

powershell -Command "Start-Process 'ssh' -ArgumentList 'fumi@8.138.197.23', 'cd /home/fumi/feedback_new && node deploy-fixed-dashboard.js' -Wait"

echo.
echo 重启应用...
powershell -Command "Start-Process 'ssh' -ArgumentList 'fumi@8.138.197.23', 'pm2 restart app' -Wait"

echo.
echo 检查应用状态...
powershell -Command "Start-Process 'ssh' -ArgumentList 'fumi@8.138.197.23', 'pm2 status' -Wait"

echo.
echo 🎉 部署完成！
echo.
echo 📋 测试链接：
echo http://8.138.197.23:3000/wechat/feedback-detail/701?openid=opN8Q5wPFuAQeuqaPfykeMxhiGCo
echo.

pause 