const express = require('express');
const router = express.Router();
const LuopanHotel = require('../models/LuopanHotel');
const LuopanRoomStats = require('../models/LuopanRoomStats');
const LuopanRevenueStats = require('../models/LuopanRevenueStats');
const { isAuthenticated } = require('../middleware/auth');
const LuopanController = require('../controllers/luopanController');
const MonthlyTargetsApiController = require('../controllers/api/monthlyTargetsApiController');

// 所有API路由都需要认证
router.use(isAuthenticated);

// 业绩汇总API
router.get('/performance/summary', async (req, res) => {
  try {
    const date = req.query.date || new Date().toISOString().split('T')[0];
    console.log(`📊 API请求: 获取业绩汇总 - ${date}`);

    // 引入数据同步服务
    const DashboardDataService = require('../services/DashboardDataService');
    const DataGapService = require('../services/DataGapService');
    
    const dashboardService = new DashboardDataService();
    const dataGapService = new DataGapService();

    // 检查当前日期是否有数据缺失
    const currentDate = new Date(date);
    const monthStart = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-01`;
    
    // 检测月初到当前日期的数据缺失
    const gaps = await dataGapService.detectDataGaps(monthStart, date);
    
    // 如果有数据缺失，先同步数据
    if (gaps.length > 0) {
      console.log(`🔄 发现 ${gaps.length} 个数据缺失，开始同步...`);
      await dataGapService.fillDataGaps(gaps);
    }

    // 获取所有酒店数据
    const [hotels, roomStats, revenueStats] = await Promise.all([
      LuopanHotel.findAll(),
      LuopanRoomStats.findByDate(date),
      LuopanRevenueStats.findByDate(date)
    ]);

    // 计算月度统计数据
    const monthlyStatsPromises = hotels.map(async (hotel) => {
      const hotelId = hotel.hotel_id;
      
      // 获取月度累计收入
      const monthlyRevenueSql = `
        SELECT SUM(total_revenue) as monthly_revenue,
               SUM(room_fee_revenue) as monthly_room_revenue,
               COUNT(*) as days_count
        FROM luopan_revenue_stats 
        WHERE hotel_id = ? 
        AND date >= ? AND date <= ?
      `;
      
      // 获取月度平均入住率
      const monthlyOccupancySql = `
        SELECT AVG(occupancy_rate) as monthly_avg_occupancy
        FROM luopan_room_stats 
        WHERE hotel_id = ? 
        AND date >= ? AND date <= ?
      `;
      
      const { query } = require('../config/database');
      const [monthlyRevenue, monthlyOccupancy] = await Promise.all([
        query(monthlyRevenueSql, [hotelId, monthStart, date]),
        query(monthlyOccupancySql, [hotelId, monthStart, date])
      ]);
      
      const revenueData = monthlyRevenue[0] || {};
      const occupancyData = monthlyOccupancy[0] || {};
      
      return {
        hotel_id: hotelId,
        monthly_revenue: parseFloat(revenueData.monthly_revenue) || 0,
        monthly_room_revenue: parseFloat(revenueData.monthly_room_revenue) || 0,
        monthly_avg_occupancy: parseFloat(occupancyData.monthly_avg_occupancy) || 0,
        days_count: parseInt(revenueData.days_count) || 0
      };
    });
    
    const monthlyStats = await Promise.all(monthlyStatsPromises);

    // 合并数据生成业绩报告
    const hotelPerformance = hotels.map(hotel => {
      const roomData = roomStats.find(r => r.hotel_id === hotel.hotel_id) || {};
      const revenueData = revenueStats.find(r => r.hotel_id === hotel.hotel_id) || {};
      const monthlyData = monthlyStats.find(m => m.hotel_id === hotel.hotel_id) || {};
      
      return {
        hotelId: hotel.hotel_id,
        hotelName: hotel.hotel_name,
        roomStats: {
          totalRooms: hotel.total_rooms || 0,
          rentRooms: roomData.rent_rooms || 0,
          occupancyRate: roomData.occupancy_rate || 0
        },
        revenue: {
          totalRevenue: revenueData.total_revenue || 0,
          roomFeeRevenue: revenueData.room_fee_revenue || 0,
          extraRevenue: revenueData.extra_revenue || 0,
          hourlyRoomRevenue: revenueData.hourly_room_revenue || 0
        },
        monthlyStats: {
          monthlyTotalRevenue: monthlyData.monthly_revenue || 0,
          monthlyRoomRevenue: monthlyData.monthly_room_revenue || 0,
          monthlyOccupancyRate: monthlyData.monthly_avg_occupancy || 0,
          totalDays: monthlyData.days_count || 0
        },
        dataSource: 'database'
      };
    });

    // 计算汇总统计
    const summary = {
      totalHotels: hotelPerformance.length,
      successCount: hotelPerformance.length,
      errorCount: 0,
      aggregated: {
        totalRooms: hotelPerformance.reduce((sum, hotel) => sum + hotel.roomStats.totalRooms, 0),
        totalRentRooms: hotelPerformance.reduce((sum, hotel) => sum + hotel.roomStats.rentRooms, 0),
        totalRevenue: hotelPerformance.reduce((sum, hotel) => sum + hotel.revenue.totalRevenue, 0),
        totalRoomFeeRevenue: hotelPerformance.reduce((sum, hotel) => sum + hotel.revenue.roomFeeRevenue, 0),
        avgOccupancyRate: hotelPerformance.length > 0 ? 
          hotelPerformance.reduce((sum, hotel) => sum + hotel.roomStats.occupancyRate, 0) / hotelPerformance.length : 0
      }
    };

    console.log(`✅ 业绩汇总生成成功: ${hotelPerformance.length}个酒店`);

    res.json({
      success: true,
      data: {
        date: date,
        hotels: hotelPerformance,
        summary: summary
      },
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('❌ 获取业绩汇总失败:', error);
    res.status(500).json({
      success: false,
      error: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

// 月度任务额API
router.get('/monthly-targets/:month', async (req, res) => {
  try {
    const month = req.params.month; // 格式: YYYY-MM
    console.log(`📊 API请求: 获取月度任务额 - ${month}`);

    // 这里返回模拟数据，因为还没有月度任务额的数据表
    // 实际项目中应该从数据库中获取
    const mockTargets = [
      { hotel_id: 'H001', hotel_name: '示例酒店1', target_amount: 500000 },
      { hotel_id: 'H002', hotel_name: '示例酒店2', target_amount: 300000 },
      { hotel_id: 'H003', hotel_name: '示例酒店3', target_amount: 800000 }
    ];

    console.log(`✅ 月度任务额获取成功: ${mockTargets.length}个酒店的任务额`);

    res.json({
      success: true,
      data: mockTargets,
      month: month,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('❌ 获取月度任务额失败:', error);
    res.status(500).json({
      success: false,
      error: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

// 房态图API
router.get('/room-status/all', LuopanController.getRoomStatusData);
router.get('/room-status', LuopanController.getRoomStatusData);

// 酒店列表API (用于月度任务管理)
router.get('/hotels', async (req, res) => {
  try {
    const hotels = await LuopanHotel.findAll();
    
    // 获取当前收入数据（简化版本，实际应该根据月份查询）
    const hotelStats = await LuopanRevenueStats.getLatestByHotel();
    
    const hotelsWithRevenue = hotels.map(hotel => {
      const stats = hotelStats.find(s => s.hotel_id === hotel.hotel_id) || {};
      return {
        hotel_id: hotel.hotel_id,
        hotel_name: hotel.hotel_name,
        total_rooms: hotel.total_rooms,
        current_revenue: stats.total_revenue || 0
      };
    });
    
    res.json({
      success: true,
      data: hotelsWithRevenue
    });
  } catch (error) {
    console.error('❌ 获取酒店列表失败:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// 月度任务额CRUD API
router.post('/monthly-targets', async (req, res) => {
  try {
    const { hotel_id, month, target_amount, note } = req.body;
    
    // 这里需要创建月度任务模型，暂时返回成功（模拟）
    // 实际项目中应该保存到数据库
    console.log('📊 保存月度任务额:', { hotel_id, month, target_amount, note });
    
    res.json({
      success: true,
      message: '月度任务额保存成功'
    });
  } catch (error) {
    console.error('❌ 保存月度任务额失败:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

router.delete('/monthly-targets/:hotelId/:month', async (req, res) => {
  try {
    const { hotelId, month } = req.params;
    
    // 这里需要删除月度任务，暂时返回成功（模拟）
    console.log('📊 删除月度任务额:', { hotelId, month });
    
    res.json({
      success: true,
      message: '月度任务额删除成功'
    });
  } catch (error) {
    console.error('❌ 删除月度任务额失败:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// ========================================
// 月度任务管理增强API路由
// ========================================

// RP计算相关
router.get('/luopan/rp/calculate', MonthlyTargetsApiController.calculateRP);
router.get('/luopan/rp/analysis', MonthlyTargetsApiController.getRPAnalysis);

// 批量补设相关
router.get('/luopan/monthly-targets/missing', MonthlyTargetsApiController.getMissingTargets);
router.post('/luopan/monthly-targets/batch-backfill-preview', MonthlyTargetsApiController.previewBatchBackfill);
router.post('/luopan/monthly-targets/batch-backfill', MonthlyTargetsApiController.executeBatchBackfill);
router.post('/luopan/monthly-targets/batch-update-rp', MonthlyTargetsApiController.batchUpdateRP);

// 配置管理
router.get('/luopan/seasonal-factors', MonthlyTargetsApiController.getSeasonalFactors);
router.put('/luopan/seasonal-factors', MonthlyTargetsApiController.updateSeasonalFactors);
router.get('/luopan/rp-benchmarks', MonthlyTargetsApiController.getRPBenchmarks);
router.put('/luopan/rp-benchmarks/:category', MonthlyTargetsApiController.updateRPBenchmark);

// 批量操作历史
router.get('/luopan/batch-operations', MonthlyTargetsApiController.getBatchOperations);
router.get('/luopan/batch-operations/:id/details', MonthlyTargetsApiController.getBatchOperationDetails);

module.exports = router;