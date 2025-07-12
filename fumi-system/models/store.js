const { db } = require('./db');

/**
 * 门店模型
 */
const Store = {
  /**
   * 根据ID获取门店
   * @param {number} id - 门店ID
   * @returns {Object|null} - 门店对象或null
   */
  getById: (id) => {
    return db.prepare('SELECT * FROM stores WHERE id = ?').get(id);
  },

  /**
   * 获取所有门店
   * @returns {Array} - 门店数组
   */
  getAll: () => {
    return db.prepare('SELECT * FROM stores ORDER BY id').all();
  },

  /**
   * 创建新门店
   * @param {Object} storeData - 门店数据
   * @returns {Object} - 创建结果
   */
  create: (storeData) => {
    const { name, address, phone, manager } = storeData;
    
    try {
      const result = db.prepare(`
        INSERT INTO stores (name, address, phone, manager)
        VALUES (?, ?, ?, ?)
      `).run(name, address, phone, manager);
      
      return { success: true, id: result.lastInsertRowid };
    } catch (err) {
      return { success: false, error: err.message };
    }
  },

  /**
   * 更新门店信息
   * @param {number} id - 门店ID
   * @param {Object} storeData - 门店数据
   * @returns {Object} - 更新结果
   */
  update: (id, storeData) => {
    const { name, address, phone, manager } = storeData;
    
    try {
      const result = db.prepare(`
        UPDATE stores SET name = ?, address = ?, phone = ?, manager = ? 
        WHERE id = ?
      `).run(name, address, phone, manager, id);
      
      return { success: true, changes: result.changes };
    } catch (err) {
      return { success: false, error: err.message };
    }
  },

  /**
   * 删除门店
   * @param {number} id - 门店ID
   * @returns {Object} - 删除结果
   */
  delete: (id) => {
    try {
      const result = db.prepare('DELETE FROM stores WHERE id = ?').run(id);
      return { success: true, changes: result.changes };
    } catch (err) {
      return { success: false, error: err.message };
    }
  },

  /**
   * 获取门店的房间数量
   * @param {number} storeId - 门店ID
   * @returns {number} - 房间数量
   */
  getRoomCount: (storeId) => {
    const result = db.prepare('SELECT COUNT(*) as count FROM rooms WHERE store_id = ?').get(storeId);
    return result.count;
  },

  /**
   * 获取门店的反馈数量
   * @param {number} storeId - 门店ID
   * @returns {number} - 反馈数量
   */
  getFeedbackCount: (storeId) => {
    const result = db.prepare(`
      SELECT COUNT(*) as count FROM feedback 
      JOIN rooms ON feedback.room_id = rooms.id 
      WHERE rooms.store_id = ?
    `).get(storeId);
    return result.count;
  },

  /**
   * 获取门店统计信息
   * @param {number} storeId - 门店ID
   * @returns {Object} - 统计信息
   */
  getStats: (storeId) => {
    const roomCount = Store.getRoomCount(storeId);
    const feedbackCount = Store.getFeedbackCount(storeId);
    
    // 获取平均评分
    const avgRating = db.prepare(`
      SELECT AVG(rating) as avg FROM feedback 
      JOIN rooms ON feedback.room_id = rooms.id 
      WHERE rooms.store_id = ?
    `).get(storeId);
    
    return {
      roomCount,
      feedbackCount,
      avgRating: avgRating.avg || 0
    };
  }
};

module.exports = Store; 