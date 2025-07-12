const { query } = require('../config/database');

class Store {
  // 获取所有门店
  static async getAll() {
    try {
      const sql = `
        SELECT s.*, 
               COUNT(r.id) as room_count,
               COUNT(CASE WHEN r.status = 'available' THEN 1 END) as available_rooms,
               COUNT(CASE WHEN r.status = 'occupied' THEN 1 END) as occupied_rooms,
               COUNT(CASE WHEN r.status = 'maintenance' THEN 1 END) as maintenance_rooms
        FROM stores s
        LEFT JOIN rooms r ON s.id = r.store_id
        GROUP BY s.id
        ORDER BY s.created_at DESC
      `;
      return await query(sql);
    } catch (error) {
      console.error('获取门店列表失败:', error);
      throw error;
    }
  }

  // 根据ID获取门店
  static async findById(id) {
    try {
      const sql = 'SELECT * FROM stores WHERE id = ?';
      const stores = await query(sql, [id]);
      return stores.length > 0 ? stores[0] : null;
    } catch (error) {
      console.error('查找门店失败:', error);
      throw error;
    }
  }

  // 创建新门店
  static async create(storeData) {
    try {
      const { name } = storeData;
      const sql = `
        INSERT INTO stores (name) 
        VALUES (?)
      `;
      
      const result = await query(sql, [name]);
      return result.insertId;
    } catch (error) {
      console.error('创建门店失败:', error);
      throw error;
    }
  }

  // 更新门店信息
  static async update(id, storeData) {
    try {
      const { name } = storeData;
      const sql = `
        UPDATE stores 
        SET name = ?, updated_at = CURRENT_TIMESTAMP 
        WHERE id = ?
      `;
      
      await query(sql, [name, id]);
      return true;
    } catch (error) {
      console.error('更新门店失败:', error);
      throw error;
    }
  }

  // 删除门店
  static async delete(id) {
    try {
      // 检查是否有关联的房间
      const roomCountSql = 'SELECT COUNT(*) as count FROM rooms WHERE store_id = ?';
      const roomResult = await query(roomCountSql, [id]);
      
      if (roomResult[0].count > 0) {
        throw new Error('无法删除门店：该门店下还有房间记录');
      }

      const sql = 'DELETE FROM stores WHERE id = ?';
      await query(sql, [id]);
      return true;
    } catch (error) {
      console.error('删除门店失败:', error);
      throw error;
    }
  }

  // 获取门店的房间统计
  static async getRoomStats(storeId) {
    try {
      const sql = `
        SELECT 
          status,
          COUNT(*) as count
        FROM rooms 
        WHERE store_id = ?
        GROUP BY status
      `;
      
      const stats = await query(sql, [storeId]);
      
      // 格式化统计数据
      const result = {
        total: 0,
        available: 0,
        occupied: 0,
        maintenance: 0
      };

      stats.forEach(stat => {
        result[stat.status] = stat.count;
        result.total += stat.count;
      });

      return result;
    } catch (error) {
      console.error('获取房间统计失败:', error);
      throw error;
    }
  }

  // 获取门店的最近反馈
  static async getRecentFeedback(storeId, limit = 5) {
    try {
      const sql = `
        SELECT f.*, r.room_number
        FROM feedback f
        INNER JOIN rooms r ON f.room_id = r.id
        WHERE f.store_id = ?
        ORDER BY f.created_at DESC
        LIMIT ?
      `;
      
      return await query(sql, [storeId, limit]);
    } catch (error) {
      console.error('获取最近反馈失败:', error);
      throw error;
    }
  }

  // 搜索门店
  static async search(keyword) {
    try {
      const sql = `
        SELECT s.*, 
               COUNT(r.id) as room_count
        FROM stores s
        LEFT JOIN rooms r ON s.id = r.store_id
        WHERE s.name LIKE ? OR s.address LIKE ?
        GROUP BY s.id
        ORDER BY s.created_at DESC
      `;
      
      const searchTerm = `%${keyword}%`;
      return await query(sql, [searchTerm, searchTerm]);
    } catch (error) {
      console.error('搜索门店失败:', error);
      throw error;
    }
  }
}

module.exports = Store; 