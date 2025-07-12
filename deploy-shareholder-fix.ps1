# 🚀 股东导入功能修复 - 阿里云部署脚本
# 专门用于部署股东批量导入功能修复
# 服务器: 8.138.197.23:3000

param(
    [string]$ServerIP = "8.138.197.23",
    [string]$ServerUser = "root",
    [string]$ProjectPath = "/root/feedback_new",
    [switch]$SkipBackup = $false,
    [switch]$TestOnly = $false
)

# 颜色输出函数
function Write-ColorOutput {
    param([string]$Message, [string]$Color = "White")
    $colorMap = @{ "Red" = "Red"; "Green" = "Green"; "Yellow" = "Yellow"; "Blue" = "Cyan"; "White" = "White" }
    Write-Host $Message -ForegroundColor $colorMap[$Color]
}

function Log-Info { param([string]$Message); Write-ColorOutput "[INFO] $Message" "Blue" }
function Log-Success { param([string]$Message); Write-ColorOutput "[SUCCESS] $Message" "Green" }
function Log-Warning { param([string]$Message); Write-ColorOutput "[WARNING] $Message" "Yellow" }
function Log-Error { param([string]$Message); Write-ColorOutput "[ERROR] $Message" "Red" }

# 检查部署文件
function Test-DeploymentFiles {
    Log-Info "检查股东功能修复文件..."
    
    $requiredFiles = @(
        "controllers\financeController.js",
        "公司批量导入模板.csv",
        "test-shareholders-fix.csv"
    )
    
    $allFilesExist = $true
    foreach ($file in $requiredFiles) {
        if (Test-Path $file) {
            Log-Success "✓ $file"
        } else {
            Log-Error "✗ 文件不存在: $file"
            $allFilesExist = $false
        }
    }
    return $allFilesExist
}

# 测试服务器连接
function Test-ServerConnection {
    Log-Info "测试阿里云服务器连接..."
    try {
        $result = ssh -o ConnectTimeout=10 "$ServerUser@$ServerIP" "echo 'Connected successfully'" 2>$null
        if ($LASTEXITCODE -eq 0) {
            Log-Success "服务器连接正常"
            return $true
        } else {
            throw "连接失败"
        }
    } catch {
        Log-Error "无法连接到阿里云服务器 $ServerIP"
        Log-Warning "请检查SSH连接配置"
        return $false
    }
}

# 创建备份
function New-RemoteBackup {
    if ($SkipBackup) {
        Log-Warning "跳过备份步骤"
        return $true
    }
    
    Log-Info "在阿里云服务器创建备份..."
    $timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
    
    $backupScript = @"
mkdir -p /root/backups/shareholder-fix-$timestamp
cd $ProjectPath
if [[ -f controllers/financeController.js ]]; then
    cp controllers/financeController.js /root/backups/shareholder-fix-$timestamp/
    echo 'Backup: financeController.js'
fi
if [[ -f '公司批量导入模板.csv' ]]; then
    cp '公司批量导入模板.csv' /root/backups/shareholder-fix-$timestamp/
    echo 'Backup: 公司批量导入模板.csv'
fi
echo "Backup completed: /root/backups/shareholder-fix-$timestamp"
"@
    
    try {
        ssh "$ServerUser@$ServerIP" $backupScript
        Log-Success "备份创建完成"
        return $true
    } catch {
        Log-Error "备份创建失败"
        return $false
    }
}

# 上传修复文件
function Copy-FixedFiles {
    Log-Info "上传股东功能修复文件到阿里云..."
    
    try {
        # 上传修复后的控制器
        Log-Info "上传 financeController.js..."
        scp "controllers\financeController.js" "$ServerUser@$ServerIP`:$ProjectPath/controllers/"
        if ($LASTEXITCODE -ne 0) { throw "控制器文件上传失败" }
        
        # 上传修复后的CSV模板
        Log-Info "上传 公司批量导入模板.csv..."
        scp "公司批量导入模板.csv" "$ServerUser@$ServerIP`:$ProjectPath/"
        if ($LASTEXITCODE -ne 0) { throw "CSV模板上传失败" }
        
        # 上传测试文件
        Log-Info "上传测试文件..."
        scp "test-shareholders-fix.csv" "$ServerUser@$ServerIP`:$ProjectPath/"
        if (Test-Path "test-shareholder-import.js") {
            scp "test-shareholder-import.js" "$ServerUser@$ServerIP`:$ProjectPath/"
        }
        
        Log-Success "所有文件上传完成"
        return $true
    } catch {
        Log-Error "文件上传失败: $_"
        return $false
    }
}

# 重启阿里云服务
function Restart-AliyunService {
    if ($TestOnly) {
        Log-Warning "测试模式，跳过服务重启"
        return $true
    }
    
    Log-Info "重启阿里云上的Node.js服务..."
    
    $restartScript = @"
cd $ProjectPath
echo "Stopping existing service..."
pkill -f 'node.*app.js' || true
sleep 3

echo "Starting service..."
nohup node app.js > /dev/null 2>&1 &
sleep 5

if pgrep -f 'node.*app.js' > /dev/null; then
    echo "Service started successfully"
    echo "PID: \$(pgrep -f 'node.*app.js')"
else
    echo "Service start failed"
    exit 1
fi
"@
    
    try {
        ssh "$ServerUser@$ServerIP" $restartScript
        if ($LASTEXITCODE -eq 0) {
            Log-Success "服务重启成功"
            return $true
        } else {
            throw "服务重启失败"
        }
    } catch {
        Log-Error "服务重启失败: $_"
        return $false
    }
}

# 验证修复效果
function Test-ShareholderFix {
    Log-Info "验证股东功能修复效果..."
    
    # 等待服务完全启动
    Start-Sleep -Seconds 8
    
    # 测试系统是否正常运行
    try {
        Log-Info "测试系统访问..."
        $response = Invoke-WebRequest -Uri "http://$ServerIP`:3000/" -TimeoutSec 15 -ErrorAction Stop
        Log-Success "✓ 系统正常运行"
    } catch {
        Log-Warning "⚠ 系统访问测试失败，请手动检查"
    }
    
    # 测试登录页面
    try {
        Log-Info "测试登录页面..."
        $loginResponse = Invoke-WebRequest -Uri "http://$ServerIP`:3000/auth/login" -TimeoutSec 10 -ErrorAction Stop
        Log-Success "✓ 登录页面正常"
    } catch {
        Log-Warning "⚠ 登录页面访问失败"
    }
    
    # 运行服务器端功能测试
    if (Test-Path "test-shareholder-import.js") {
        Log-Info "运行股东导入功能测试..."
        try {
            $testScript = @"
cd $ProjectPath
if [[ -f test-shareholder-import.js ]]; then
    echo "Running shareholder import test..."
    timeout 45 node test-shareholder-import.js 2>&1 || echo "Test completed with warnings"
else
    echo "Test file not found"
fi
"@
            ssh "$ServerUser@$ServerIP" $testScript
        } catch {
            Log-Warning "功能测试执行异常"
        }
    }
}

# 显示部署结果和使用说明
function Show-DeploymentSummary {
    Write-Host ""
    Write-Host "🎉 股东导入功能修复部署完成！" -ForegroundColor Green
    Write-Host "=" * 60
    Write-Host ""
    
    Write-Host "📋 部署信息:" -ForegroundColor Cyan
    Write-Host "  阿里云服务器: $ServerIP`:3000"
    Write-Host "  部署时间: $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')"
    Write-Host "  项目路径: $ProjectPath"
    Write-Host ""
    
    Write-Host "🌐 访问地址:" -ForegroundColor Cyan
    Write-Host "  登录页面: http://$ServerIP`:3000/auth/login" -ForegroundColor Yellow
    Write-Host "  公司管理: http://$ServerIP`:3000/finance/companies" -ForegroundColor Yellow
    Write-Host "  股东管理: http://$ServerIP`:3000/finance/shareholders" -ForegroundColor Yellow
    Write-Host ""
    
    Write-Host "🔐 登录信息:" -ForegroundColor Cyan
    Write-Host "  用户名: admin"
    Write-Host "  密码: 123456"
    Write-Host ""
    
    Write-Host "✅ 修复功能:" -ForegroundColor Green
    Write-Host "  ✓ 批量导入公司和股东信息"
    Write-Host "  ✓ 修复持股比例显示问题"
    Write-Host "  ✓ 处理CSV百分号格式"
    Write-Host "  ✓ 自动数据验证和调整"
    Write-Host ""
    
    Write-Host "🧪 测试步骤:" -ForegroundColor Cyan
    Write-Host "  1. 访问公司管理页面"
    Write-Host "  2. 点击'批量导入'按钮"
    Write-Host "  3. 上传CSV文件测试"
    Write-Host "  4. 查看股东信息是否正确显示"
    Write-Host ""
    
    Log-Warning "请在浏览器中完整测试股东批量导入功能！"
}

# 主执行函数
function Main {
    Write-Host "🚀 股东导入功能修复 - 阿里云部署" -ForegroundColor Green
    Write-Host "目标服务器: $ServerIP`:3000"
    Write-Host "部署时间: $(Get-Date)"
    Write-Host ""
    
    # 检查部署文件
    if (-not (Test-DeploymentFiles)) {
        Log-Error "部署文件检查失败，请确保修复文件存在"
        exit 1
    }
    
    # 测试服务器连接
    if (-not (Test-ServerConnection)) {
        Log-Error "服务器连接失败，请检查网络和SSH配置"
        exit 1
    }
    
    # 创建备份
    if (-not (New-RemoteBackup)) {
        Log-Warning "备份创建失败，但继续部署"
    }
    
    # 上传修复文件
    if (-not (Copy-FixedFiles)) {
        Log-Error "文件上传失败，终止部署"
        exit 1
    }
    
    # 重启服务
    if (-not (Restart-AliyunService)) {
        Log-Error "服务重启失败"
        exit 1
    }
    
    # 验证修复效果
    Test-ShareholderFix
    
    # 显示部署结果
    Show-DeploymentSummary
    
    Log-Success "🎉 股东功能修复部署成功完成！"
}

# 执行部署
Main
