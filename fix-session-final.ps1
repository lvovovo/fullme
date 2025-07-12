Write-Host "Final Session Fix - Force Upload Correct Configuration" -ForegroundColor Green
Write-Host "=" * 60

$ServerIP = "8.138.197.23"
$SSHUser = "root"
$SSHKey = "public/fullme-zhfumi-key.pem"
$RemotePath = "/opt/feedback_new"

# Stop application
Write-Host "Stopping application..." -ForegroundColor Yellow
$sshCmd = "ssh -i $SSHKey -o StrictHostKeyChecking=no $SSHUser@$ServerIP"
Invoke-Expression "$sshCmd 'cd $RemotePath && pm2 stop all'"

# Force upload the correct app.js
Write-Host "Force uploading correct app.js..." -ForegroundColor Blue
$scpCmd = "scp -i $SSHKey -o StrictHostKeyChecking=no"
Invoke-Expression "$scpCmd app.js $SSHUser@${ServerIP}:$RemotePath/app.js"

# Verify the upload
Write-Host "Verifying FileStore configuration..." -ForegroundColor Cyan
$checkResult = Invoke-Expression "$sshCmd 'cd $RemotePath && grep -A 5 FileStore app.js'"
Write-Host "FileStore configuration:"
Write-Host $checkResult

# Restart application
Write-Host "Restarting application..." -ForegroundColor Blue
Invoke-Expression "$sshCmd 'cd $RemotePath && pm2 start app.js --name app'"

# Wait and check logs
Write-Host "Waiting for application to start..." -ForegroundColor Yellow
Start-Sleep -Seconds 8

Write-Host "Checking for MemoryStore warning..." -ForegroundColor Cyan
$logResult = Invoke-Expression "$sshCmd 'pm2 logs --lines 5 | grep -i memorystore || echo No MemoryStore warning found'"
Write-Host "Log check result:"
Write-Host $logResult

Write-Host ""
Write-Host "Session Fix Status:" -ForegroundColor Green
if ($logResult -match "MemoryStore") {
    Write-Host "  ❌ Still using MemoryStore - Configuration not applied" -ForegroundColor Red
} else {
    Write-Host "  ✅ FileStore configuration applied successfully" -ForegroundColor Green
}

Write-Host ""
Write-Host "Next Steps:" -ForegroundColor Yellow
Write-Host "  1. Test login and room management"
Write-Host "  2. Verify session persistence after operations"
Write-Host "  3. Check if users stay logged in"
