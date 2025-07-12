@echo off
echo ========================================
echo 最终部署测试
echo ========================================

echo 1. 检查服务状态...
ssh -i public/fullme-zhfumi-key.pem root@8.138.197.23 "ps aux | grep node"

echo.
echo 2. 测试网站访问...
ssh -i public/fullme-zhfumi-key.pem root@8.138.197.23 "curl -s http://localhost:3000 | grep -i title"

echo.
echo 3. 测试登录功能...
ssh -i public/fullme-zhfumi-key.pem root@8.138.197.23 "curl -s -c test.txt -d 'username=admin&password=admin123' -X POST http://localhost:3000/auth/login"

echo.
echo 4. 测试dashboard访问...
ssh -i public/fullme-zhfumi-key.pem root@8.138.197.23 "curl -s -b test.txt http://localhost:3000/dashboard | grep -i dashboard"

echo.
echo ========================================
echo 测试完成！
echo 如果看到正常输出，说明部署成功
echo 访问地址: http://8.138.197.23:3000
echo 用户名: admin  密码: admin123
echo ========================================
pause 