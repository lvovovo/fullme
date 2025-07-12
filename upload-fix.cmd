@echo off
echo === 上传修复文件 ===

echo 1. 上传修复后的页面文件...
scp -o StrictHostKeyChecking=no -i public/fullme-zhfumi-key.pem fixed-feedback-detail.ejs root@8.138.197.23:/root/feedback_new_complete/views/wechat/feedback-detail.ejs

echo.
echo 2. 重启应用...
ssh -o StrictHostKeyChecking=no -i public/fullme-zhfumi-key.pem root@8.138.197.23 "cd /root/feedback_new_complete && pm2 restart app"

echo.
echo 3. 测试修复结果...
ssh -o StrictHostKeyChecking=no -i public/fullme-zhfumi-key.pem root@8.138.197.23 "curl -s -w 'HTTP状态码: %%{http_code}' http://localhost:3000/wechat/feedback-detail/703?openid=test | tail -1"

echo.
echo === 修复完成 ===
echo 请访问: http://8.138.197.23:3000/wechat/feedback-detail/703?openid=test
pause 