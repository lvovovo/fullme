const { query } = require('../config/database');

class Feedback {
  // 获取所有反馈（带房间和门店信息）
  static async getAll(store_id = null, status = null, keyword = null, limit = null, offset = null) {
    try {
      let sql = `
        SELECT f.*, 
               r.room_number, 
               s.name as store_name
        FROM feedback f
        INNER JOIN rooms r ON f.room_id = r.id
        INNER JOIN stores s ON r.store_id = s.id
      `;
      
      const params = [];
      const conditions = [];

      // 状态筛选
      if (status) {
        conditions.push('f.status = ?');
        params.push(status);
      }

      // 门店筛选
      if (store_id) {
        conditions.push('r.store_id = ?');
        params.push(store_id);
      }

      // 关键词搜索
      if (keyword) {
        conditions.push('(f.content LIKE ? OR r.room_number LIKE ?)');
        params.push(`%${keyword}%`, `%${keyword}%`);
      }

      if (conditions.length > 0) {
        sql += ' WHERE ' + conditions.join(' AND ');
      }

      sql += ' ORDER BY f.created_at DESC';

      // 分页
      if (limit) {
        sql += ' LIMIT ?';
        params.push(limit);
        
        if (offset) {
          sql += ' OFFSET ?';
          params.push(offset);
        }
      }

      return await query(sql, params);
    } catch (error) {
      console.error('获取反馈列表失败:', error);
      throw error;
    }
  }

  // 获取反馈总数
  static async getCount(store_id = null, status = null, keyword = null) {
    try {
      let sql = `
        SELECT COUNT(*) as total
        FROM feedback f
        INNER JOIN rooms r ON f.room_id = r.id
        INNER JOIN stores s ON r.store_id = s.id
      `;
      
      const params = [];
      const conditions = [];

      // 状态筛选
      if (status) {
        conditions.push('f.status = ?');
        params.push(status);
      }

      // 门店筛选
      if (store_id) {
        conditions.push('r.store_id = ?');
        params.push(store_id);
      }

      // 关键词搜索
      if (keyword) {
        conditions.push('(f.content LIKE ? OR r.room_number LIKE ?)');
        params.push(`%${keyword}%`, `%${keyword}%`);
      }

      if (conditions.length > 0) {
        sql += ' WHERE ' + conditions.join(' AND ');
      }

      const result = await query(sql, params);
      return result[0].total;
    } catch (error) {
      console.error('获取反馈总数失败:', error);
      throw error;
    }
  }

  // 根据ID获取反馈
  static async findById(id) {
    try {
      const sql = `
        SELECT f.*, 
               r.room_number, 
               s.name as store_name
        FROM feedback f
        INNER JOIN rooms r ON f.room_id = r.id
        INNER JOIN stores s ON r.store_id = s.id
        WHERE f.id = ?
      `;
      const feedback = await query(sql, [id]);
      return feedback.length > 0 ? feedback[0] : null;
    } catch (error) {
      console.error('查找反馈失败:', error);
      throw error;
    }
  }

  // 创建反馈
  static async create(feedbackData) {
    try {
      const { room_id, store_id, content, contact, image_path, status = 'received' } = feedbackData;
      
      const sql = `
        INSERT INTO feedback (room_id, store_id, content, contact, image_path, status, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
      `;
      
      const result = await query(sql, [room_id, store_id, content, contact, image_path, status]);
      return result.insertId;
    } catch (error) {
      console.error('创建反馈失败:', error);
      throw error;
    }
  }

  // 更新反馈状态
  static async updateStatus(feedbackId, status) {
    try {
      const sql = `
        UPDATE feedback 
        SET status = ?, updated_at = CURRENT_TIMESTAMP 
        WHERE id = ?
      `;
      await query(sql, [status, feedbackId]);
      return true;
    } catch (error) {
      console.error('更新反馈状态失败:', error);
      throw error;
    }
  }

  // 删除反馈
  static async delete(feedbackId) {
    try {
      const sql = 'DELETE FROM feedback WHERE id = ?';
      await query(sql, [feedbackId]);
      return true;
    } catch (error) {
      console.error('删除反馈失败:', error);
      throw error;
    }
  }

  // 获取反馈统计信息
  static async getStats(storeId = null, dateFilter = null) {
    try {
      let sql = `
        SELECT 
          status,
          COUNT(*) as count
        FROM feedback
      `;
      
      const params = [];
      const conditions = [];

      if (storeId) {
        conditions.push('store_id = ?');
        params.push(storeId);
      }

      if (dateFilter) {
        if (dateFilter.start) {
          conditions.push('DATE(created_at) >= ?');
          params.push(dateFilter.start);
        }
        if (dateFilter.end) {
          conditions.push('DATE(created_at) <= ?');
          params.push(dateFilter.end);
        }
      }

      if (conditions.length > 0) {
        sql += ' WHERE ' + conditions.join(' AND ');
      }
      
      sql += ' GROUP BY status';
      
      const results = await query(sql, params);
      
      // 格式化统计结果
      const stats = {
        total: 0,
        received: 0,
        processing: 0,
        completed: 0
      };
      
      results.forEach(row => {
        stats[row.status] = row.count;
        stats.total += row.count;
      });
      
      return stats;
    } catch (error) {
      console.error('获取反馈统计失败:', error);
      throw error;
    }
  }

  // 获取最近反馈
  static async getRecent(limit = 10, storeId = null) {
    try {
      let sql = `
        SELECT f.*, 
               r.room_number, 
               s.name as store_name
        FROM feedback f
        INNER JOIN rooms r ON f.room_id = r.id
        INNER JOIN stores s ON f.store_id = s.id
      `;
      
      const params = [];
      
      if (storeId) {
        sql += ' WHERE f.store_id = ?';
        params.push(storeId);
      }
      
      sql += ' ORDER BY f.created_at DESC LIMIT ?';
      params.push(limit);
      
      return await query(sql, params);
    } catch (error) {
      console.error('获取最近反馈失败:', error);
      throw error;
    }
  }

  // 获取待处理反馈数量
  static async getPendingCount(storeId = null) {
    try {
      let sql = `
        SELECT COUNT(*) as count
        FROM feedback
        WHERE status = 'received'
      `;
      
      const params = [];
      
      if (storeId) {
        sql += ' AND store_id = ?';
        params.push(storeId);
      }
      
      const result = await query(sql, params);
      return result[0].count;
    } catch (error) {
      console.error('获取待处理反馈数量失败:', error);
      throw error;
    }
  }

  // 获取热门问题（简化版本）
  static async getHotIssues(limit = 5, storeId = null) {
    try {
      let sql = `
        SELECT 
          SUBSTRING(content, 1, 50) as issue,
          COUNT(*) as count,
          status
        FROM feedback
      `;
      
      const params = [];
      
      if (storeId) {
        sql += ' WHERE store_id = ?';
        params.push(storeId);
      }
      
      sql += `
        GROUP BY SUBSTRING(content, 1, 50), status
        ORDER BY count DESC
        LIMIT ?
      `;
      params.push(limit);
      
      return await query(sql, params);
    } catch (error) {
      console.error('获取热门问题失败:', error);
      throw error;
    }
  }

  // 根据房间ID获取反馈
  static async getByRoomId(roomId) {
    try {
      const sql = `
        SELECT f.*, 
               r.room_number, 
               s.name as store_name
        FROM feedback f
        INNER JOIN rooms r ON f.room_id = r.id
        INNER JOIN stores s ON f.store_id = s.id
        WHERE f.room_id = ?
        ORDER BY f.created_at DESC
      `;
      return await query(sql, [roomId]);
    } catch (error) {
      console.error('获取房间反馈失败:', error);
      throw error;
    }
  }

  // 根据门店ID获取反馈
  static async getByStoreId(storeId) {
    try {
      const sql = `
        SELECT f.*, 
               r.room_number, 
               s.name as store_name
        FROM feedback f
        INNER JOIN rooms r ON f.room_id = r.id
        INNER JOIN stores s ON f.store_id = s.id
        WHERE f.store_id = ?
        ORDER BY f.created_at DESC
      `;
      return await query(sql, [storeId]);
    } catch (error) {
      console.error('获取门店反馈失败:', error);
      throw error;
    }
  }
}

module.exports = Feedback; 