@echo off
chcp 65001 >nul
echo ===========================================
echo        修复反馈提交失败问题
echo ===========================================
echo.

echo 正在连接阿里云服务器执行修复...
echo.

echo 1. 在服务器上执行修复脚本...
powershell -Command "Start-Process 'ssh' -ArgumentList 'fumi@8.138.197.23', 'cd /home/fumi/feedback_new && node feedback-fix.js' -Wait"

echo.
echo 2. 重启应用...
powershell -Command "Start-Process 'ssh' -ArgumentList 'fumi@8.138.197.23', 'pm2 restart app' -Wait"

echo.
echo 3. 检查应用状态...
powershell -Command "Start-Process 'ssh' -ArgumentList 'fumi@8.138.197.23', 'pm2 status' -Wait"

echo.
echo 4. 运行测试...
powershell -Command "Start-Process 'ssh' -ArgumentList 'fumi@8.138.197.23', 'cd /home/fumi/feedback_new && node test-feedback-fixed.js' -Wait"

echo.
echo 🎉 修复完成！
echo.
echo 📋 测试步骤：
echo 1. 扫描二维码或访问反馈页面
echo 2. 填写反馈内容并提交
echo 3. 检查是否成功提交
echo 4. 查看微信是否收到工单通知
echo.

pause 