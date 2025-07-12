@echo off
chcp 65001 >nul
echo ===========================================
echo        修复微信工单跳转404问题
echo ===========================================
echo.

echo 正在连接阿里云服务器执行修复...
echo.

echo 1. 在服务器上执行诊断和修复...
powershell -Command "Start-Process 'ssh' -ArgumentList 'fumi@8.138.197.23', 'cd /home/fumi/feedback_new && node fix-wechat-detail-page.js' -Wait"

echo.
echo 2. 重启应用...
powershell -Command "Start-Process 'ssh' -ArgumentList 'fumi@8.138.197.23', 'pm2 restart app' -Wait"

echo.
echo 3. 检查应用状态...
powershell -Command "Start-Process 'ssh' -ArgumentList 'fumi@8.138.197.23', 'pm2 status' -Wait"

echo.
echo 4. 运行微信跳转测试...
powershell -Command "Start-Process 'ssh' -ArgumentList 'fumi@8.138.197.23', 'cd /home/fumi/feedback_new && node test-wechat-jump.js' -Wait"

echo.
echo 🎉 修复完成！
echo.
echo 📋 验证步骤：
echo 1. 提交新的反馈（通过扫码或表单）
echo 2. 检查微信是否收到工单消息
echo 3. 点击微信工单消息
echo 4. 验证是否正确跳转到反馈详情页面
echo 5. 测试页面功能（接单、完成、关闭）
echo.
echo 🔗 直接测试URL：
echo http://8.138.197.23:3000/wechat/feedback-detail/703?openid=opN8Q5wPFuAQeuqaPfykeMxhiGCo
echo.

pause 