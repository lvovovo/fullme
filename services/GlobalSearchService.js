const { query } = require('../config/database');

class GlobalSearchService {
  constructor() {
    // 扩展搜索配置 - 覆盖系统各模块数据
    this.searchConfigs = {
      companies: {
        table: 'companies',
        fields: ['name', 'legal_person'],
        displayName: '公司管理',
        icon: 'fas fa-building',
        link: '/finance/companies'
      },
      feedback: {
        table: 'feedback',
        fields: ['content', 'room_number', 'contact'],
        displayName: '客户反馈',
        icon: 'fas fa-comments',
        link: '/guest-service/feedback',
        joins: ['LEFT JOIN stores s ON feedback.store_id = s.id'],
        selectFields: ['feedback.*', 's.name as store_name']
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
        link: '/luopan'
      },
      wechatPermissions: {
        table: 'wechat_permissions',
        fields: ['real_name', 'openid'],
        displayName: '微信权限',
        icon: 'fas fa-user-check',
        link: '/admin/managers',
        joins: ['LEFT JOIN stores s ON wechat_permissions.store_id = s.id'],
        selectFields: ['wechat_permissions.*', 's.name as store_name']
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
   * 格式化搜索结果 - 支持多种数据类型
   */
  formatSearchResult(row, type, config) {
    let title, subtitle, link, additionalInfo;

    switch (type) {
      case 'companies':
        title = row.name;
        subtitle = `法人代表：${row.legal_person || '未设置'}`;
        link = `/finance/companies/detail?id=${row.id}`;
        
        // 添加更多公司信息显示
        additionalInfo = {
          registeredCapital: row.registered_capital ? `注册资本：￥${Number(row.registered_capital).toLocaleString()}` : '',
          balance: row.balance ? `余额：￥${Number(row.balance).toLocaleString()}` : '',
          createdAt: row.created_at ? `创建时间：${new Date(row.created_at).toLocaleDateString('zh-CN')}` : ''
        };
        
        // 组合副标题信息
        const infoItems = [
          subtitle,
          additionalInfo.registeredCapital,
          additionalInfo.balance
        ].filter(item => item);
        
        subtitle = infoItems.join(' | ');
        break;

      case 'feedback':
        title = `房间${row.room_number} - ${row.content.substring(0, 30)}${row.content.length > 30 ? '...' : ''}`;
        subtitle = `门店：${row.store_name || '未知'} | 联系方式：${row.contact || '未提供'} | 状态：${this.getStatusText(row.status)}`;
        link = `/guest-service/feedback/detail?id=${row.id}`;
        break;

      case 'stores':
        title = row.name;
        subtitle = `地址：${row.address || '未设置'} | 联系方式：${row.contact || '未设置'}`;
        link = `/guest-service/stores/detail?id=${row.id}`;
        break;

      case 'luopanHotels':
        title = row.hotel_name;
        subtitle = `酒店编号：${row.hotel_id} | 数据来源：罗盘系统`;
        link = `/luopan/hotel/${row.hotel_id}`;
        break;

      case 'wechatPermissions':
        title = row.real_name || `用户${row.openid.substring(0, 8)}...`;
        subtitle = `管理权限：${row.store_name || '全部门店'} | 状态：${this.getPermissionStatus(row.status)} | OpenID：${row.openid.substring(0, 12)}...`;
        link = `/admin/managers/detail?id=${row.id}`;
        break;

      default:
        title = row.name || row.title || row.real_name || '未知项目';
        subtitle = '查看详情';
        link = config.link;
    }

    return {
      id: row.id,
      title,
      subtitle,
      link,
      additionalInfo,
      raw: row
    };
  }

  /**
   * 获取反馈状态文本
   */
  getStatusText(status) {
    const statusMap = {
      'received': '待处理',
      'processing': '处理中',
      'completed': '已完成',
      'cancelled': '已取消'
    };
    return statusMap[status] || status;
  }

  /**
   * 获取权限状态文本
   */
  getPermissionStatus(status) {
    const statusMap = {
      'pending': '待审批',
      'approved': '已批准',
      'rejected': '已拒绝'
    };
    return statusMap[status] || status;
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