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
  static async updateStatus(feedbackId, status, handlerData = null) {
    try {
      let sql, params;
      
      if (handlerData) {
        // 如果有处理人信息，更新处理人和状态
        const { openid, name } = handlerData;
        sql = `
          UPDATE feedback 
          SET status = ?, handler_openid = ?, handler_name = ?, 
              handled_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP 
          WHERE id = ?
        `;
        params = [status, openid, name, feedbackId];
      } else {
        // 只更新状态
        sql = `
          UPDATE feedback 
          SET status = ?, updated_at = CURRENT_TIMESTAMP 
          WHERE id = ?
        `;
        params = [status, feedbackId];
      }
      
      await query(sql, params);
      return true;
    } catch (error) {
      console.error('更新反馈状态失败:', error);
      throw error;
    }
  }

  // 标记反馈为已完成
  static async markCompleted(feedbackId, handlerOpenid) {
    try {
      const sql = `
        UPDATE feedback 
        SET status = 'completed', completed_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
        WHERE id = ? AND handler_openid = ?
      `;
      const result = await query(sql, [feedbackId, handlerOpenid]);
      return result.affectedRows > 0;
    } catch (error) {
      console.error('标记反馈完成失败:', error);
      throw error;
    }
  }

  // 接单处理反馈
  static async takeOrder(feedbackId, handlerData) {
    try {
      const { openid, name } = handlerData;
      
      // 检查反馈是否存在且状态为received
      const checkSql = `
        SELECT id, status FROM feedback WHERE id = ? AND status = 'received'
      `;
      const existing = await query(checkSql, [feedbackId]);
      
      if (existing.length === 0) {
        throw new Error('反馈不存在或已被处理');
      }

      // 更新为处理中状态
      const updateSql = `
        UPDATE feedback 
        SET status = 'processing', handler_openid = ?, handler_name = ?, 
            handled_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `;
      await query(updateSql, [openid, name, feedbackId]);
      
      // 记录操作日志
      await this.addLog(feedbackId, openid, name, 'take_order', 'received', 'processing', '接单处理');
      
      return true;
    } catch (error) {
      console.error('接单失败:', error);
      throw error;
    }
  }

  // 添加操作日志
  static async addLog(feedbackId, operatorOpenid, operatorName, action, oldStatus, newStatus, remarks = '') {
    try {
      const sql = `
        INSERT INTO feedback_logs (feedback_id, openid, operator_name, action, old_status, new_status, remarks)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `;
      await query(sql, [feedbackId, operatorOpenid, operatorName, action, oldStatus, newStatus, remarks]);
    } catch (error) {
      console.error('添加操作日志失败:', error);
      // 日志记录失败不抛出异常，避免影响主要业务流程
    }
  }

  // 获取反馈的操作日志
  static async getLogs(feedbackId) {
    try {
      const sql = `
        SELECT * FROM feedback_logs 
        WHERE feedback_id = ? 
        ORDER BY created_at DESC
      `;
      return await query(sql, [feedbackId]);
    } catch (error) {
      console.error('获取反馈日志失败:', error);
      throw error;
    }
  }

  // 获取指定处理人的反馈列表
  static async getByHandler(handlerOpenid, status = null) {
    try {
      let sql = `
        SELECT f.*, 
               r.room_number, 
               s.name as store_name
        FROM feedback f
        INNER JOIN rooms r ON f.room_id = r.id
        INNER JOIN stores s ON r.store_id = s.id
        WHERE f.handler_openid = ?
      `;
      const params = [handlerOpenid];

      if (status) {
        sql += ' AND f.status = ?';
        params.push(status);
      }

      sql += ' ORDER BY f.updated_at DESC';

      return await query(sql, params);
    } catch (error) {
      console.error('获取处理人反馈列表失败:', error);
      throw error;
    }
  }

  // 获取待处理的反馈数量（按门店）
  static async getPendingCountByStore(storeId) {
    try {
      const sql = `
        SELECT COUNT(*) as count
        FROM feedback f
        INNER JOIN rooms r ON f.room_id = r.id
        WHERE r.store_id = ? AND f.status = 'received'
      `;
      const result = await query(sql, [storeId]);
      return result[0].count;
    } catch (error) {
      console.error('获取门店待处理反馈数量失败:', error);
      throw error;
    }
  }

  // 获取处理中的反馈数量（按门店）
  static async getProcessingCountByStore(storeId) {
    try {
      const sql = `
        SELECT COUNT(*) as count
        FROM feedback f
        INNER JOIN rooms r ON f.room_id = r.id
        WHERE r.store_id = ? AND f.status = 'processing'
      `;
      const result = await query(sql, [storeId]);
      return result[0].count;
    } catch (error) {
      console.error('获取门店处理中反馈数量失败:', error);
      throw error;
    }
  }

  // 根据ID获取反馈（扩展版本，包含日志）
  static async findByIdWithLogs(id) {
    try {
      const feedback = await this.findById(id);
      if (!feedback) {
        return null;
      }
      
      const logs = await this.getLogs(id);
      feedback.logs = logs;
      
      return feedback;
    } catch (error) {
      console.error('查找反馈（含日志）失败:', error);
      throw error;
    }
  }

  // 批量更新状态（用于批量操作）
  static async batchUpdateStatus(feedbackIds, status, handlerData = null) {
    try {
      if (!Array.isArray(feedbackIds) || feedbackIds.length === 0) {
        throw new Error('反馈ID列表不能为空');
      }

      const placeholders = feedbackIds.map(() => '?').join(',');
      let sql, params;

      if (handlerData) {
        const { openid, name } = handlerData;
        sql = `
          UPDATE feedback 
          SET status = ?, handler_openid = ?, handler_name = ?, 
              handled_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP 
          WHERE id IN (${placeholders})
        `;
        params = [status, openid, name, ...feedbackIds];
      } else {
        sql = `
          UPDATE feedback 
          SET status = ?, updated_at = CURRENT_TIMESTAMP 
          WHERE id IN (${placeholders})
        `;
        params = [status, ...feedbackIds];
      }

      const result = await query(sql, params);
      return result.affectedRows;
    } catch (error) {
      console.error('批量更新反馈状态失败:', error);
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