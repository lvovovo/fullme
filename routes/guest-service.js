const express = require('express');
const router = express.Router();
const guestServiceController = require('../controllers/guestServiceController');
const { isAuthenticated } = require('../middleware/auth');

// ==================== 门店管理路由 ====================

// 门店列表页面
router.get('/stores', isAuthenticated, guestServiceController.showStores);

// 添加门店 (API)
router.post('/stores', isAuthenticated, guestServiceController.addStore);

// 更新门店 (API)
router.put('/stores/:id', isAuthenticated, guestServiceController.updateStore);

// 删除门店 (API)
router.delete('/stores/:id', isAuthenticated, guestServiceController.deleteStore);

// ==================== 房间管理路由 ====================

// 房间列表页面
router.get('/rooms', isAuthenticated, guestServiceController.showRooms);

// 添加房间 (API)
router.post('/rooms', isAuthenticated, guestServiceController.addRoom);

// 更新房间 (API)
router.put('/rooms/:id', isAuthenticated, guestServiceController.updateRoom);

// 删除房间 (API)
router.delete('/rooms/:id', isAuthenticated, guestServiceController.deleteRoom);

// 批量删除房间 (API)
router.post('/rooms/batch-delete', isAuthenticated, guestServiceController.batchDeleteRooms);

// 生成房间二维码 (API)
router.get('/rooms/:id/qrcode', isAuthenticated, guestServiceController.generateRoomQR);

// 批量生成二维码 (API)
router.post('/rooms/batch-qrcode', isAuthenticated, guestServiceController.generateBatchQR);

// ==================== 反馈管理路由 ====================

// 反馈列表页面
router.get('/feedback', isAuthenticated, guestServiceController.showFeedback);

// 获取反馈详情 (API)
router.get('/feedback/:id', isAuthenticated, guestServiceController.getFeedbackDetail);

// 更新反馈状态 (API)
router.put('/feedback/:id/status', isAuthenticated, guestServiceController.updateFeedbackStatus);

// 批量更新反馈状态 (API)
router.post('/feedback/batch-status', isAuthenticated, guestServiceController.batchUpdateFeedbackStatus);

// 批量删除反馈 (API)
router.post('/feedback/batch-delete', isAuthenticated, guestServiceController.batchDeleteFeedback);

module.exports = router; 