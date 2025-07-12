const Store = require('../models/Store');
const Room = require('../models/Room');
const Feedback = require('../models/Feedback');

// 显示仪表板
const showDashboard = async (req, res) => {
  try {
    console.log('开始获取仪表板数据...');
    
    // 获取基础统计数据（简化版本，分别处理，避免同时出错）
    let stores = [];
    let roomStats = { total: 0, available: 0, occupied: 0, maintenance: 0 };
    let feedbackStats = { total: 0, received: 0, processing: 0, completed: 0 };
    let recentFeedback = [];

    // 1. 获取门店数据
    try {
      stores = await Store.getAll();
      console.log(`获取到 ${stores.length} 个门店`);
    } catch (err) {
      console.log('Store.getAll 错误:', err.message);
      stores = [];
    }

    // 2. 获取房间统计（简化）
    try {
      roomStats = await Room.getStats();
      console.log('房间统计获取成功');
    } catch (err) {
      console.log('Room.getStats 错误:', err.message);
    }

    // 3. 获取反馈统计（简化）
    try {
      feedbackStats = await Feedback.getStats();
      console.log('反馈统计获取成功');
    } catch (err) {
      console.log('Feedback.getStats 错误:', err.message);
    }

    // 4. 获取最近反馈（使用简化查询，避免JOIN）
    try {
      const db = require('../config/database');
      // 直接查询feedback表，不使用复杂的JOIN
      const query = 'SELECT * FROM feedback ORDER BY created_at DESC LIMIT 5';
      recentFeedback = await db.query(query);
      console.log(`获取到 ${recentFeedback.length} 条最近反馈`);
    } catch (err) {
      console.log('获取最近反馈错误:', err.message);
      recentFeedback = [];
    }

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

    console.log('仪表板数据获取成功，准备渲染页面');

    res.render('dashboard', {
      title: '仪表板 - 富米内部系统',
      overview,
      stores,
      roomStats,
      feedbackStats,
      recentFeedback,
      occupancyRate,
      feedbackProcessRate,
      currentPage: 'dashboard',
      user: req.session.user
    });

  } catch (error) {
    console.error('仪表板总体错误:', error);
    res.status(500).render('error', {
      title: '错误 - 富米内部系统',
      message: '获取仪表板数据失败',
      error: process.env.NODE_ENV === 'development' ? error : {}
    });
  }
};

// 获取仪表板统计数据（API）- 简化版本
const getStats = async (req, res) => {
  try {
    const stats = {
      stores: 0,
      rooms: 0, 
      feedback: 0,
      trends: {
        roomUtilization: 0,
        feedbackResolution: 0
      }
    };
    
    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error('获取统计数据错误:', error);
    res.status(500).json({
      success: false,
      message: '获取统计数据失败'
    });
  }
};

// 获取最近活动（API）- 简化版本
const getRecentActivity = async (req, res) => {
  try {
    res.json({
      success: true,
      data: []
    });
  } catch (error) {
    console.error('获取最近活动失败:', error);
    res.status(500).json({
      success: false,
      message: '获取最近活动失败'
    });
  }
};

// 获取门店概览（API）- 简化版本
const getStoreOverview = async (req, res) => {
  try {
    res.json({
      success: true,
      data: []
    });
  } catch (error) {
    console.error('获取门店概览失败:', error);
    res.status(500).json({
      success: false,
      message: '获取门店概览失败'
    });
  }
};

// 获取热门问题（API）- 简化版本
const getHotIssues = async (req, res) => {
  try {
    res.json({
      success: true,
      data: []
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