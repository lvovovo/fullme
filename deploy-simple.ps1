# 阿里云项目部署脚本 - 简化版
Write-Host "🚀 开始阿里云项目部署流程" -ForegroundColor Green
Write-Host "=" * 50

# 获取阿里云连接信息
$ECS_IP = Read-Host "请输入阿里云ECS服务器IP地址"
$ECS_USER = Read-Host "请输入SSH用户名 (默认root)"
if ([string]::IsNullOrEmpty($ECS_USER)) { $ECS_USER = "root" }

$SSH_KEY = "fullme-zhfumi-key.pem"
$PROJECT_NAME = "feedback_new"
$REMOTE_PATH = "/opt/$PROJECT_NAME"

Write-Host ""
Write-Host "📋 部署配置信息:" -ForegroundColor Yellow
Write-Host "服务器地址: $ECS_IP"
Write-Host "SSH用户: $ECS_USER"
Write-Host "SSH密钥: $SSH_KEY"
Write-Host "远程路径: $REMOTE_PATH"
Write-Host ""

# 确认继续
$confirm = Read-Host "确认开始部署? (y/N)"
if ($confirm -ne "y" -and $confirm -ne "Y") {
    Write-Host "❌ 部署已取消" -ForegroundColor Red
    exit
}

Write-Host ""
Write-Host "🔗 测试SSH连接..." -ForegroundColor Blue

# SSH连接命令
$sshCmd = "ssh -i $SSH_KEY -o StrictHostKeyChecking=no $ECS_USER@$ECS_IP"

# 测试SSH连接
Write-Host "正在测试连接..."
$testResult = Invoke-Expression "$sshCmd 'echo Connected'"
if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ SSH连接失败" -ForegroundColor Red
    exit 1
}
Write-Host "✅ SSH连接成功" -ForegroundColor Green

Write-Host ""
Write-Host "🗑️ 清空服务器现有数据..." -ForegroundColor Yellow

# 停止现有进程
Invoke-Expression "$sshCmd 'pkill -f node'"
Invoke-Expression "$sshCmd 'pkill -f npm'"

# 清空项目目录
Invoke-Expression "$sshCmd 'rm -rf $REMOTE_PATH'"
Invoke-Expression "$sshCmd 'mkdir -p $REMOTE_PATH'"

Write-Host "✅ 服务器清理完成" -ForegroundColor Green

Write-Host ""
Write-Host "📦 准备项目文件..." -ForegroundColor Blue

# 创建部署包（排除不必要的文件）
if (Test-Path "deploy.tar.gz") { Remove-Item "deploy.tar.gz" }

# 创建一个简单的打包脚本
@"
tar --exclude='node_modules' --exclude='.git' --exclude='*.log' --exclude='*.pem' --exclude='deploy*.ps1' -czf deploy.tar.gz .
"@ | Out-File -FilePath "pack.sh" -Encoding ASCII

Write-Host "✅ 项目文件准备完成" -ForegroundColor Green

Write-Host ""
Write-Host "⬆️ 上传项目..." -ForegroundColor Blue

# 如果系统有tar命令，直接打包
if (Get-Command tar -ErrorAction SilentlyContinue) {
    tar --exclude='node_modules' --exclude='.git' --exclude='*.log' --exclude='*.pem' --exclude='deploy*.ps1' -czf deploy.tar.gz .
    scp -i $SSH_KEY -o StrictHostKeyChecking=no deploy.tar.gz "$ECS_USER@${ECS_IP}:$REMOTE_PATH/"
    Invoke-Expression "$sshCmd 'cd $REMOTE_PATH && tar -xzf deploy.tar.gz && rm deploy.tar.gz'"
} else {
    # 如果没有tar，使用scp直接传输重要文件
    $importantFiles = @("app.js", "package.json", "controllers", "routes", "views", "public", "models", "utils", "config", "middleware")
    foreach ($file in $importantFiles) {
        if (Test-Path $file) {
            Write-Host "上传 $file ..."
            scp -i $SSH_KEY -o StrictHostKeyChecking=no -r $file "$ECS_USER@${ECS_IP}:$REMOTE_PATH/"
        }
    }
}

Write-Host "✅ 项目上传完成" -ForegroundColor Green

Write-Host ""
Write-Host "🔧 配置服务器环境..." -ForegroundColor Blue

# 创建环境配置文件
@"
NODE_ENV=production
PORT=3000
SESSION_SECRET=fumi-guest-service-secret-key-2024
BASE_URL=http://$ECS_IP:3000
DB_TYPE=sqlite
WECHAT_APP_ID=wx87977770524c8d03
WECHAT_APP_SECRET=70d73693489452131628943278c02fa8
WECHAT_TOKEN=zhhyzs582
WECHAT_ADMIN_OPENIDS=opN8Q5wPFuAQeuqaPfykeMxhiGCo
WECHAT_TEMPLATE_NEW_FEEDBACK=XXouyrYizQG3L57gJYM44xx257tkhIIYCZo59M87f2o
"@ | Out-File -FilePath ".env.production" -Encoding ASCII

scp -i $SSH_KEY -o StrictHostKeyChecking=no .env.production "$ECS_USER@${ECS_IP}:$REMOTE_PATH/.env"

# 服务器配置和启动
Invoke-Expression "$sshCmd 'cd $REMOTE_PATH && npm install --production'"
Invoke-Expression "$sshCmd 'cd $REMOTE_PATH && mkdir -p database'"
Invoke-Expression "$sshCmd 'cd $REMOTE_PATH && nohup npm start > app.log 2>&1 &'"

Write-Host "✅ 应用配置完成" -ForegroundColor Green

# 清理临时文件
Remove-Item "pack.sh" -ErrorAction SilentlyContinue
Remove-Item ".env.production" -ErrorAction SilentlyContinue
Remove-Item "deploy.tar.gz" -ErrorAction SilentlyContinue

Write-Host ""
Write-Host "🎉 部署完成！" -ForegroundColor Green
Write-Host "=" * 50
Write-Host "🌐 应用访问地址: http://$ECS_IP:3000" -ForegroundColor Cyan
Write-Host "👤 管理员登录: admin / 123456" -ForegroundColor Cyan
Write-Host "📱 微信接口地址: http://$ECS_IP:3000/wechat" -ForegroundColor Cyan
Write-Host ""
Write-Host "📋 后续步骤："
Write-Host "1. 在微信公众号后台更新服务器地址"
Write-Host "2. 更新IP白名单"
Write-Host "3. 测试完整的微信工单流程" 