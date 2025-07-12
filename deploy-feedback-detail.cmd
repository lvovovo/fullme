@echo off
chcp 65001 >nul
echo ===========================================
echo        部署反馈详情页面功能
echo ===========================================
echo.

echo 1. 上传反馈详情页面模板...
scp -i .ssh/aliyun_key views/wechat/feedback-detail.ejs fumi@8.138.197.23:/home/fumi/feedback_new/views/wechat/

echo.
echo 2. 上传部署脚本...
scp -i .ssh/aliyun_key deploy-feedback-detail.js fumi@8.138.197.23:/home/fumi/feedback_new/

echo.
echo 3. 在服务器上执行部署...
ssh -i .ssh/aliyun_key fumi@8.138.197.23 "cd /home/fumi/feedback_new && node deploy-feedback-detail.js"

echo.
echo 4. 重启应用...
ssh -i .ssh/aliyun_key fumi@8.138.197.23 "pm2 restart app"

echo.
echo 5. 检查应用状态...
ssh -i .ssh/aliyun_key fumi@8.138.197.23 "pm2 status"

echo.
echo 6. 测试反馈详情页面...
echo 测试URL: http://8.138.197.23:3000/wechat/feedback-detail/701?openid=opN8Q5wPFuAQeuqaPfykeMxhiGCo

echo.
echo 🎉 部署完成！
echo.
echo 📋 验证步骤：
echo 1. 访问测试URL验证页面显示
echo 2. 提交新反馈，检查微信工单点击跳转
echo 3. 测试页面功能（接单、完成）

pause 