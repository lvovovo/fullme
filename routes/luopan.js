const express = require('express');
const router = express.Router();
const { isAuthenticated } = require('../middleware/auth');
const LuopanController = require('../controllers/luopanController');
const BusinessController = require('../controllers/businessController');

// 所有罗盘路由都需要认证（继承富米系统登录）
router.use(isAuthenticated);

// 根路径重定向到仪表板（避免与静态文件冲突）
router.get('/', (req, res) => res.redirect('/luopan/dashboard'));
// 仪表板页面
router.get('/dashboard', LuopanController.showDashboard);

// 房态图页面
router.get('/room-status', LuopanController.showRoomStatus);

// 月度任务管理页面
router.get('/monthly-targets', LuopanController.showMonthlyTargets);


// 核心功能2：数据分析页面
router.get('/analytics', LuopanController.showAnalytics);

// 酒店详情页面
router.get('/hotel/:hotelId', LuopanController.showHotelDetail);

router.get('/api/analytics', LuopanController.getAnalyticsData);

// 房态图API端点
router.get('/api/room-status', LuopanController.getRoomStatusData);
router.get('/api/room-status/all', LuopanController.getRoomStatusData);

// 月度任务API端点
router.get('/api/monthly-targets/:month', BusinessController.getMonthlyTargets);
router.post('/api/monthly-targets', BusinessController.saveMonthlyTarget);
router.post('/api/monthly-targets/batch', BusinessController.batchSaveMonthlyTargets);
router.get('/api/monthly-targets/historical/:month', BusinessController.getHistoricalData);
router.get('/api/monthly-targets/performance/:month', BusinessController.getPerformanceData);
router.post('/api/monthly-targets/generate', BusinessController.generateByCoefficient);

// 获取酒店列表API
router.get('/api/hotels', async (req, res) => {
  try {
    const LuopanHotel = require('../models/LuopanHotel');
    const hotels = await LuopanHotel.findAll();
    res.json({
      success: true,
      data: hotels
    });
  } catch (error) {
    console.error('获取酒店列表失败:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

module.exports = router;