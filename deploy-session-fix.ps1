Write-Host "Deploy Session Fix to Aliyun" -ForegroundColor Green
Write-Host "=" * 50

$ServerIP = "8.138.197.23"
$SSHUser = "root"
$SSHKey = "public/fullme-zhfumi-key.pem"
$RemotePath = "/opt/feedback_new"

Write-Host "Fix Content:" -ForegroundColor Cyan
Write-Host "  1. Change session storage from memory to file"
Write-Host "  2. Add session-file-store dependency"
Write-Host "  3. Optimize cookie configuration"
Write-Host "  4. Add rolling option to keep session active"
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

Write-Host "Stopping application..." -ForegroundColor Yellow
Invoke-Expression "$sshCmd 'cd $RemotePath && pm2 stop all'"
Write-Host "Application stopped" -ForegroundColor Green

Write-Host "Uploading fixed files..." -ForegroundColor Blue

# Upload fixed app.js
Invoke-Expression "$scpCmd app.js $SSHUser@${ServerIP}:$RemotePath/"
Write-Host "  app.js uploaded"

# Upload fixed package.json
Invoke-Expression "$scpCmd package.json $SSHUser@${ServerIP}:$RemotePath/"
Write-Host "  package.json uploaded"

Write-Host "Installing new dependencies..." -ForegroundColor Blue
Invoke-Expression "$sshCmd 'cd $RemotePath && npm install session-file-store'"
Write-Host "session-file-store dependency installed" -ForegroundColor Green

Write-Host "Creating sessions directory..." -ForegroundColor Blue
Invoke-Expression "$sshCmd 'cd $RemotePath && mkdir -p sessions && chmod 755 sessions'"
Write-Host "sessions directory created" -ForegroundColor Green

Write-Host "Restarting application..." -ForegroundColor Blue
Invoke-Expression "$sshCmd 'cd $RemotePath && pm2 start ecosystem.config.js --env production'"
Invoke-Expression "$sshCmd 'pm2 save'"
Write-Host "Application restarted" -ForegroundColor Green

Write-Host "Waiting for application to start..." -ForegroundColor Yellow
Start-Sleep -Seconds 5

Write-Host "Checking application status..." -ForegroundColor Cyan
Invoke-Expression "$sshCmd 'pm2 list'"

Write-Host ""
Write-Host "Session fix deployment completed!" -ForegroundColor Green
Write-Host "=" * 50
Write-Host ""
Write-Host "Fix Effects:" -ForegroundColor Cyan
Write-Host "  Session now uses file storage, won't be lost on process restart"
Write-Host "  Users won't be frequently asked to re-login"
Write-Host "  Submit operations won't cause session loss"
Write-Host "  Session stays active for 24 hours"
Write-Host ""
Write-Host "Test URLs:" -ForegroundColor Yellow
Write-Host "  Admin Panel: http://$ServerIP:3000/auth/login"
Write-Host "  Room Management: http://$ServerIP:3000/guest-service/rooms"
Write-Host ""
Write-Host "Verification Steps:" -ForegroundColor Gray
Write-Host "  1. Login to admin panel"
Write-Host "  2. Add or edit room information"
Write-Host "  3. Confirm no redirect to login page after submit"
Write-Host "  4. Switch between different pages, confirm login state maintained"
