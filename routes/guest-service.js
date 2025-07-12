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

// 批量删除门店 (API)
router.post('/stores/batch-delete', isAuthenticated, guestServiceController.batchDeleteStores);

// ==================== 房间管理路由 ====================

// 房间列表页面
router.get('/rooms', isAuthenticated, guestServiceController.showRooms);

// 获取房间列表 (API)
router.get('/api/rooms', isAuthenticated, guestServiceController.getRooms);

// 添加房间 (API)
router.post('/rooms', isAuthenticated, guestServiceController.addRoom);

// 更新房间 (API)
router.put('/rooms/:id', isAuthenticated, guestServiceController.updateRoom);

// 删除房间 (API)
router.delete('/rooms/:id', isAuthenticated, guestServiceController.deleteRoom);

// 批量删除房间 (API)
router.post('/rooms/batch-delete', isAuthenticated, guestServiceController.batchDeleteRooms);

// 批量导入房间 (API)
router.post('/rooms/batch-import', isAuthenticated, guestServiceController.batchImportRooms);

// 生成房间二维码 (API)
router.get('/rooms/:id/qrcode', isAuthenticated, guestServiceController.generateRoomQR);

// 重新生成房间二维码 (API)
router.post('/rooms/:id/regenerate-qr', isAuthenticated, guestServiceController.regenerateRoomQR);

// 批量生成二维码 (API)
router.post('/rooms/batch-qrcode', isAuthenticated, guestServiceController.generateBatchQR);

// ==================== 反馈管理路由 ====================

// 反馈列表页面
router.get('/feedback', isAuthenticated, guestServiceController.showFeedback);

// 获取反馈详情 (API)
router.get('/feedback/:id', isAuthenticated, guestServiceController.getFeedbackDetail);

// 获取反馈详细信息 (API) - 专门为模态框使用
router.get('/feedback/:id/detail', isAuthenticated, guestServiceController.getFeedbackDetail);

// 删除单个反馈 (API)
router.delete('/feedback/:id', isAuthenticated, guestServiceController.deleteFeedback);

// 更新反馈状态 (API)
router.put('/feedback/:id/status', isAuthenticated, guestServiceController.updateFeedbackStatus);

// 批量更新反馈状态 (API)
router.post('/feedback/batch-status', isAuthenticated, guestServiceController.batchUpdateFeedbackStatus);

// 批量删除反馈 (API)
router.post('/feedback/batch-delete', isAuthenticated, guestServiceController.batchDeleteFeedback);

module.exports = router; 