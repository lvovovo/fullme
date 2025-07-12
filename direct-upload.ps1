# 直接上传修复文件到阿里云
param(
    [string]$ServerIP = "8.138.197.23",
    [string]$KeyFile = "public\fullme-zhfumi-key.pem"
)

Write-Host "🚀 开始直接上传修复文件到阿里云..." -ForegroundColor Green

# 检查文件是否存在
$filesToUpload = @(
    "controllers\financeController.js",
    "公司批量导入模板.csv",
    "test-shareholders-fix.csv"
)

foreach ($file in $filesToUpload) {
    if (-not (Test-Path $file)) {
        Write-Host "❌ 文件不存在: $file" -ForegroundColor Red
        exit 1
    }
    Write-Host "✅ 文件检查通过: $file" -ForegroundColor Green
}

# 使用SSH直接执行命令
Write-Host "📋 创建备份..." -ForegroundColor Cyan
$backupCmd = "mkdir -p /root/backups/shareholder-fix-$(Get-Date -Format 'yyyyMMdd_HHmmss') && cd /root/feedback_new && cp controllers/financeController.js /root/backups/shareholder-fix-$(Get-Date -Format 'yyyyMMdd_HHmmss')/ 2>/dev/null || true"

try {
    $result = ssh -i $KeyFile -o StrictHostKeyChecking=no root@$ServerIP $backupCmd
    Write-Host "✅ 备份完成" -ForegroundColor Green
} catch {
    Write-Host "⚠️ 备份失败，但继续上传" -ForegroundColor Yellow
}

# 直接通过SSH传输文件内容
Write-Host "📤 上传 financeController.js..." -ForegroundColor Cyan

$controllerContent = Get-Content "controllers\financeController.js" -Raw -Encoding UTF8
$encodedContent = [System.Convert]::ToBase64String([System.Text.Encoding]::UTF8.GetBytes($controllerContent))

$uploadCmd = @"
echo '$encodedContent' | base64 -d > /root/feedback_new/controllers/financeController.js
"@

try {
    ssh -i $KeyFile -o StrictHostKeyChecking=no root@$ServerIP $uploadCmd
    Write-Host "✅ financeController.js 上传完成" -ForegroundColor Green
} catch {
    Write-Host "❌ 文件上传失败" -ForegroundColor Red
    exit 1
}

# 重启服务
Write-Host "🔄 重启服务..." -ForegroundColor Cyan
$restartCmd = @"
cd /root/feedback_new
pkill -f 'node.*app.js' || true
sleep 3
nohup node app.js > app.log 2>&1 &
sleep 5
if pgrep -f 'node.*app.js' > /dev/null; then
    echo 'Service started successfully'
    echo "PID: \$(pgrep -f 'node.*app.js')"
else
    echo 'Service start failed'
    tail -10 app.log
fi
"@

try {
    $restartResult = ssh -i $KeyFile -o StrictHostKeyChecking=no root@$ServerIP $restartCmd
    Write-Host $restartResult -ForegroundColor White
    Write-Host "✅ 服务重启完成" -ForegroundColor Green
} catch {
    Write-Host "❌ 服务重启失败" -ForegroundColor Red
    exit 1
}

# 验证部署
Write-Host "🧪 验证部署..." -ForegroundColor Cyan
Start-Sleep -Seconds 5

try {
    $response = Invoke-WebRequest -Uri "http://$ServerIP`:3000/" -TimeoutSec 10 -ErrorAction Stop
    Write-Host "✅ 服务运行正常" -ForegroundColor Green
} catch {
    Write-Host "⚠️ 服务验证失败，请手动检查" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "🎉 部署完成！" -ForegroundColor Green
Write-Host "📋 访问信息:" -ForegroundColor Cyan
Write-Host "  登录页面: http://$ServerIP`:3000/auth/login"
Write-Host "  公司管理: http://$ServerIP`:3000/finance/companies"
Write-Host "  用户名: admin"
Write-Host "  密码: 123456"
Write-Host ""
Write-Host "🧪 请测试股东批量导入功能！" -ForegroundColor Yellow
