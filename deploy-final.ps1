# Final Fix Deployment Script
# Run this file in your local PowerShell: .\deploy-final.ps1

# Step 1: Upload the unified controller file
Write-Host "--> Uploading the fixed wechatController.js..."
scp -i ".\public\fullme-zhfumi-key.pem" ".\controllers\wechatController.js" root@8.138.197.23:/root/feedback_new_complete/controllers/wechatController.js

if ($LASTEXITCODE -ne 0) {
    Write-Host "ERROR: SCP upload failed. Please check the command and your network connection."
    exit 1
}

Write-Host "OK: File uploaded successfully."
Write-Host ""

# Step 2: Restart the application on the server via PM2
Write-Host "--> Restarting the application via PM2..."
ssh -i ".\public\fullme-zhfumi-key.pem" root@8.138.197.23 "pm2 restart app"

if ($LASTEXITCODE -ne 0) {
    Write-Host "ERROR: PM2 restart command failed. Please log in to the server and run 'pm2 restart app' manually."
    exit 1
}

Write-Host "OK: Application restarted successfully."
Write-Host ""
Write-Host "DEPLOYMENT COMPLETE! Please reload the WeChat work order detail page to verify the fix." 