Write-Host "🚀 开始上传修复文件到服务器..." -ForegroundColor Green

$serverIP = "8.138.197.23"
$username = "fumi"

# 使用scp上传文件
Write-Host "📄 上传反馈详情页面模板..." -ForegroundColor Yellow
try {
    scp "views\wechat\feedback-detail.ejs" "${username}@${serverIP}:/home/fumi/app/views/wechat/"
    Write-Host "✅ 页面模板上传成功" -ForegroundColor Green
} catch {
    Write-Host "❌ 页面模板上传失败: $_" -ForegroundColor Red
}

Write-Host "🛤️ 上传路由文件..." -ForegroundColor Yellow
try {
    scp "routes\wechat.js" "${username}@${serverIP}:/home/fumi/app/routes/"
    Write-Host "✅ 路由文件上传成功" -ForegroundColor Green
} catch {
    Write-Host "❌ 路由文件上传失败: $_" -ForegroundColor Red
}

Write-Host "🎮 上传控制器文件..." -ForegroundColor Yellow
try {
    scp "controllers\wechatController.js" "${username}@${serverIP}:/home/fumi/app/controllers/"
    Write-Host "✅ 控制器文件上传成功" -ForegroundColor Green
} catch {
    Write-Host "❌ 控制器文件上传失败: $_" -ForegroundColor Red
}

Write-Host "🔄 重启应用..." -ForegroundColor Yellow
try {
    ssh "${username}@${serverIP}" "cd /home/fumi/app && pm2 restart app"
    Write-Host "✅ 应用重启成功" -ForegroundColor Green
} catch {
    Write-Host "❌ 应用重启失败: $_" -ForegroundColor Red
}

Write-Host "⏳ 等待应用启动..." -ForegroundColor Yellow
Start-Sleep -Seconds 10

Write-Host "🧪 测试修复结果..." -ForegroundColor Yellow
try {
    $response = Invoke-WebRequest -Uri "http://${serverIP}:3000/wechat/feedback-detail/703?openid=test" -Method Head -ErrorAction Stop
    Write-Host "🎉 修复成功！状态码: $($response.StatusCode)" -ForegroundColor Green
    Write-Host "📋 测试链接: http://${serverIP}:3000/wechat/feedback-detail/703?openid=opN8Q5wPFuAQeuqaPfykeMxhiGCo" -ForegroundColor Cyan
} catch {
    Write-Host "⚠️ 测试失败: $_" -ForegroundColor Red
    Write-Host "请检查服务器日志: ssh ${username}@${serverIP} 'pm2 logs app --lines 10'" -ForegroundColor Yellow
}

Write-Host "✅ 修复完成！" -ForegroundColor Green 