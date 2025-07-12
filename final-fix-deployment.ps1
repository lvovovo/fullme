# Final Fix Deployment Script
# Run this file in your local PowerShell: .\final-fix-deployment.ps1

# Step 1: Upload the final fixed controller
Write-Host "--> Uploading final wechatController.js..."
scp -i ".\public\fullme-zhfumi-key.pem" ".\controllers\wechatController.js" root@8.138.197.23:/root/feedback_new_complete/controllers/wechatController.js
if ($LASTEXITCODE -ne 0) {
    Write-Host "ERROR: Controller upload failed."
    exit 1
}
Write-Host "OK: Controller uploaded."

# Step 2: Restore the original error template
Write-Host "--> Restoring original error.ejs..."
scp -i ".\public\fullme-zhfumi-key.pem" ".\views\error.ejs" root@8.138.197.23:/root/feedback_new_complete/views/error.ejs
if ($LASTEXITCODE -ne 0) {
    Write-Host "ERROR: Error template restore failed."
    exit 1
}
Write-Host "OK: Error template restored."

# Step 3: Restart the application
Write-Host "--> Restarting the application..."
ssh -i ".\public\fullme-zhfumi-key.pem" root@8.138.197.23 "pm2 restart app"
if ($LASTEXITCODE -ne 0) {
    Write-Host "ERROR: PM2 restart failed."
    exit 1
}

Write-Host "OK: Application restarted."
Write-Host ""
Write-Host "FINAL DEPLOYMENT COMPLETE! The issue should now be permanently resolved." 