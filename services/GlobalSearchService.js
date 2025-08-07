const { query } = require('../config/database');

class GlobalSearchService {
  constructor() {
    // 搜索配置
    this.searchConfigs = {
      companies: {
        table: 'companies',
        fields: ['name', 'legal_person', 'description'],
        displayName: '公司信息',
        icon: 'fas fa-building',
        link: '/finance/companies'
      },
      feedback: {
        table: 'feedback',
        fields: ['content', 'room_number'],
        joins: ['LEFT JOIN stores ON feedback.store_id = stores.id'],
        selectFields: ['feedback.*', 'stores.name as store_name'],
        displayName: '客户反馈',
        icon: 'fas fa-comment-dots',
        link: '/admin/feedback-detail'
      },
      stores: {
        table: 'stores', 
        fields: ['name', 'address', 'contact'],
        displayName: '门店信息',
        icon: 'fas fa-store',
        link: '/guest-service/stores'
      },
      luopanHotels: {
        table: 'luopan_hotels',
        fields: ['hotel_name', 'hotel_id'],
        displayName: '酒店数据',
        icon: 'fas fa-hotel',
        link: '/luopan/dashboard'
      },
      wechatPermissions: {
        table: 'wechat_permissions',
        fields: ['real_name', 'phone'],
        displayName: '微信权限',
        icon: 'fab fa-weixin',
        link: '/admin/managers'
      }
    };
  }

  /**
   * 全局搜索方法
   * @param {string} searchQuery - 搜索关键词
   * @param {object} options - 搜索选项
   */
  async search(searchQuery, options = {}) {
    const {
      type = null,
      limit = 10,
      offset = 0
    } = options;

    if (!searchQuery || searchQuery.trim().length < 2) {
      throw new Error('搜索关键词至少需要2个字符');
    }

    const startTime = Date.now();
    const results = [];
    const searchTerm = `%${searchQuery.trim()}%`;

    // 如果指定了类型，只搜索该类型
    const configsToSearch = type 
      ? { [type]: this.searchConfigs[type] } 
      : this.searchConfigs;

    for (const [configType, config] of Object.entries(configsToSearch)) {
      if (!config) continue;

      try {
        const searchResults = await this.searchInTable(
          config, 
          searchTerm, 
          configType,
          limit
        );
        
        if (searchResults.length > 0) {
          results.push({
            type: configType,
            displayName: config.displayName,
            icon: config.icon,
            results: searchResults.slice(0, limit)
          });
        }
      } catch (error) {
        console.error(`搜索 ${configType} 时出错:`, error);
      }
    }

    const executionTime = Date.now() - startTime;

    // 记录搜索日志
    try {
      await this.logSearch(searchQuery, type, results.length, executionTime);
    } catch (logError) {
      console.warn('记录搜索日志失败:', logError);
    }

    return {
      query: searchQuery,
      totalCategories: results.length,
      results: results,
      executionTime
    };
  }

  /**
   * 在特定表中搜索
   */
  async searchInTable(config, searchTerm, type, limit) {
    const { table, fields, joins = [], selectFields = ['*'] } = config;
    
    // 构建WHERE条件
    const whereConditions = fields.map(field => `${table}.${field} LIKE ?`);
    const whereClause = whereConditions.join(' OR ');
    
    // 构建JOIN子句
    const joinClause = joins.join(' ');
    
    // 构建SELECT字段
    const selectClause = selectFields.join(', ');
    
    const sql = `
      SELECT ${selectClause}
      FROM ${table}
      ${joinClause}
      WHERE ${whereClause}
      ORDER BY ${table}.id DESC
      LIMIT ?
    `;

    const params = [...Array(fields.length).fill(searchTerm), limit];
    const results = await query(sql, params);

    // 格式化结果
    return results.map(row => this.formatSearchResult(row, type, config));
  }

  /**
   * 格式化搜索结果
   */
  formatSearchResult(row, type, config) {
    let title, subtitle, link;

    switch (type) {
      case 'companies':
        title = row.name;
        subtitle = `法人: ${row.legal_person || '未设置'}`;
        link = `${config.link}?id=${row.id}`;
        break;

      case 'feedback':
        title = `${row.store_name || '未知门店'} - ${row.room_number || '未知房间'}`;
        subtitle = row.content ? row.content.substring(0, 50) + '...' : '无内容';
        link = `${config.link}?id=${row.id}`;
        break;

      case 'stores':
        title = row.name;
        subtitle = row.address || row.contact || '无详细信息';
        link = `${config.link}?id=${row.id}`;
        break;

      case 'luopanHotels':
        title = row.hotel_name;
        subtitle = `酒店ID: ${row.hotel_id}`;
        link = `${config.link}?hotel_id=${row.hotel_id}`;
        break;

      case 'wechatPermissions':
        title = row.real_name || '未命名用户';
        subtitle = row.phone || '无手机号';
        link = `${config.link}?openid=${row.openid}`;
        break;

      default:
        title = row.name || row.title || '未知';
        subtitle = '查看详情';
        link = config.link;
    }

    return {
      id: row.id,
      title,
      subtitle,
      link,
      raw: row
    };
  }

  /**
   * 记录搜索日志
   */
  async logSearch(searchQuery, searchType, resultCount, executionTime) {
    try {
      const sql = `
        INSERT INTO search_logs 
        (search_query, search_type, result_count, execution_time_ms, user_ip, search_time)
        VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
      `;
      
      await query(sql, [
        searchQuery,
        searchType || 'all',
        resultCount,
        executionTime,
        '127.0.0.1' // 在实际应用中应该从req.ip获取
      ]);
    } catch (error) {
      console.error('记录搜索日志失败:', error);
    }
  }

  /**
   * 获取热门搜索词
   */
  async getPopularSearches(limit = 10) {
    try {
      const sql = `
        SELECT 
          search_query,
          COUNT(*) as search_count,
          MAX(search_time) as last_search_time
        FROM search_logs
        WHERE search_time >= date('now', '-30 days')
        GROUP BY search_query
        ORDER BY search_count DESC, last_search_time DESC
        LIMIT ?
      `;
      
      return await query(sql, [limit]);
    } catch (error) {
      console.error('获取热门搜索失败:', error);
      return [];
    }
  }

  /**
   * 获取搜索统计
   */
  async getSearchStats() {
    try {
      const [totalSearches, uniqueQueries, avgExecutionTime] = await Promise.all([
        query('SELECT COUNT(*) as count FROM search_logs'),
        query('SELECT COUNT(DISTINCT search_query) as count FROM search_logs'),
        query('SELECT AVG(execution_time_ms) as avg_time FROM search_logs WHERE execution_time_ms > 0')
      ]);

      return {
        totalSearches: totalSearches[0]?.count || 0,
        uniqueQueries: uniqueQueries[0]?.count || 0,
        avgExecutionTime: Math.round(avgExecutionTime[0]?.avg_time || 0)
      };
    } catch (error) {
      console.error('获取搜索统计失败:', error);
      return {
        totalSearches: 0,
        uniqueQueries: 0,
        avgExecutionTime: 0
      };
    }
  }
}

module.exports = GlobalSearchService;