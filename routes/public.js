const express = require('express');
const router = express.Router();
const guestServiceController = require('../controllers/guestServiceController');

// 客人反馈页面（通过二维码访问）
router.get('/feedback/:qrcode', guestServiceController.showFeedbackForm);

// 提交反馈（包含文件上传）
router.post('/feedback/:qrcode', guestServiceController.submitFeedback);

module.exports = router; 