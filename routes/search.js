const express = require('express');
const router = express.Router();
const searchController = require('../controllers/searchController');
const { isAuthenticated } = require('../middleware/auth');

// 应用身份验证中间件到所有搜索路由
router.use(isAuthenticated);

/**
 * API 路由
 */

// GET /search/api - 全局搜索API
router.get('/api', searchController.globalSearch);

// GET /search/suggestions - 获取搜索建议
router.get('/suggestions', searchController.getSearchSuggestions);

// GET /search/popular - 获取热门搜索
router.get('/popular', searchController.getPopularSearches);

// GET /search/stats - 获取搜索统计
router.get('/stats', searchController.getSearchStats);

// POST /search/cleanup - 清理搜索日志（管理员功能）
router.post('/cleanup', (req, res, next) => {
  // 简单的管理员权限检查
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: '需要管理员权限'
    });
  }
  next();
}, searchController.cleanupSearchLogs);

/**
 * 页面路由
 */

// GET /search - 搜索结果页面
router.get('/', searchController.showSearchResults);

// GET /search/advanced - 高级搜索页面
router.get('/advanced', searchController.showAdvancedSearch);

/**
 * 错误处理中间件
 */
router.use((error, req, res, next) => {
  console.error('搜索路由错误:', error);
  
  if (req.xhr || req.headers.accept?.indexOf('application/json') >= 0) {
    // API请求返回JSON错误
    res.status(500).json({
      success: false,
      message: '搜索服务异常',
      error: process.env.NODE_ENV === 'development' ? error.message : '内部服务器错误'
    });
  } else {
    // 页面请求返回错误页面
    res.status(500).render('error', {
      title: '搜索失败',
      message: '搜索服务异常',
      error: error
    });
  }
});

module.exports = router;