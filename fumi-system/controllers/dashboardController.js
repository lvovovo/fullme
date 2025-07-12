const Store = require('../models/store');
const Room = require('../models/room');
const Feedback = require('../models/feedback');

/**
 * 渲染仪表盘页面
 * @param {Object} req - 请求对象
 * @param {Object} res - 响应对象
 */
exports.getDashboard = async (req, res) => {
  try {
    // 获取所有门店
    const stores = Store.getAll();
    
    // 获取反馈统计
    const feedbackStats = Feedback.getStats();
    
    // 获取每个门店的统计信息
    const storeStats = stores.map(store => {
      const stats = Store.getStats(store.id);
      return {
        ...store,
        roomCount: stats.roomCount,
        feedbackCount: stats.feedbackCount,
        avgRating: stats.avgRating
      };
    });
    
    // 获取最近10条反馈
    const recentFeedback = Feedback.getAll().slice(0, 10);
    
    // 渲染仪表盘
    res.render('dashboard/index', {
      title: '系统仪表盘',
      user: req.session.user,
      storeStats,
      feedbackStats,
      recentFeedback
    });
  } catch (err) {
    console.error('仪表盘错误:', err);
    res.status(500).render('error', {
      title: '服务器错误',
      message: '获取仪表盘数据时出错',
      error: err
    });
  }
}; 