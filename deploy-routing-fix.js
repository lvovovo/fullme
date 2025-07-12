const { exec } = require('child_process');

console.log('🚀 Deploying routing fix to the server...');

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
        // 1. Upload the corrected routes/wechat.js file
        const localPath = 'routes/wechat.js';
        const remotePath = '/root/feedback_new_complete/routes/wechat.js';
        const scpCommand = `scp -i public/fullme-zhfumi-key.pem ${localPath} root@8.138.197.23:${remotePath}`;
        await runCommand(scpCommand, 'Upload corrected wechat.js route file');

        // 2. Restart the application via PM2
        const sshCommand = `ssh -i public/fullme-zhfumi-key.pem root@8.138.197.23 "pm2 restart app"`;
        await runCommand(sshCommand, 'Restart the application on the server');

        console.log('\n🎉 Deployment complete! The routing fix has been applied.');
        console.log('The application has been restarted. It should now be stable.');

    } catch (error) {
        console.error('\n\n🔥 Deployment failed. Please check the errors above.');
        process.exit(1); // Exit with error
    }
}

deployFix(); 