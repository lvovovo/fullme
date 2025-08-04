const express = require('express');
const router = express.Router();
const { isAuthenticated } = require('../middleware/auth');
const BusinessController = require('../controllers/businessController');

// 所有业务路由都需要认证（继承富米系统登录）
router.use(isAuthenticated);

// 经营数据任务完成情况页面
router.get('/performance', BusinessController.showPerformance);

// API路由
router.get('/api/performance/summary', BusinessController.getPerformanceSummary);
router.get('/api/monthly-targets/:month', BusinessController.getMonthlyTargets);

module.exports = router;