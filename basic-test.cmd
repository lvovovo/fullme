@echo off
echo === 测试反馈提交修复 ===
echo.

echo 1. 测试服务器连接...
ssh -o StrictHostKeyChecking=no -i public/fullme-zhfumi-key.pem root@8.138.197.23 "curl -s http://localhost:3000 | head -5"

echo.
echo 2. 测试反馈提交接口...
ssh -o StrictHostKeyChecking=no -i public/fullme-zhfumi-key.pem root@8.138.197.23 "curl -s -X POST http://localhost:3000/public/feedback/store-1/room-111 -d 'content=test&contact=test'"

echo.
echo 3. 检查PM2状态...
ssh -o StrictHostKeyChecking=no -i public/fullme-zhfumi-key.pem root@8.138.197.23 "pm2 status"

echo.
echo 4. 查看最新日志...
ssh -o StrictHostKeyChecking=no -i public/fullme-zhfumi-key.pem root@8.138.197.23 "pm2 logs app --lines 5"

echo.
echo === 测试完成 ===
echo 请手动访问: http://8.138.197.23:3000/public/feedback/store-1/room-111
pause 