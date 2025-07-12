@echo off
chcp 65001 >nul
ssh -o StrictHostKeyChecking=no -i public/fullme-zhfumi-key.pem root@8.138.197.23 "cd /root/feedback_new_complete && node check-qr-issue.js"
pause 