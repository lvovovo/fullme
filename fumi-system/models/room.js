const { db } = require('./db');
const QRCode = require('qrcode');
const path = require('path');
const fs = require('fs');

/**
 * 房间模型
 */
const Room = {
  /**
   * 根据ID获取房间
   * @param {number} id - 房间ID
   * @returns {Object|null} - 房间对象或null
   */
  getById: (id) => {
    return db.prepare(`
      SELECT r.*, s.name as store_name 
      FROM rooms r
      JOIN stores s ON r.store_id = s.id
      WHERE r.id = ?
    `).get(id);
  },

  /**
   * 获取所有房间
   * @returns {Array} - 房间数组
   */
  getAll: () => {
    return db.prepare(`
      SELECT r.*, s.name as store_name 
      FROM rooms r
      JOIN stores s ON r.store_id = s.id
      ORDER BY r.store_id, r.room_number
    `).all();
  },

  /**
   * 根据门店ID获取房间
   * @param {number} storeId - 门店ID
   * @returns {Array} - 房间数组
   */
  getByStoreId: (storeId) => {
    return db.prepare(`
      SELECT r.*, s.name as store_name 
      FROM rooms r
      JOIN stores s ON r.store_id = s.id
      WHERE r.store_id = ?
      ORDER BY r.room_number
    `).all(storeId);
  },

  /**
   * 创建新房间
   * @param {Object} roomData - 房间数据
   * @returns {Object} - 创建结果
   */
  create: (roomData) => {
    const { room_number, store_id, floor, type, status } = roomData;
    
    try {
      const result = db.prepare(`
        INSERT INTO rooms (room_number, store_id, floor, type, status)
        VALUES (?, ?, ?, ?, ?)
      `).run(room_number, store_id, floor, type, status || 'available');
      
      return { success: true, id: result.lastInsertRowid };
    } catch (err) {
      return { success: false, error: err.message };
    }
  },

  /**
   * 更新房间信息
   * @param {number} id - 房间ID
   * @param {Object} roomData - 房间数据
   * @returns {Object} - 更新结果
   */
  update: (id, roomData) => {
    const { room_number, store_id, floor, type, status } = roomData;
    
    try {
      const result = db.prepare(`
        UPDATE rooms 
        SET room_number = ?, store_id = ?, floor = ?, type = ?, status = ?
        WHERE id = ?
      `).run(room_number, store_id, floor, type, status, id);
      
      return { success: true, changes: result.changes };
    } catch (err) {
      return { success: false, error: err.message };
    }
  },

  /**
   * 删除房间
   * @param {number} id - 房间ID
   * @returns {Object} - 删除结果
   */
  delete: (id) => {
    try {
      const result = db.prepare('DELETE FROM rooms WHERE id = ?').run(id);
      return { success: true, changes: result.changes };
    } catch (err) {
      return { success: false, error: err.message };
    }
  },

  /**
   * 获取房间的反馈数量
   * @param {number} roomId - 房间ID
   * @returns {number} - 反馈数量
   */
  getFeedbackCount: (roomId) => {
    const result = db.prepare('SELECT COUNT(*) as count FROM feedback WHERE room_id = ?').get(roomId);
    return result.count;
  },

  /**
   * 生成房间反馈二维码
   * @param {number} roomId - 房间ID
   * @param {string} baseUrl - 基础URL
   * @returns {Promise<string>} - 二维码数据URL
   */
  generateQRCode: async (roomId, baseUrl) => {
    const feedbackUrl = `${baseUrl}/public/feedback/${roomId}`;
    
    // 确保目录存在
    const qrDir = path.join(__dirname, '..', 'public', 'qrcodes');
    if (!fs.existsSync(qrDir)) {
      fs.mkdirSync(qrDir, { recursive: true });
    }
    
    // 生成QR码
    try {
      const dataUrl = await QRCode.toDataURL(feedbackUrl);
      return dataUrl;
    } catch (err) {
      console.error('生成二维码失败:', err);
      return null;
    }
  }
};

module.exports = Room; 