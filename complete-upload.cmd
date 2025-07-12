@echo off
chcp 65001 >nul
echo 🚀 开始完整上传 financeController.js 到阿里云...

echo 📋 1. 编码本地文件...
powershell -Command "$content = Get-Content 'controllers\financeController.js' -Raw -Encoding UTF8; $bytes = [System.Text.Encoding]::UTF8.GetBytes($content); $base64 = [System.Convert]::ToBase64String($bytes); $base64 | Out-File -FilePath 'temp_controller_base64.txt' -Encoding ASCII"

echo 📤 2. 上传文件到服务器...
ssh -i "public\fullme-zhfumi-key.pem" -o StrictHostKeyChecking=no root@8.138.197.23 "cat > /tmp/controller_base64.txt" < temp_controller_base64.txt

echo 🔄 3. 在服务器上解码并替换文件...
ssh -i "public\fullme-zhfumi-key.pem" -o StrictHostKeyChecking=no root@8.138.197.23 "cd /opt/feedback_new && cp controllers/financeController.js controllers/financeController.js.backup-$(date +%%Y%%m%%d_%%H%%M%%S) && base64 -d /tmp/controller_base64.txt > controllers/financeController.js && echo 'File replaced successfully'"

echo 📊 4. 验证文件...
ssh -i "public\fullme-zhfumi-key.pem" -o StrictHostKeyChecking=no root@8.138.197.23 "cd /opt/feedback_new && echo 'Lines in file:' && wc -l controllers/financeController.js && echo 'Checking for batchDeleteCompanies:' && grep -c 'batchDeleteCompanies' controllers/financeController.js"

echo 🔄 5. 重启服务...
ssh -i "public\fullme-zhfumi-key.pem" -o StrictHostKeyChecking=no root@8.138.197.23 "cd /opt/feedback_new && pkill -f 'node.*app.js' || true && sleep 3 && nohup node app.js > app.log 2>&1 & && sleep 5 && echo 'Service status:' && ps aux | grep 'node.*app.js' | grep -v grep"

echo 🧪 6. 测试服务...
timeout /t 5 /nobreak >nul
curl -I http://8.138.197.23:3000/finance/companies --connect-timeout 10

echo ✅ 完整上传完成！
echo 🌐 请访问: http://8.138.197.23:3000/finance/companies
echo 🔐 登录: admin / 123456
echo 📋 现在应该可以看到批量删除功能了！

del temp_controller_base64.txt 2>nul
pause
