const express = require('express');
const router = express.Router();
const guestServiceController = require('../controllers/guestServiceController');

// 固定网址格式：门店ID-房间号 (新格式)
router.get('/feedback/store-:storeId/room-:roomNumber', guestServiceController.showFeedbackFormFixed);
router.post('/feedback/store-:storeId/room-:roomNumber', guestServiceController.submitFeedbackFixed);

// 客人反馈页面（通过二维码访问 - 保持向后兼容）
router.get('/feedback/:qrcode', guestServiceController.showFeedbackForm);

// 提交反馈（包含文件上传 - 保持向后兼容）
router.post('/feedback/:qrcode', guestServiceController.submitFeedback);

// 刷新过期的二维码
router.post('/refresh-qr/:qrcode', guestServiceController.refreshQRCode);

module.exports = router;