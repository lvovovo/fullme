const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');
const { isAuthenticated } = require('../middleware/auth');

// 仪表板页面
router.get('/', isAuthenticated, dashboardController.showDashboard);

// 获取统计数据 (API)
router.get('/api/stats', isAuthenticated, dashboardController.getStats);

// 获取最近活动 (API)
router.get('/api/recent-activity', isAuthenticated, dashboardController.getRecentActivity);

// 获取门店概览 (API)
router.get('/api/store-overview', isAuthenticated, dashboardController.getStoreOverview);

// 获取热门问题 (API)
router.get('/api/hot-issues', isAuthenticated, dashboardController.getHotIssues);

// 手动同步数据 (API)
router.post('/api/sync-data', isAuthenticated, dashboardController.syncDateData);

// 获取数据同步状态 (API)
router.get('/api/sync-status', isAuthenticated, dashboardController.getSyncStatus);

module.exports = router; 