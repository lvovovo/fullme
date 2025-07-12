// 最简单的dashboard控制器
const showDashboard = async (req, res) => {
  console.log('=== SIMPLE DASHBOARD TEST ===');
  console.log('用户ID:', req.session?.userId);

  try {
    res.render('dashboard', {
      title: '仪表板 - 富米内部系统',
      overview: {
        totalStores: 11,
        totalRooms: 3,
        availableRooms: 2,
        occupiedRooms: 1,
        maintenanceRooms: 0,
        totalFeedback: 23,
        pendingFeedback: 5,
        processingFeedback: 8,
        completedFeedback: 10
      },
      stores: [],
      recentFeedback: [],
      currentPage: 'dashboard'
    });

    console.log('✅ Dashboard渲染成功');

  } catch (error) {
    console.error('❌ Dashboard错误:', error);
    res.status(500).render('error', {
      title: '系统错误 - 富米内部系统',
      message: '获取仪表板数据失败',
      error: {}
    });
  }
};

module.exports = {
  showDashboard,
  getStats: (req, res) => res.json({success: true, data: {}}),
  getRecentActivity: (req, res) => res.json({success: true, data: []}),
  getStoreOverview: (req, res) => res.json({success: true, data: []}),
  getHotIssues: (req, res) => res.json({success: true, data: []})
}; 