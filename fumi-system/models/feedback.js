const { db } = require('./db');

/**
 * 反馈模型
 */
const Feedback = {
  /**
   * 根据ID获取反馈
   * @param {number} id - 反馈ID
   * @returns {Object|null} - 反馈对象或null
   */
  getById: (id) => {
    return db.prepare(`
      SELECT f.*, r.room_number, s.name as store_name
      FROM feedback f
      JOIN rooms r ON f.room_id = r.id
      JOIN stores s ON r.store_id = s.id
      WHERE f.id = ?
    `).get(id);
  },

  /**
   * 获取所有反馈
   * @returns {Array} - 反馈数组
   */
  getAll: () => {
    return db.prepare(`
      SELECT f.*, r.room_number, s.name as store_name
      FROM feedback f
      JOIN rooms r ON f.room_id = r.id
      JOIN stores s ON r.store_id = s.id
      ORDER BY f.created_at DESC
    `).all();
  },

  /**
   * 根据房间ID获取反馈
   * @param {number} roomId - 房间ID
   * @returns {Array} - 反馈数组
   */
  getByRoomId: (roomId) => {
    return db.prepare(`
      SELECT f.*, r.room_number, s.name as store_name
      FROM feedback f
      JOIN rooms r ON f.room_id = r.id
      JOIN stores s ON r.store_id = s.id
      WHERE f.room_id = ?
      ORDER BY f.created_at DESC
    `).all(roomId);
  },

  /**
   * 根据门店ID获取反馈
   * @param {number} storeId - 门店ID
   * @returns {Array} - 反馈数组
   */
  getByStoreId: (storeId) => {
    return db.prepare(`
      SELECT f.*, r.room_number, s.name as store_name
      FROM feedback f
      JOIN rooms r ON f.room_id = r.id
      JOIN stores s ON r.store_id = s.id
      WHERE s.id = ?
      ORDER BY f.created_at DESC
    `).all(storeId);
  },

  /**
   * 创建新反馈
   * @param {Object} feedbackData - 反馈数据
   * @returns {Object} - 创建结果
   */
  create: (feedbackData) => {
    const { room_id, rating, comment, customer_name, customer_phone, status } = feedbackData;
    
    try {
      const result = db.prepare(`
        INSERT INTO feedback (room_id, rating, comment, customer_name, customer_phone, status)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(room_id, rating, comment, customer_name, customer_phone, status || 'pending');
      
      return { success: true, id: result.lastInsertRowid };
    } catch (err) {
      return { success: false, error: err.message };
    }
  },

  /**
   * 更新反馈状态
   * @param {number} id - 反馈ID
   * @param {string} status - 新状态
   * @returns {Object} - 更新结果
   */
  updateStatus: (id, status) => {
    try {
      const result = db.prepare(`
        UPDATE feedback SET status = ? WHERE id = ?
      `).run(status, id);
      
      return { success: true, changes: result.changes };
    } catch (err) {
      return { success: false, error: err.message };
    }
  },

  /**
   * 删除反馈
   * @param {number} id - 反馈ID
   * @returns {Object} - 删除结果
   */
  delete: (id) => {
    try {
      const result = db.prepare('DELETE FROM feedback WHERE id = ?').run(id);
      return { success: true, changes: result.changes };
    } catch (err) {
      return { success: false, error: err.message };
    }
  },

  /**
   * 获取反馈统计信息
   * @returns {Object} - 统计信息
   */
  getStats: () => {
    const totalCount = db.prepare('SELECT COUNT(*) as count FROM feedback').get().count;
    const pendingCount = db.prepare("SELECT COUNT(*) as count FROM feedback WHERE status = 'pending'").get().count;
    const resolvedCount = db.prepare("SELECT COUNT(*) as count FROM feedback WHERE status = 'resolved'").get().count;
    
    // 获取平均评分
    const avgRating = db.prepare('SELECT AVG(rating) as avg FROM feedback').get();
    
    return {
      totalCount,
      pendingCount,
      resolvedCount,
      avgRating: avgRating.avg || 0
    };
  }
};

module.exports = Feedback; 