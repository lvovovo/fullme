const LuopanHotel = require('../models/LuopanHotel');
const LuopanRoomStats = require('../models/LuopanRoomStats');
const LuopanRevenueStats = require('../models/LuopanRevenueStats');
const LuopanAPIService = require('../services/LuopanAPIService');
const DashboardDataService = require('../services/DashboardDataService');

class LuopanController {
  // 显示罗盘系统仪表板
  static async showDashboard(req, res) {
    try {
      const dashboardService = new DashboardDataService();
      const dashboardResult = await dashboardService.getDashboardData();
      
      if (!dashboardResult.success) {
        throw new Error(dashboardResult.error);
      }

      const data = dashboardResult.data;
      
      res.render('luopan/dashboard', {
        title: '罗盘酒店管理系统',
        currentPage: 'luopan-dashboard',
        dashboardData: data,
        totalStats: {},
        hotelPerformance: [],
        monthlyTargets: data.monthlyTargets || [],
        summary: data.summary,
        user: res.locals.user,
        isAuthenticated: res.locals.isAuthenticated
      });
    } catch (error) {
      console.error('显示仪表板失败:', error);
      res.status(500).render('error', {
        title: '系统错误',
        message: '获取仪表板数据失败',
        error: error.message
      });
    }
  }


  // 显示数据分析页面（核心功能2）
  static async showAnalytics(req, res) {
    try {
      const hotels = await LuopanHotel.findAll();
      const days = parseInt(req.query.days) || 30;
      
      // 获取所有酒店的趋势数据
      const analyticsData = await Promise.all(
        hotels.map(async (hotel) => {
          const [occupancyTrend, revenueTrend] = await Promise.all([
            LuopanRoomStats.getOccupancyTrend(hotel.hotel_id, days),
            LuopanRevenueStats.getRevenueTrend(hotel.hotel_id, days)
          ]);

          return {
            hotelId: hotel.hotel_id,
            hotelName: hotel.hotel_name,
            totalRooms: hotel.total_rooms,
            occupancyTrend: occupancyTrend,
            revenueTrend: revenueTrend,
            avgOccupancy: occupancyTrend.length > 0 
              ? occupancyTrend.reduce((sum, day) => sum + day.occupancy_rate, 0) / occupancyTrend.length 
              : 0,
            totalRevenue: revenueTrend.reduce((sum, day) => sum + day.total_revenue, 0)
          };
        })
      );

      res.render('luopan/analytics', {
        title: '数据分析 - 罗盘酒店管理系统',
        currentPage: 'luopan-analytics',
        analyticsData: analyticsData,
        days: days,
        periodOptions: [7, 15, 30, 60, 90],
        user: res.locals.user,
        isAuthenticated: res.locals.isAuthenticated
      });
    } catch (error) {
      console.error('显示数据分析失败:', error);
      res.status(500).render('error', {
        title: '系统错误',
                message: '获取分析数据失败',
        error: error.message
      });
    }
  }

  // 显示房态图页面
  static async showRoomStatus(req, res) {
    try {
      res.render('luopan/room-status', {
        title: '房态图 - 罗盘酒店管理系统',
        currentPage: 'luopan-room-status',
        user: res.locals.user,
        isAuthenticated: res.locals.isAuthenticated
      });
    } catch (error) {
      console.error('显示房态图失败:', error);
      res.status(500).render('error', {
        title: '系统错误',
        message: '获取房态图页面失败',
        error: error.message
      });
    }
  }

  // 显示月度任务管理页面
  static async showMonthlyTargets(req, res) {
    try {
      console.log('=== showMonthlyTargets 开始执行 ===');
      console.log('用户信息:', res.locals.user);
      console.log('认证状态:', res.locals.isAuthenticated);
      
      const renderData = {
        title: '月度任务管理 - 罗盘酒店管理系统',
        currentPage: 'luopan-monthly-targets',
        user: res.locals.user,
        isAuthenticated: res.locals.isAuthenticated,
        pendingCount: 0
      };
      
      console.log('渲染数据:', renderData);
      console.log('准备渲染模板: luopan/monthly-targets');
      
      res.render('luopan/monthly-targets', renderData);
    } catch (error) {
      console.error('=== showMonthlyTargets 执行失败 ===');
      console.error('错误详情:', error);
      console.error('错误堆栈:', error.stack);
      res.status(500).render('error', {
        title: '系统错误',
        message: '获取月度任务管理页面失败',
        error: error.message
      });
    }
  }

  // 酒店详情页面
  static async showHotelDetail(req, res) {
    try {
      const hotelId = req.params.hotelId;
      const hotel = await LuopanHotel.findByHotelId(hotelId);
      
      if (!hotel) {
        return res.status(404).render('error', {
          title: '酒店未找到',
                    message: '指定的酒店不存在',
          error: `酒店ID: ${hotelId}`
        });
      }

      const days = parseInt(req.query.days) || 30;
      // 修复日期范围计算逻辑：
      // 问题：原来使用当前日期会包含今天的未完成数据，导致统计不准确
      // 解决：以昨天为结束日期，从昨天往前推指定天数，只统计已生效的完整日期
      // 例如：今天2025-08-07，查询7天 = 2025-08-06到2025-07-31，共7天完整数据
      const endDate = new Date();
      endDate.setDate(endDate.getDate() - 1); // 昨天作为结束日期
      const startDate = new Date(endDate);
      startDate.setDate(startDate.getDate() - (days - 1)); // 从昨天往前推指定天数

      const [roomStats, revenueStats, occupancyTrend, revenueTrend] = await Promise.all([
        LuopanRoomStats.findByHotelId(hotelId, startDate.toISOString().split('T')[0], endDate.toISOString().split('T')[0]),
        LuopanRevenueStats.findByHotelId(hotelId, startDate.toISOString().split('T')[0], endDate.toISOString().split('T')[0]),
        LuopanRoomStats.getOccupancyTrend(hotelId, days),
        LuopanRevenueStats.getRevenueTrend(hotelId, days)
      ]);

      const hotelDetail = {
        ...hotel,
        roomStats: roomStats,
        revenueStats: revenueStats,
        occupancyTrend: occupancyTrend,
        revenueTrend: revenueTrend,
        avgOccupancy: occupancyTrend.length > 0 
          ? occupancyTrend.reduce((sum, day) => sum + day.occupancy_rate, 0) / occupancyTrend.length 
          : 0,
        totalRevenue: revenueTrend.reduce((sum, day) => sum + day.total_revenue, 0)
      };

      res.render('luopan/hotel-detail', {
        title: `${hotel.hotel_name} - 酒店详情`,
                hotel: hotelDetail,
        days: days
      });
    } catch (error) {
      console.error('显示酒店详情失败:', error);
      res.status(500).render('error', {
        title: '系统错误',
                message: '获取酒店详情失败',
        error: error.message
      });
    }
  }


  // API: 获取分析数据
  static async getAnalyticsData(req, res) {
    try {
      const hotelId = req.query.hotelId;
      const days = parseInt(req.query.days) || 30;

      if (!hotelId) {
        return res.status(400).json({
          success: false,
          error: '酒店ID是必需的'
        });
      }

      const [occupancyTrend, revenueTrend] = await Promise.all([
        LuopanRoomStats.getOccupancyTrend(hotelId, days),
        LuopanRevenueStats.getRevenueTrend(hotelId, days)
      ]);

      res.json({
        success: true,
        data: {
          hotelId: hotelId,
          occupancyTrend: occupancyTrend,
          revenueTrend: revenueTrend,
          days: days
        }
      });
    } catch (error) {
      console.error('获取分析数据API失败:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }

  // API: 获取房态图数据
  static async getRoomStatusData(req, res) {
    try {
      const date = req.query.date || new Date().toISOString().split('T')[0];
      console.log(`🏠 API请求: 获取房态图数据 - ${date}`);

      // 获取所有酒店的房态数据（从数据库）
      const [hotels, roomStats, revenueStats] = await Promise.all([
        LuopanHotel.findAll(),
        LuopanRoomStats.findByDate(date),
        LuopanRevenueStats.findByDate(date)
      ]);

      // 合并数据生成房态图数据
      const roomStatusData = hotels.map(hotel => {
        const roomData = roomStats.find(r => r.hotel_id === hotel.hotel_id) || {};
        const revenueData = revenueStats.find(r => r.hotel_id === hotel.hotel_id) || {};
        
        const totalRooms = hotel.total_rooms || 0;
        const rentRooms = roomData.rent_rooms || 0;
        const occupancyRate = roomData.occupancy_rate || 0;
        const avgRoomRate = revenueData.avg_room_rate || 0;
        const roomFeeRevenue = revenueData.room_fee_revenue || 0;
        const totalRevenue = revenueData.total_revenue || 0;
        const availableRooms = totalRooms - rentRooms;

        // 生成房间状态统计（基于数据库数据的简化版本）
        const roomStatusStats = {
          预抵: Math.round(rentRooms * 0.05), // 简化计算，约5%预抵
          在住: rentRooms,
          预离: Math.round(rentRooms * 0.1), // 约10%预离
          维修: Math.round(totalRooms * 0.02), // 约2%维修
          自留: Math.round(totalRooms * 0.01), // 约1%自留
          可售: availableRooms
        };

        return {
          hotelId: hotel.hotel_id,
          hotelName: hotel.hotel_name,
          totalRooms: totalRooms,
          stats: {
            totalRooms: totalRooms,
            occupancyRate: occupancyRate,
            avgRoomRate: avgRoomRate,
            revenuePerRoom: totalRooms > 0 ? roomFeeRevenue / totalRooms : 0,
            revPar: totalRooms > 0 ? roomFeeRevenue / totalRooms : 0,
            roomFeeRevenue: roomFeeRevenue,
            totalRevenue: totalRevenue,
            availableRooms: availableRooms,
            rentRooms: rentRooms,
            dataSource: 'database'
          },
          roomStatus: roomStatusStats,
          roomDetails: [], // 不返回详细房间信息
          dataSource: 'database'
        };
      });

      // 按房间数从大到小排序
      const sortedData = roomStatusData.sort((a, b) => b.totalRooms - a.totalRooms);

      console.log(`✅ 房态图数据获取成功: ${sortedData.length}个酒店`);

      // 计算汇总统计
      const summary = {
        totalHotels: sortedData.length,
        successCount: sortedData.length,
        errorCount: 0,
        aggregated: {
          totalRooms: sortedData.reduce((sum, hotel) => sum + (hotel.totalRooms || 0), 0),
          totalRentRooms: sortedData.reduce((sum, hotel) => sum + (hotel.roomStatus?.在住 || 0), 0),
          totalAvailableRooms: sortedData.reduce((sum, hotel) => sum + (hotel.roomStatus?.可售 || 0), 0),
          totalRevenue: sortedData.reduce((sum, hotel) => sum + (hotel.stats?.totalRevenue || 0), 0),
          avgOccupancyRate: sortedData.length > 0 ? 
            sortedData.reduce((sum, hotel) => sum + (hotel.stats?.occupancyRate || 0), 0) / sortedData.length : 0
        }
      };

      res.json({
        success: true,
        data: {
          date: date,
          hotels: sortedData,
          summary: summary
        },
        timestamp: new Date().toISOString()
      });

    } catch (error) {
      console.error('❌ 获取房态图数据失败:', error);
      res.status(500).json({
        success: false,
        error: error.message,
        timestamp: new Date().toISOString()
      });
    }
  }
}

module.exports = LuopanController;