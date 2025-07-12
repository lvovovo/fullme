@echo off
echo === 重启反馈系统应用 ===
ssh -o StrictHostKeyChecking=no -i public/fullme-zhfumi-key.pem root@8.138.197.23 "cd /root/feedback_new_complete && pm2 restart app && pm2 status"
echo 重启完成！
pause 