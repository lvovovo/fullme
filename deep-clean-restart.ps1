# FINAL DEEP CLEAN RESTART SCRIPT (STANDALONE ROUTE)
# This script will deploy the final fix, which uses a self-contained router file.

# Step 1: Upload all necessary files.
Write-Host "--> Uploading final application and standalone router..."
scp -i ".\public\fullme-zhfumi-key.pem" ".\app.js" root@8.138.197.23:/root/feedback_new_complete/app.js
scp -i ".\public\fullme-zhfumi-key.pem" ".\routes\wechat-standalone.js" root@8.138.197.23:/root/feedback_new_complete/routes/wechat-standalone.js
scp -i ".\public\fullme-zhfumi-key.pem" ".\ecosystem.config.js" root@8.138.197.23:/root/feedback_new_complete/ecosystem.config.js

# Step 2: Execute the deep clean restart on the server.
Write-Host "--> Executing final deep clean restart..."
ssh -i ".\public\fullme-zhfumi-key.pem" root@8.138.197.23 "
    echo '--> Stopping and deleting old app...';
    pm2 stop app || true;
    pm2 delete app || true;
    
    echo '--> Starting app with ecosystem file...';
    cd /root/feedback_new_complete && pm2 start ecosystem.config.js --env production;
    
    echo '--> Saving PM2 process list...';
    pm2 save || true;
    
    echo '--> Displaying final status...';
    pm2 list;
"

if ($LASTEXITCODE -ne 0) {
    Write-Host "ERROR: The final restart failed. Please check the output."
    exit 1
}

Write-Host ""
Write-Host "STANDALONE ROUTE DEPLOYMENT COMPLETE. This is the ultimate fix."
Write-Host "Please, reload the page. This must work." 