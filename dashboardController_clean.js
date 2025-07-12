const Store = require('../models/Store');
const Room = require('../models/Room');
const Feedback = require('../models/Feedback');

// 显示仪表板
const showDashboard = async (req, res) => {
  try {
    // 获取基本数据
    const [
      stores,
      rooms,
      feedback
    ] = await Promise.all([
      Store.getAll(),
      Room.getAll(), 
      Feedback.getAll()
    ]);

    // 计算简单统计
    const overview = {
      totalStores: stores.length,
      totalRooms: rooms.length,
      availableRooms: rooms.filter(r => r.status === 'available').length,
      occupiedRooms: rooms.filter(r => r.status === 'occupied').length,
      maintenanceRooms: rooms.filter(r => r.status === 'maintenance').length,
      totalFeedback: feedback.length,
      pendingFeedback: feedback.filter(f => f.status === 'pending').length,
      processingFeedback: feedback.filter(f => f.status === 'in_progress').length,
      completedFeedback: feedback.filter(f => f.status === 'completed').length
    };

    // 获取最近5条反馈
    const recentFeedback = feedback
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .slice(0, 5);

    // 渲染页面
    res.render('dashboard', {
      title: '仪表板 - 富米内部系统',
      overview,
      stores,
      recentFeedback,
      currentPage: 'dashboard'
    });

  } catch (error) {
    console.error('获取仪表板数据失败:', error);
    res.status(500).render('error', {
      title: '系统错误 - 富米内部系统',
      message: '获取仪表板数据失败',
      error: {}
    });
  }
};

// 获取统计数据 API
const getStats = async (req, res) => {
  try {
    const [stores, rooms, feedback] = await Promise.all([
      Store.getAll(),
      Room.getAll(),
      Feedback.getAll()
    ]);

    const stats = {
      stores: stores.length,
      rooms: {
        total: rooms.length,
        available: rooms.filter(r => r.status === 'available').length,
        occupied: rooms.filter(r => r.status === 'occupied').length,
        maintenance: rooms.filter(r => r.status === 'maintenance').length
      },
      feedback: {
        total: feedback.length,
        pending: feedback.filter(f => f.status === 'pending').length,
        processing: feedback.filter(f => f.status === 'in_progress').length,
        completed: feedback.filter(f => f.status === 'completed').length
      }
    };

    res.json({ success: true, data: stats });
  } catch (error) {
    console.error('获取统计数据失败:', error);
    res.status(500).json({ success: false, message: '获取统计数据失败' });
  }
};

// 获取最近活动 API
const getRecentActivity = async (req, res) => {
  try {
    const feedback = await Feedback.getAll();
    const recentActivity = feedback
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .slice(0, 10);

    res.json({ success: true, data: recentActivity });
  } catch (error) {
    console.error('获取最近活动失败:', error);
    res.status(500).json({ success: false, message: '获取最近活动失败' });
  }
};

// 获取门店概览 API
const getStoreOverview = async (req, res) => {
  try {
    const [stores, rooms, feedback] = await Promise.all([
      Store.getAll(),
      Room.getAll(),
      Feedback.getAll()
    ]);

    const storeOverview = stores.map(store => {
      const storeRooms = rooms.filter(r => r.store_id === store.id);
      const storeFeedback = feedback.filter(f => f.store_id === store.id);
      
      return {
        id: store.id,
        name: store.name,
        totalRooms: storeRooms.length,
        availableRooms: storeRooms.filter(r => r.status === 'available').length,
        totalFeedback: storeFeedback.length,
        pendingFeedback: storeFeedback.filter(f => f.status === 'pending').length
      };
    });

    res.json({ success: true, data: storeOverview });
  } catch (error) {
    console.error('获取门店概览失败:', error);
    res.status(500).json({ success: false, message: '获取门店概览失败' });
  }
};

// 获取热门问题 API
const getHotIssues = async (req, res) => {
  try {
    const feedback = await Feedback.getAll();
    
    // 简单的热门问题统计
    const hotIssues = [
      { issue: '空调问题', count: feedback.filter(f => f.content && f.content.includes('空调')).length },
      { issue: '网络问题', count: feedback.filter(f => f.content && f.content.includes('网络')).length },
      { issue: '清洁问题', count: feedback.filter(f => f.content && f.content.includes('清洁')).length },
      { issue: '设备故障', count: feedback.filter(f => f.content && f.content.includes('故障')).length },
      { issue: '服务问题', count: feedback.filter(f => f.content && f.content.includes('服务')).length }
    ].filter(item => item.count > 0)
     .sort((a, b) => b.count - a.count)
     .slice(0, 5);

    res.json({ success: true, data: hotIssues });
  } catch (error) {
    console.error('获取热门问题失败:', error);
    res.status(500).json({ success: false, message: '获取热门问题失败' });
  }
};

module.exports = {
  showDashboard,
  getStats,
  getRecentActivity,
  getStoreOverview,
  getHotIssues
}; 