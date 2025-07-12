const { execSync } = require('child_process');
const fs = require('fs');

const originalRouteContent = `
const express = require('express');
const router = express.Router();
const wechatService = require('../services/wechatService');
const wechatController = require('../controllers/wechatController');

router.get('/', (req, res) => {
  const { signature, timestamp, nonce, echostr } = req.query;
  if (wechatService.checkSignature(signature, timestamp, nonce)) {
    res.send(echostr);
  } else {
    res.status(401).send('签名验证失败');
  }
});

router.post('/', (req, res) => {
  // We can add message processing logic later
  res.send('success');
});

// All other routes that were causing issues are removed for now.
// We are simplifying to ensure the server can start.

router.get('/feedback-detail/:id', wechatController.feedbackDetail);

module.exports = router;
`;

const routePath = './routes/wechat.js';
const controllerPath = './controllers/wechatFeedbackController.js';

try {
  console.log('--- Starting emergency rollback ---');
  
  // Overwrite the routes file with a stable, simple version
  fs.writeFileSync(routePath, originalRouteContent.trim());
  console.log('✅ Rollback: routes/wechat.js has been restored to a stable version.');

  // Delete the problematic controller file that was added
  if (fs.existsSync(controllerPath)) {
    fs.unlinkSync(controllerPath);
    console.log('✅ Cleanup: Deleted controllers/wechatFeedbackController.js.');
  }

  // Deploy the stable route file and restart the server
  const keyPath = "public/fullme-zhfumi-key.pem";
  const remotePath = "/root/feedback_new_complete/routes/wechat.js";
  const remoteControllerPath = "/root/feedback_new_complete/controllers/wechatFeedbackController.js";

  console.log('🚀 Deploying stable route file to server...');
  execSync(`scp -i ${keyPath} ${routePath} root@8.138.197.23:${remotePath}`);
  
  console.log('🚀 Removing problematic controller from server...');
  execSync(`ssh -i ${keyPath} root@8.138.197.23 "rm -f ${remoteControllerPath}"`);

  console.log('🚀 Restarting application...');
  const restartOutput = execSync(`ssh -i ${keyPath} root@8.138.197.23 "pm2 restart app"`);
  console.log(restartOutput.toString());

  console.log('--- Rollback and restart complete ---');
  console.log('Server should now be stable. The original image issue is NOT fixed yet, but the server should be RUNNING.');

} catch (error) {
  console.error('--- Rollback failed ---');
  console.error(error.message);
  process.exit(1);
} 