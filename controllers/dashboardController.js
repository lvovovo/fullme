const Store = require('../models/Store');
const Room = require('../models/Room');
const Feedback = require('../models/Feedback');
const LuopanHotel = require('../models/LuopanHotel');
const LuopanRoomStats = require('../models/LuopanRoomStats');
const LuopanRevenueStats = require('../models/LuopanRevenueStats');
const HistoricalDataSyncService = require('../services/HistoricalDataSyncService');

// 简单的内存缓存，用于实时API数据
const realtimeDataCache = new Map();
const CACHE_DURATION = 5 * 60 * 1000; // 5分钟缓存

// 缓存键生成函数
function getCacheKey(hotelId, date, type) {
  return `${hotelId}_${date}_${type}`;
}

// 检查缓存是否有效
function isCacheValid(cacheEntry) {
  return cacheEntry && (Date.now() - cacheEntry.timestamp < CACHE_DURATION);
}

// 清理过期缓存
function cleanupExpiredCache() {
  const now = Date.now();
  for (const [key, entry] of realtimeDataCache.entries()) {
    if (now - entry.timestamp >= CACHE_DURATION) {
      realtimeDataCache.delete(key);
    }
  }
}

// 定期清理过期缓存（每10分钟）
setInterval(cleanupExpiredCache, 10 * 60 * 1000);

// 显示仪表板
const showDashboard = async (req, res) => {
  try {
    // 获取本地数据和罗盘数据
    const [
      stores,
      roomStats,
      feedbackStats,
      recentFeedback,
      luopanHotels
    ] = await Promise.all([
      Store.getAll(),
      Room.getStats(),
      Feedback.getStats(),
      Feedback.getRecent(5),
      LuopanHotel.findAll()
    ]);

    // 获取显示日期 - 支持查询参数指定日期，默认显示昨天的数据
    const queryDate = req.query.date;
    let targetDate;
    
    if (queryDate && /^\d{4}-\d{2}-\d{2}$/.test(queryDate)) {
      // 使用查询参数指定的日期
      targetDate = queryDate;
      console.log(`📅 Dashboard使用指定日期: ${targetDate}`);
    } else {
      // 默认使用昨天的日期
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      targetDate = yesterday.toISOString().split('T')[0];
      console.log(`📅 Dashboard使用默认日期: ${targetDate} (昨天)`);
    }
    
    const currentDate = new Date(targetDate);
    const monthStart = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-01`;
    
    console.log(`📊 Dashboard数据范围: 目标日期 ${targetDate}, 月度范围: ${monthStart} 到 ${targetDate}`);

    // 使用实时API调用获取当前罗盘数据
    console.log(`🔄 使用实时API获取门店数据...`);
    const LuopanAPIService = require('../services/LuopanAPIService');
    const apiService = new LuopanAPIService();
    
    // 获取实时的罗盘数据，而不是从数据库获取
    let luopanRoomStats = [];
    let luopanRevenueStats = [];
    
    try {
      // 并行获取所有酒店的实时数据（带缓存）
      const hotelDataPromises = luopanHotels.map(async (hotel) => {
        try {
          // 检查缓存
          const roomCacheKey = getCacheKey(hotel.hotel_id, targetDate, 'room');
          const revenueCacheKey = getCacheKey(hotel.hotel_id, targetDate, 'revenue');
          
          const roomCache = realtimeDataCache.get(roomCacheKey);
          const revenueCache = realtimeDataCache.get(revenueCacheKey);
          
          let roomData, revenueData;
          
          // 使用缓存或调用API
          if (isCacheValid(roomCache) && isCacheValid(revenueCache)) {
            console.log(`📋 使用缓存数据: ${hotel.hotel_name}`);
            roomData = roomCache.data;
            revenueData = revenueCache.data;
          } else {
            console.log(`🔄 获取实时数据: ${hotel.hotel_name}`);
            [roomData, revenueData] = await Promise.all([
              apiService.getHotelDailyRoomRent(hotel.hotel_id, targetDate),
              apiService.getHotelDailyRevenue(hotel.hotel_id, targetDate)
            ]);
            
            // 缓存结果
            if (roomData && !roomData.error) {
              realtimeDataCache.set(roomCacheKey, {
                data: roomData,
                timestamp: Date.now()
              });
            }
            
            if (revenueData && !revenueData.error) {
              realtimeDataCache.set(revenueCacheKey, {
                data: revenueData,
                timestamp: Date.now()
              });
            }
          }
          
          // 格式化为与数据库模式一致的结构
          const roomStats = roomData && !roomData.error ? {
            hotel_id: hotel.hotel_id,
            date: targetDate,
            total_rooms: roomData.total_room || 0,
            rent_rooms: roomData.rent_room || 0,
            occupancy_rate: roomData.rent_ratio || 0
          } : null;
          
          const revenueStats = revenueData && !revenueData.error ? {
            hotel_id: hotel.hotel_id,
            date: targetDate,
            total_revenue: revenueData.total_revenue || 0,
            room_fee_revenue: revenueData.room_fee_revenue || 0
          } : null;
          
          return { hotel, roomStats, revenueStats };
        } catch (error) {
          console.warn(`⚠️ 获取${hotel.hotel_name}实时数据失败:`, error.message);
          return { hotel, roomStats: null, revenueStats: null };
        }
      });
      
      const hotelDataResults = await Promise.all(hotelDataPromises);
      
      // 分离房间统计和收入统计数据
      luopanRoomStats = hotelDataResults
        .filter(result => result.roomStats)
        .map(result => result.roomStats);
      
      luopanRevenueStats = hotelDataResults
        .filter(result => result.revenueStats)
        .map(result => result.revenueStats);
      
      console.log(`✅ 实时API获取完成: 房间统计${luopanRoomStats.length}个, 收入统计${luopanRevenueStats.length}个`);
      
    } catch (error) {
      console.error('❌ 实时API获取失败，降级使用数据库数据:', error.message);
      
      // 降级方案：使用数据库中的历史数据
      [luopanRoomStats, luopanRevenueStats] = await Promise.all([
        LuopanRoomStats.findByDate(targetDate),
        LuopanRevenueStats.findByDate(targetDate)
      ]);
    }
    
    // 智能数据同步：检查数据缺失并主动同步
    const DataGapService = require('../services/DataGapService');
    const dataGapService = new DataGapService();
    
    let syncPerformed = false;
    
    try {
      // 第一步：检测目标日期是否有数据缺失
      console.log(`🔍 检测目标日期数据完整性: ${targetDate}`);
      const targetDateGaps = await dataGapService.detectDataGaps(targetDate, targetDate);
      
      if (targetDateGaps.length > 0) {
        console.log(`⚠️ 发现 ${targetDateGaps.length} 个数据缺失，立即同步...`);
        
        // 立即同步目标日期的缺失数据，等待完成
        const syncResult = await dataGapService.fillDataGaps(targetDateGaps, true);
        
        if (syncResult.success && syncResult.successCount > 0) {
          console.log(`✅ 目标日期数据同步完成: 成功同步 ${syncResult.successCount} 个数据`);
          syncPerformed = true;
        } else {
          console.warn(`⚠️ 目标日期数据同步失败: 成功${syncResult.successCount || 0}个, 失败${syncResult.errorCount || 0}个`);
        }
      } else {
        console.log(`✅ 目标日期 ${targetDate} 数据完整，无需同步`);
      }
      
      // 第二步：异步检查并补齐周边日期数据（不等待完成）
      console.log(`🧠 后台检查周边日期数据...`);
      dataGapService.smartDataSync(targetDate, 5).then(smartResult => {
        if (smartResult.successCount > 0) {
          console.log(`✅ 后台数据同步完成: 成功同步 ${smartResult.successCount} 个数据`);
        }
      }).catch(error => {
        console.error('❌ 后台数据同步失败:', error.message);
      });
      
      // 第三步：如果是今天的数据，确保数据是最新的
      const today = new Date().toISOString().split('T')[0];
      if (targetDate === today) {
        console.log('🚀 今天数据需要额外检查...');
        
        // 对今天的数据进行强制检查和同步（有限等待）
        const todayPromise = dataGapService.syncDateData(targetDate, false);
        
        // 最多等待3秒钟
        const timeoutPromise = new Promise(resolve => setTimeout(resolve, 3000));
        
        Promise.race([todayPromise, timeoutPromise]).then(result => {
          if (result && result.successCount > 0) {
            console.log(`✅ 今天数据更新成功: ${result.successCount}个`);
          }
        }).catch(error => {
          console.error('❌ 今天数据更新失败:', error.message);
        });
      }
      
    } catch (error) {
      console.error('⚠️ Dashboard数据同步过程失败:', error.message);
      
      // 降级处理：尝试基础数据同步
      try {
        console.log('🔧 执行降级数据同步...');
        const gaps = await dataGapService.detectDataGaps(targetDate, targetDate);
        if (gaps.length > 0) {
          const fallbackResult = await dataGapService.fillDataGaps(gaps.slice(0, 5), true);
          if (fallbackResult.successCount > 0) {
            console.log(`✅ 降级同步成功: ${fallbackResult.successCount}个数据`);
            syncPerformed = true;
          }
        }
      } catch (fallbackError) {
        console.error('❌ 降级数据同步也失败:', fallbackError.message);
      }
    }
    
    // 如果执行了同步，稍等片刻让数据库更新完成
    if (syncPerformed) {
      console.log('⏱️ 等待数据库更新完成...');
      await new Promise(resolve => setTimeout(resolve, 500));
    }
    
    // 计算每个酒店的月累计数据
    const { query } = require('../config/database');
    const monthlyStatsPromises = luopanHotels.map(async (hotel) => {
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
      
      try {
        const [monthlyRevenue, monthlyOccupancy] = await Promise.all([
          query(monthlyRevenueSql, [hotelId, monthStart, targetDate]),
          query(monthlyOccupancySql, [hotelId, monthStart, targetDate])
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
      } catch (error) {
        console.error(`Error getting monthly stats for ${hotelId}:`, error);
        return {
          hotel_id: hotelId,
          monthly_revenue: 0,
          monthly_room_revenue: 0,
          monthly_avg_occupancy: 0,
          days_count: 0
        };
      }
    });
    
    const monthlyStats = await Promise.all(monthlyStatsPromises);

    // 合并罗盘数据用于门店展示
    const storesWithLuopanData = luopanHotels.map(hotel => {
      const roomData = luopanRoomStats.find(r => r.hotel_id === hotel.hotel_id) || {};
      const revenueData = luopanRevenueStats.find(r => r.hotel_id === hotel.hotel_id) || {};
      const monthlyData = monthlyStats.find(m => m.hotel_id === hotel.hotel_id) || {};
      
      // 使用API返回的实际房间数，而不是数据库中的旧数据
      const actualTotalRooms = roomData.total_rooms || hotel.total_rooms || 0;
      let actualOccupiedRooms = roomData.rent_rooms || 0;
      
      // 数据验证：确保已入住数量不超过总房间数
      if (actualOccupiedRooms > actualTotalRooms) {
        console.warn(`⚠️ 数据异常：${hotel.hotel_name} 已入住数量(${actualOccupiedRooms})超过总房间数(${actualTotalRooms})，将修正为总房间数`);
        actualOccupiedRooms = actualTotalRooms;
      }
      
      // 注释：不再计算可用房间数，界面将不再显示该信息
      
      return {
        id: hotel.hotel_id,
        name: hotel.hotel_name,
        address: `${actualTotalRooms}间房`,
        room_count: actualTotalRooms,
        maintenance_rooms: 0,
        occupancy_rate: roomData.occupancy_rate || 0,
        total_revenue: revenueData.total_revenue || 0, // 目标日期的收入数据
        // 添加月度统计数据
        monthly_revenue: monthlyData.monthly_revenue || 0,
        monthly_room_revenue: monthlyData.monthly_room_revenue || 0,
        monthly_avg_occupancy: monthlyData.monthly_avg_occupancy || 0,
        monthly_days_count: monthlyData.days_count || 0
      };
    });

    // 计算总的房间统计 - 使用实际数据
    const totalRooms = storesWithLuopanData.reduce((sum, store) => sum + (store.room_count || 0), 0);

    // 简化的概览数据（不再需要顶部统计卡片的数据）
    const overview = {
      // 保留反馈相关统计，供其他组件使用
      totalFeedback: feedbackStats.total,
      pendingFeedback: feedbackStats.received,
      processingFeedback: feedbackStats.processing,
      completedFeedback: feedbackStats.completed
    };

    // 计算反馈处理率
    const feedbackProcessRate = feedbackStats.total > 0
      ? Math.round(((feedbackStats.processing + feedbackStats.completed) / feedbackStats.total) * 100)
      : 0;

    // 优先使用罗盘数据，如果为空则使用本地门店数据
    const displayStores = storesWithLuopanData.length > 0 ? storesWithLuopanData : stores;

    res.render('dashboard', {
      title: '仪表板 - 富米内部系统',
      overview,
      stores: displayStores,
      roomStats,
      feedbackStats,
      recentFeedback,
      feedbackProcessRate,
      currentPage: 'dashboard'
    });

  } catch (error) {
    console.error('获取仪表板数据失败:', error);
    res.status(500).render('error', {
      title: '错误 - 富米内部系统',
      message: '获取仪表板数据失败',
      error: process.env.NODE_ENV === 'development' ? error : {}
    });
  }
};

// 获取仪表板统计数据（API）
const getStats = async (req, res) => {
  try {
    const { storeId, dateRange } = req.query;

    // 构建日期范围过滤器
    let dateFilter = null;
    if (dateRange) {
      const [start, end] = dateRange.split(',');
      dateFilter = { start, end };
    }

    // 获取统计数据
    const [
      roomStats,
      feedbackStats,
      pendingCount
    ] = await Promise.all([
      Room.getStats(storeId || null),
      Feedback.getStats(storeId || null, dateFilter),
      Feedback.getPendingCount(storeId || null)
    ]);

    // 计算趋势数据（简化版本）
    const trends = {
      roomUtilization: roomStats.total > 0 
        ? Math.round((roomStats.occupied / roomStats.total) * 100)
        : 0,
      feedbackResolution: feedbackStats.total > 0
        ? Math.round((feedbackStats.completed / feedbackStats.total) * 100)
        : 0,
      avgResponseTime: '2.5小时' // 示例数据
    };

    res.json({
      success: true,
      data: {
        roomStats,
        feedbackStats,
        pendingCount,
        trends
      }
    });

  } catch (error) {
    console.error('获取统计数据失败:', error);
    res.status(500).json({
      success: false,
      message: '获取统计数据失败'
    });
  }
};

// 获取最近活动（API）
const getRecentActivity = async (req, res) => {
  try {
    const { limit = 10, storeId } = req.query;

    const recentFeedback = await Feedback.getRecent(
      parseInt(limit), 
      storeId || null
    );

    // 格式化活动数据
    const activities = recentFeedback.map(feedback => ({
      id: feedback.id,
      type: 'feedback',
      title: `房间 ${feedback.room_number} 新反馈`,
      description: feedback.content.substring(0, 100) + (feedback.content.length > 100 ? '...' : ''),
      status: feedback.status,
      timestamp: feedback.created_at,
      store: feedback.store_name,
      metadata: {
        roomNumber: feedback.room_number,
        contact: feedback.contact
      }
    }));

    res.json({
      success: true,
      data: activities
    });

  } catch (error) {
    console.error('获取最近活动失败:', error);
    res.status(500).json({
      success: false,
      message: '获取最近活动失败'
    });
  }
};

// 获取门店概览（API）
const getStoreOverview = async (req, res) => {
  try {
    const stores = await Store.getAll();

    // 为每个门店获取详细统计
    const storeOverviews = await Promise.all(
      stores.map(async (store) => {
        const [roomStats, feedbackStats] = await Promise.all([
          Room.getStats(store.id),
          Feedback.getStats(store.id)
        ]);

        return {
          id: store.id,
          name: store.name,
          address: store.address,
          contact: store.contact,
          rooms: {
            total: roomStats.total,
            available: roomStats.available,
            occupied: roomStats.occupied,
            maintenance: roomStats.maintenance,
            utilizationRate: roomStats.total > 0 
              ? Math.round((roomStats.occupied / roomStats.total) * 100)
              : 0
          },
          feedback: {
            total: feedbackStats.total,
            pending: feedbackStats.received,
            processing: feedbackStats.processing,
            completed: feedbackStats.completed,
            resolutionRate: feedbackStats.total > 0
              ? Math.round((feedbackStats.completed / feedbackStats.total) * 100)
              : 0
          }
        };
      })
    );

    res.json({
      success: true,
      data: storeOverviews
    });

  } catch (error) {
    console.error('获取门店概览失败:', error);
    res.status(500).json({
      success: false,
      message: '获取门店概览失败'
    });
  }
};

// 获取热门问题（API）
const getHotIssues = async (req, res) => {
  try {
    const { storeId, limit = 5 } = req.query;

    const hotIssues = await Feedback.getHotIssues(
      parseInt(limit),
      storeId || null
    );

    res.json({
      success: true,
      data: hotIssues
    });

  } catch (error) {
    console.error('获取热门问题失败:', error);
    res.status(500).json({
      success: false,
      message: '获取热门问题失败'
    });
  }
};

// 手动同步指定日期数据（API）
const syncDateData = async (req, res) => {
  try {
    const { date, force = false } = req.body;
    
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({
        success: false,
        message: '请提供有效的日期格式 (YYYY-MM-DD)'
      });
    }

    console.log(`🎯 手动同步请求: ${date}${force ? ' (强制模式)' : ''}`);

    const DataGapService = require('../services/DataGapService');
    const dataGapService = new DataGapService();

    // 根据是否强制模式选择同步策略
    let result;
    if (force) {
      result = await dataGapService.syncDateData(date, true);
    } else {
      result = await dataGapService.smartDataSync(date, 3);
    }

    if (result.success) {
      res.json({
        success: true,
        message: `数据同步完成`,
        data: {
          date: date,
          successCount: result.successCount,
          errorCount: result.errorCount,
          syncMode: force ? 'force' : 'smart'
        }
      });
    } else {
      res.status(500).json({
        success: false,
        message: `数据同步失败: ${result.error}`,
        data: {
          date: date,
          successCount: result.successCount || 0,
          errorCount: result.errorCount || 0,
          errors: result.errors || []
        }
      });
    }

  } catch (error) {
    console.error('手动同步数据失败:', error);
    res.status(500).json({
      success: false,
      message: '数据同步服务异常'
    });
  }
};

// 获取数据同步状态（API）
const getSyncStatus = async (req, res) => {
  try {
    const { date, days = 7 } = req.query;
    
    const DataGapService = require('../services/DataGapService');
    const dataGapService = new DataGapService();

    let gaps;
    if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
      // 检查指定日期
      gaps = await dataGapService.detectDataGaps(date, date);
    } else {
      // 检查最近N天
      const endDate = new Date();
      endDate.setDate(endDate.getDate() - 1); // 昨天
      
      const startDate = new Date(endDate);
      startDate.setDate(startDate.getDate() - parseInt(days) + 1);
      
      const startDateStr = startDate.toISOString().split('T')[0];
      const endDateStr = endDate.toISOString().split('T')[0];
      
      gaps = await dataGapService.detectDataGaps(startDateStr, endDateStr);
    }

    // 按日期分组统计
    const gapsByDate = {};
    gaps.forEach(gap => {
      if (!gapsByDate[gap.date]) {
        gapsByDate[gap.date] = {
          date: gap.date,
          totalGaps: 0,
          hotels: []
        };
      }
      gapsByDate[gap.date].totalGaps++;
      gapsByDate[gap.date].hotels.push({
        hotelId: gap.hotelId,
        missingRoomStats: gap.missingRoomStats,
        missingRevenueStats: gap.missingRevenueStats
      });
    });

    const syncStatus = {
      totalGaps: gaps.length,
      affectedDates: Object.keys(gapsByDate).length,
      gapsByDate: Object.values(gapsByDate),
      checkTime: new Date().toISOString()
    };

    res.json({
      success: true,
      data: syncStatus
    });

  } catch (error) {
    console.error('获取同步状态失败:', error);
    res.status(500).json({
      success: false,
      message: '获取同步状态失败'
    });
  }
};

// 自动同步前两天数据（仪表板增强功能）
const autoSyncLastTwoDays = async (req, res) => {
  try {
    const historicalSync = new HistoricalDataSyncService();
    
    // 检查是否已有同步任务在运行
    const currentProgress = historicalSync.getProgress();
    if (currentProgress.status === 'running') {
      return res.json({
        success: false,
        message: '数据同步任务正在运行中',
        data: currentProgress
      });
    }

    // 开始同步前两天数据
    const result = await historicalSync.syncLastTwoDays();
    
    res.json({
      success: true,
      message: '前两天数据同步完成',
      data: result
    });

  } catch (error) {
    console.error('前两天数据同步失败:', error);
    res.status(500).json({
      success: false,
      message: error.message || '前两天数据同步失败'
    });
  }
};

// 获取历史数据同步进度
const getSyncProgress = async (req, res) => {
  try {
    const historicalSync = new HistoricalDataSyncService();
    const progress = historicalSync.getProgress();
    
    res.json({
      success: true,
      data: progress
    });

  } catch (error) {
    console.error('获取同步进度失败:', error);
    res.status(500).json({
      success: false,
      message: '获取同步进度失败'
    });
  }
};

// 自定义日期范围同步
const customSync = async (req, res) => {
  try {
    const { startDate, endDate, hotelIds } = req.body;
    
    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: '请提供开始日期和结束日期'
      });
    }

    // 验证日期格式
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(startDate) || !dateRegex.test(endDate)) {
      return res.status(400).json({
        success: false,
        message: '日期格式错误，请使用 YYYY-MM-DD 格式'
      });
    }

    const historicalSync = new HistoricalDataSyncService();
    const result = await historicalSync.startSync(startDate, endDate, hotelIds || []);
    
    res.json({
      success: true,
      message: '自定义数据同步已启动',
      data: result
    });

  } catch (error) {
    console.error('自定义数据同步失败:', error);
    res.status(500).json({
      success: false,
      message: error.message || '自定义数据同步失败'
    });
  }
};

module.exports = {
  showDashboard,
  getStats,
  getRecentActivity,
  getStoreOverview,
  getHotIssues,
  syncDateData,
  getSyncStatus,
  autoSyncLastTwoDays,
  getSyncProgress,
  customSync
}; 