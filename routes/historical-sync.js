/**
 * 历史数据同步路由
 */

const express = require('express');
const router = express.Router();
const HistoricalSyncController = require('../controllers/historicalSyncController');
const { isAuthenticated } = require('../middleware/auth');

// 所有路由都需要认证
router.use(isAuthenticated);

// 页面路由
router.get('/', HistoricalSyncController.showSyncPage);

// API路由
router.post('/start', HistoricalSyncController.startSync);
router.post('/stop', HistoricalSyncController.stopSync);
router.get('/progress', HistoricalSyncController.getProgress);
router.get('/history', HistoricalSyncController.getSyncHistory);
router.get('/statistics', HistoricalSyncController.getStatistics);
router.get('/logs', HistoricalSyncController.getSyncLogs);
router.post('/cleanup', HistoricalSyncController.cleanupData);
router.post('/test', HistoricalSyncController.testHotelSync);

module.exports = router;