@echo off
echo ========================================
echo 正在进行最终部署...
echo ========================================

echo 步骤1: 解压项目文件...
ssh -i public/fullme-zhfumi-key.pem root@8.138.197.23 "cd /root && tar -xzf feedback_new_deploy.tar.gz -C feedback_system"

echo.
echo 步骤2: 安装依赖...
ssh -i public/fullme-zhfumi-key.pem root@8.138.197.23 "cd feedback_system && npm install"

echo.
echo 步骤3: 创建目录...
ssh -i public/fullme-zhfumi-key.pem root@8.138.197.23 "cd feedback_system && mkdir -p public/uploads data logs"

echo.
echo 步骤4: 初始化数据库...
ssh -i public/fullme-zhfumi-key.pem root@8.138.197.23 "cd feedback_system && node database/init.js"

echo.
echo 步骤5: 启动服务...
ssh -i public/fullme-zhfumi-key.pem root@8.138.197.23 "cd feedback_system && pm2 start app.js --name feedback-final"

echo.
echo 步骤6: 检查服务状态...
ssh -i public/fullme-zhfumi-key.pem root@8.138.197.23 "pm2 list"

echo.
echo 步骤7: 测试网站...
ssh -i public/fullme-zhfumi-key.pem root@8.138.197.23 "curl -I http://localhost:3000"

echo.
echo ========================================
echo 部署完成！
echo 访问地址: http://8.138.197.23:3000
echo 用户名: admin
echo 密码: admin123
echo ========================================
pause 