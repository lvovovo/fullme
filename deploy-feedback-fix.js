const { exec } = require('child_process');

console.log('🚀 Deploying feedback submission fix to the server...');

function runCommand(command, description) {
    return new Promise((resolve, reject) => {
        console.log(`\n[TASK] ${description}`);
        console.log(`   Executing: ${command}`);
        exec(command, { timeout: 30000 }, (error, stdout, stderr) => {
            if (error) {
                console.error(`❌ Error during "${description}":`, error.message);
                if (stderr) console.error('   Stderr:', stderr.trim());
                return reject(error);
            }
            if (stdout) console.log('   Stdout:', stdout.trim());
            if (stderr) console.warn('   Stderr:', stderr.trim());
            console.log(`✅ Task "${description}" completed successfully.`);
            resolve(stdout);
        });
    });
}

async function deployFix() {
    try {
        const remoteFilePath = '/root/feedback_new_complete/controllers/guestServiceController.js';
        
        // 1. Force delete the old file on the server to ensure a clean upload
        const deleteCommand = `ssh -i public/fullme-zhfumi-key.pem root@8.138.197.23 "rm -f ${remoteFilePath}"`;
        await runCommand(deleteCommand, 'Force delete old controller file on server');

        // 2. Upload the corrected guestServiceController.js file
        const localPath = 'controllers/guestServiceController.js';
        const scpCommand = `scp -i public/fullme-zhfumi-key.pem ${localPath} root@8.138.197.23:${remoteFilePath}`;
        await runCommand(scpCommand, 'Upload corrected guestServiceController.js file');

        // 3. Restart the application via PM2
        const sshCommand = `ssh -i public/fullme-zhfumi-key.pem root@8.138.197.23 "pm2 restart app"`;
        await runCommand(sshCommand, 'Restart the application on the server');

        console.log('\n🎉 Deployment complete! The feedback submission fix has been applied.');
        console.log('The application has been restarted. Please test the submission functionality now.');

    } catch (error) {
        console.error('\n\n🔥 Deployment failed. Please check the errors above.');
        process.exit(1); // Exit with error
    }
}

deployFix(); 