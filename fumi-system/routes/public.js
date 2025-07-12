const express = require('express');
const router = express.Router();
const guestServiceController = require('../controllers/guestServiceController');

// 公共反馈路由 - 不需要认证
router.get('/feedback/:roomId', guestServiceController.publicFeedback.showForm);
router.post('/feedback/:roomId', guestServiceController.publicFeedback.submitFeedback);

module.exports = router; 