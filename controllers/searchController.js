const GlobalSearchService = require('../services/GlobalSearchService');

class SearchController {
  constructor() {
    this.searchService = new GlobalSearchService();
  }

  /**
   * 全局搜索API
   */
  async globalSearch(req, res) {
    try {
      const { q: query, type, limit = 10, offset = 0 } = req.query;
      
      // 验证搜索参数
      if (!query || query.trim().length < 2) {
        return res.json({
          success: false,
          message: '搜索关键词至少需要2个字符',
          data: null
        });
      }

      // 执行搜索
      const results = await this.searchService.search(query.trim(), {
        type: type || null,
        limit: parseInt(limit) || 10,
        offset: parseInt(offset) || 0
      });

      res.json({
        success: true,
        message: `找到 ${results.totalCategories} 个类别的结果`,
        data: results
      });

    } catch (error) {
      console.error('全局搜索失败:', error);
      res.status(500).json({
        success: false,
        message: error.message || '搜索服务异常',
        data: null
      });
    }
  }

  /**
   * 获取搜索建议（自动完成）
   */
  async getSearchSuggestions(req, res) {
    try {
      const { q: query, limit = 5 } = req.query;
      
      if (!query || query.length < 1) {
        return res.json({
          success: true,
          data: {
            suggestions: [],
            popular: await this.searchService.getPopularSearches(5)
          }
        });
      }

      // 基于历史搜索记录提供建议
      const suggestions = await this.getSuggestions(query, limit);
      
      res.json({
        success: true,
        data: {
          suggestions,
          query
        }
      });

    } catch (error) {
      console.error('获取搜索建议失败:', error);
      res.status(500).json({
        success: false,
        message: '获取搜索建议失败',
        data: null
      });
    }
  }

  /**
   * 获取热门搜索
   */
  async getPopularSearches(req, res) {
    try {
      const { limit = 10 } = req.query;
      const popular = await this.searchService.getPopularSearches(parseInt(limit));
      
      res.json({
        success: true,
        data: popular
      });

    } catch (error) {
      console.error('获取热门搜索失败:', error);
      res.status(500).json({
        success: false,
        message: '获取热门搜索失败',
        data: []
      });
    }
  }

  /**
   * 获取搜索统计信息
   */
  async getSearchStats(req, res) {
    try {
      const stats = await this.searchService.getSearchStats();
      
      res.json({
        success: true,
        data: stats
      });

    } catch (error) {
      console.error('获取搜索统计失败:', error);
      res.status(500).json({
        success: false,
        message: '获取搜索统计失败',
        data: {
          totalSearches: 0,
          uniqueQueries: 0,
          avgExecutionTime: 0
        }
      });
    }
  }

  /**
   * 高级搜索页面
   */
  async showAdvancedSearch(req, res) {
    try {
      const stats = await this.searchService.getSearchStats();
      const popular = await this.searchService.getPopularSearches(10);

      res.render('search/advanced', {
        title: '高级搜索',
        stats,
        popular,
        user: req.user || null
      });

    } catch (error) {
      console.error('显示高级搜索页面失败:', error);
      res.status(500).render('error', {
        title: '页面加载失败',
        message: '高级搜索页面加载失败',
        error: error
      });
    }
  }

  /**
   * 搜索结果页面
   */
  async showSearchResults(req, res) {
    try {
      const { q: query, type } = req.query;
      
      if (!query) {
        return res.redirect('/dashboard');
      }

      const results = await this.searchService.search(query, {
        type: type || null,
        limit: 20
      });

      res.render('search/results', {
        title: `搜索结果: ${query}`,
        query,
        type,
        results,
        user: req.user || null
      });

    } catch (error) {
      console.error('显示搜索结果页面失败:', error);
      res.status(500).render('error', {
        title: '搜索失败',
        message: error.message || '搜索服务异常',
        error: error
      });
    }
  }

  /**
   * 获取搜索建议（内部方法）
   */
  async getSuggestions(query, limit) {
    try {
      const { query: dbQuery } = require('../config/database');
      
      const sql = `
        SELECT DISTINCT search_query, COUNT(*) as usage_count
        FROM search_logs 
        WHERE search_query LIKE ? 
          AND search_time >= date('now', '-90 days')
        GROUP BY search_query
        ORDER BY usage_count DESC, search_query
        LIMIT ?
      `;
      
      const searchTerm = `${query}%`;
      const suggestions = await dbQuery(sql, [searchTerm, limit]);
      
      return suggestions.map(item => ({
        text: item.search_query,
        count: item.usage_count
      }));

    } catch (error) {
      console.error('获取搜索建议内部错误:', error);
      return [];
    }
  }

  /**
   * 清理搜索日志（管理功能）
   */
  async cleanupSearchLogs(req, res) {
    try {
      // 只保留最近90天的搜索日志
      const { query: dbQuery } = require('../config/database');
      
      const result = await dbQuery(`
        DELETE FROM search_logs 
        WHERE search_time < date('now', '-90 days')
      `);

      res.json({
        success: true,
        message: `清理了 ${result.affectedRows || result.changes || 0} 条旧搜索记录`,
        data: {
          deletedCount: result.affectedRows || result.changes || 0
        }
      });

    } catch (error) {
      console.error('清理搜索日志失败:', error);
      res.status(500).json({
        success: false,
        message: '清理搜索日志失败',
        data: null
      });
    }
  }
}

// 创建控制器实例
const searchController = new SearchController();

// 导出控制器方法
module.exports = {
  globalSearch: searchController.globalSearch.bind(searchController),
  getSearchSuggestions: searchController.getSearchSuggestions.bind(searchController),
  getPopularSearches: searchController.getPopularSearches.bind(searchController),
  getSearchStats: searchController.getSearchStats.bind(searchController),
  showAdvancedSearch: searchController.showAdvancedSearch.bind(searchController),
  showSearchResults: searchController.showSearchResults.bind(searchController),
  cleanupSearchLogs: searchController.cleanupSearchLogs.bind(searchController)
};