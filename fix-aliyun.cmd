@echo off
echo ======================================
echo 正在修复阿里云服务器...
echo ======================================

echo 1. 停止错误进程...
ssh -o StrictHostKeyChecking=no -i public/fullme-zhfumi-key.pem root@8.138.197.23 "pm2 delete all 2>/dev/null || true"

echo.
echo 2. 启动feedback系统...
ssh -o StrictHostKeyChecking=no -i public/fullme-zhfumi-key.pem root@8.138.197.23 "cd feedback_system && pm2 start app.js --name feedback"

echo.
echo 3. 检查服务状态...
ssh -o StrictHostKeyChecking=no -i public/fullme-zhfumi-key.pem root@8.138.197.23 "pm2 list"

echo.
echo 4. 检查端口监听...
ssh -o StrictHostKeyChecking=no -i public/fullme-zhfumi-key.pem root@8.138.197.23 "netstat -tlnp | grep :3000"

echo.
echo ======================================
echo 阿里云服务器修复完成！
echo 访问地址: http://8.138.197.23:3000
echo ======================================
pause 