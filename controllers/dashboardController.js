const Store = require('../models/Store');
const Room = require('../models/Room');
const Feedback = require('../models/Feedback');

// 显示仪表板
const showDashboard = async (req, res) => {
  try {
    // 获取统计数据
    const [
      stores,
      roomStats,
      feedbackStats,
      recentFeedback
    ] = await Promise.all([
      Store.getAll(),
      Room.getStats(),
      Feedback.getStats(),
      Feedback.getRecent(5)
    ]);

    // 计算概览数据
    const overview = {
      totalStores: stores.length,
      totalRooms: roomStats.total,
      availableRooms: roomStats.available,
      occupiedRooms: roomStats.occupied,
      maintenanceRooms: roomStats.maintenance,
      totalFeedback: feedbackStats.total,
      pendingFeedback: feedbackStats.received,
      processingFeedback: feedbackStats.processing,
      completedFeedback: feedbackStats.completed
    };

    // 计算房间占用率
    const occupancyRate = roomStats.total > 0 
      ? Math.round((roomStats.occupied / roomStats.total) * 100)
      : 0;

    // 计算反馈处理率
    const feedbackProcessRate = feedbackStats.total > 0
      ? Math.round(((feedbackStats.processing + feedbackStats.completed) / feedbackStats.total) * 100)
      : 0;

    res.render('dashboard', {
      title: '仪表板 - 富米内部系统',
      overview,
      stores,
      roomStats,
      feedbackStats,
      recentFeedback,
      occupancyRate,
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

module.exports = {
  showDashboard,
  getStats,
  getRecentActivity,
  getStoreOverview,
  getHotIssues
}; 