Write-Host "Deploy Feature Updates to Aliyun" -ForegroundColor Green
Write-Host "=" * 50

$ServerIP = "8.138.197.23"
$SSHUser = "root"
$SSHKey = "public/fullme-zhfumi-key.pem"
$RemotePath = "/opt/feedback_new"

Write-Host "Feature Updates:" -ForegroundColor Cyan
Write-Host "  1. Fixed QR code display issues"
Write-Host "  2. Added QR code thumbnail preview"
Write-Host "  3. Implemented batch room import via Excel"
Write-Host ""

$sshCmd = "ssh -i $SSHKey -o StrictHostKeyChecking=no $SSHUser@$ServerIP"
$scpCmd = "scp -i $SSHKey -o StrictHostKeyChecking=no"

Write-Host "Stopping application..." -ForegroundColor Yellow
Invoke-Expression "$sshCmd 'cd $RemotePath && pm2 stop all'"

Write-Host "Uploading updated files..." -ForegroundColor Blue

# Upload updated views
Invoke-Expression "$scpCmd views/guest-service/rooms.ejs $SSHUser@${ServerIP}:$RemotePath/views/guest-service/"
Write-Host "  rooms.ejs uploaded"

# Upload updated controller
Invoke-Expression "$scpCmd controllers/guestServiceController.js $SSHUser@${ServerIP}:$RemotePath/controllers/"
Write-Host "  guestServiceController.js uploaded"

# Upload updated routes
Invoke-Expression "$scpCmd routes/guest-service.js $SSHUser@${ServerIP}:$RemotePath/routes/"
Write-Host "  guest-service.js routes uploaded"

Write-Host "Restarting application..." -ForegroundColor Blue
Invoke-Expression "$sshCmd 'cd $RemotePath && pm2 start ecosystem.config.js --env production'"
Invoke-Expression "$sshCmd 'pm2 save'"

Write-Host "Waiting for application to start..." -ForegroundColor Yellow
Start-Sleep -Seconds 5

Write-Host "Checking application status..." -ForegroundColor Cyan
Invoke-Expression "$sshCmd 'pm2 list'"

Write-Host ""
Write-Host "Feature Updates Deployed Successfully!" -ForegroundColor Green
Write-Host "=" * 50
Write-Host ""
Write-Host "New Features:" -ForegroundColor Cyan
Write-Host "  QR Code Preview: Click the QR icon next to 'Generated' status"
Write-Host "  Batch Import: Click 'Batch Import' button to upload Excel files"
Write-Host "  Fixed Issues: QR codes now display properly in cloud environment"
Write-Host ""
Write-Host "Test URLs:" -ForegroundColor Yellow
Write-Host "  Room Management: http://$ServerIP:3000/guest-service/rooms"
Write-Host ""
Write-Host "Testing Steps:" -ForegroundColor Gray
Write-Host "  1. Login to admin panel"
Write-Host "  2. Go to Room Management"
Write-Host "  3. Test QR code preview by clicking QR icon"
Write-Host "  4. Test batch import with Excel file"
Write-Host "  5. Verify QR codes are generated for new rooms"
