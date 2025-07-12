Write-Host "Deploy Fixed Version to Aliyun" -ForegroundColor Green
Write-Host "=" * 50

$ServerIP = "8.138.197.23"
$SSHUser = "root"
$SSHKey = "public/fullme-zhfumi-key.pem"
$RemotePath = "/opt/feedback_new"

Write-Host "Config:" -ForegroundColor Cyan
Write-Host "  Server IP: $ServerIP"
Write-Host "  Remote Path: $RemotePath"
Write-Host ""

if (-not (Test-Path $SSHKey)) {
    Write-Host "SSH key file not found: $SSHKey" -ForegroundColor Red
    exit 1
}

$sshCmd = "ssh -i $SSHKey -o StrictHostKeyChecking=no $SSHUser@$ServerIP"
$scpCmd = "scp -i $SSHKey -o StrictHostKeyChecking=no"

Write-Host "Testing SSH connection..." -ForegroundColor Cyan
try {
    $testResult = Invoke-Expression "$sshCmd 'echo SSH connection successful'"
    if ($LASTEXITCODE -ne 0) {
        throw "SSH connection failed"
    }
    Write-Host "SSH connection OK" -ForegroundColor Green
} catch {
    Write-Host "SSH connection failed" -ForegroundColor Red
    exit 1
}

Write-Host "Stopping existing services..." -ForegroundColor Yellow
Invoke-Expression "$sshCmd 'pm2 stop all; pm2 delete all; pkill -f node; exit 0'"
Write-Host "Existing services stopped" -ForegroundColor Green

Write-Host "Backing up current version..." -ForegroundColor Blue
$backupDate = Get-Date -Format "yyyyMMdd_HHmmss"
Invoke-Expression "$sshCmd 'mkdir -p /opt/backups'"
Invoke-Expression "$sshCmd 'if [ -d $RemotePath ]; then cp -r $RemotePath /opt/backups/feedback_backup_$backupDate; fi'"
Write-Host "Current version backed up" -ForegroundColor Green

Write-Host "Preparing project files..." -ForegroundColor Blue
$tempDir = "temp_deploy_fixed"
if (Test-Path $tempDir) { 
    Remove-Item $tempDir -Recurse -Force 
}
New-Item -ItemType Directory -Path $tempDir | Out-Null

$coreFiles = @("app.js", "package.json", "package-lock.json", "ecosystem.config.js", "controllers", "models", "routes", "views", "public", "middleware", "services", "config", "data", "sql")
foreach ($file in $coreFiles) {
    if (Test-Path $file) {
        $destPath = Join-Path $tempDir $file
        if (Test-Path $file -PathType Container) {
            Copy-Item $file -Destination $destPath -Recurse -Force
        } else {
            Copy-Item $file -Destination $destPath -Force
        }
    }
}
Write-Host "Project files prepared" -ForegroundColor Green

Write-Host "Cleaning server directory..." -ForegroundColor Yellow
Invoke-Expression "$sshCmd 'rm -rf $RemotePath'"
Invoke-Expression "$sshCmd 'mkdir -p $RemotePath'"

Write-Host "Uploading project files..." -ForegroundColor Blue
Invoke-Expression "$scpCmd -r $tempDir/* $SSHUser@${ServerIP}:$RemotePath/"
if ($LASTEXITCODE -ne 0) {
    Write-Host "File upload failed" -ForegroundColor Red
    exit 1
}
Write-Host "Project files uploaded" -ForegroundColor Green

Write-Host "Configuring server environment..." -ForegroundColor Blue

$envContent = @"
NODE_ENV=production
PORT=3000
SESSION_SECRET=fumi-guest-service-secret-key-2024-fixed
BASE_URL=http://$ServerIP:3000
DB_TYPE=sqlite
WECHAT_APP_ID=wx87977770524c8d03
WECHAT_APP_SECRET=70d73693489452131628943278c02fa8
WECHAT_TOKEN=zhhyzs582
WECHAT_ENCODING_AES_KEY=C0IvbOaNK22lshQ1vOpxXnbeJZdCP00W1KEjDc4ziog
WECHAT_NOTIFICATION_ENABLED=true
WECHAT_TEMPLATE_NEW_FEEDBACK=wBArlOcFWkvvdgYJVZworyFy4tylnLEyKfOBKjjNS1Q
WECHAT_ADMIN_OPENIDS=opN8Q5wPFuAQeuqaPfykeMxhiGCo
"@

$envContent | Out-File -FilePath "temp_env" -Encoding UTF8
Invoke-Expression "$scpCmd temp_env $SSHUser@${ServerIP}:$RemotePath/.env"
Remove-Item "temp_env" -Force

Write-Host "Installing dependencies..." -ForegroundColor Blue
Invoke-Expression "$sshCmd 'cd $RemotePath && npm install --production --silent'"

Write-Host "Creating directories..." -ForegroundColor Blue
Invoke-Expression "$sshCmd 'cd $RemotePath && mkdir -p data public/uploads/feedback logs'"
Invoke-Expression "$sshCmd 'cd $RemotePath && chmod 755 data public/uploads/feedback logs'"

Write-Host "Restoring database..." -ForegroundColor Blue
Invoke-Expression "$sshCmd 'if [ -f /opt/backups/feedback_backup_$backupDate/data/fumi.db ]; then cp /opt/backups/feedback_backup_$backupDate/data/fumi.db $RemotePath/data/fumi.db; fi'"

Write-Host "Restoring upload files..." -ForegroundColor Blue
Invoke-Expression "$sshCmd 'if [ -d /opt/backups/feedback_backup_$backupDate/public/uploads ]; then cp -r /opt/backups/feedback_backup_$backupDate/public/uploads/* $RemotePath/public/uploads/ 2>/dev/null || true; fi'"

Write-Host "Server environment configured" -ForegroundColor Green

Write-Host "Starting application..." -ForegroundColor Blue
Invoke-Expression "$sshCmd 'cd $RemotePath && pm2 start ecosystem.config.js --env production'"
Invoke-Expression "$sshCmd 'pm2 save'"
Write-Host "Application started" -ForegroundColor Green

Remove-Item $tempDir -Recurse -Force

Write-Host ""
Write-Host "Deployment completed!" -ForegroundColor Green
Write-Host "=" * 50
Write-Host ""
Write-Host "Access URLs:" -ForegroundColor Cyan
Write-Host "  Website: http://$ServerIP:3000"
Write-Host "  Admin: http://$ServerIP:3000/auth/login"
Write-Host "  Feedback: http://$ServerIP:3000/guest-service/feedback"
Write-Host "  Rooms: http://$ServerIP:3000/guest-service/rooms"
Write-Host ""
Write-Host "Default Account:" -ForegroundColor Cyan
Write-Host "  Username: admin or fumi"
Write-Host "  Password: 123456"
Write-Host ""
Write-Host "WeChat API:" -ForegroundColor Cyan
Write-Host "  URL: http://$ServerIP:3000/wechat"
