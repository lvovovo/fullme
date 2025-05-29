const { query } = require('../config/database');
const QRCode = require('qrcode');
const { v4: uuidv4 } = require('uuid');

class Room {
  // 获取所有房间（带门店信息）
  static async getAll(storeId = null, status = null) {
    try {
      let sql = `
        SELECT r.*, s.name as store_name
        FROM rooms r
        INNER JOIN stores s ON r.store_id = s.id
      `;
      
      const params = [];
      const conditions = [];

      if (storeId) {
        conditions.push('r.store_id = ?');
        params.push(storeId);
      }

      if (status) {
        conditions.push('r.status = ?');
        params.push(status);
      }

      if (conditions.length > 0) {
        sql += ' WHERE ' + conditions.join(' AND ');
      }

      sql += ' ORDER BY s.name, r.room_number';

      return await query(sql, params);
    } catch (error) {
      console.error('获取房间列表失败:', error);
      throw error;
    }
  }

  // 根据ID获取房间
  static async findById(id) {
    try {
      const sql = `
        SELECT r.*, s.name as store_name
        FROM rooms r
        INNER JOIN stores s ON r.store_id = s.id
        WHERE r.id = ?
      `;
      const rooms = await query(sql, [id]);
      return rooms.length > 0 ? rooms[0] : null;
    } catch (error) {
      console.error('查找房间失败:', error);
      throw error;
    }
  }

  // 根据二维码查找房间
  static async findByQRCode(qrcode) {
    try {
      const sql = `
        SELECT r.*, s.name as store_name, s.id as store_id
        FROM rooms r
        INNER JOIN stores s ON r.store_id = s.id
        WHERE r.qr_code_data = ?
      `;
      const rooms = await query(sql, [qrcode]);
      return rooms.length > 0 ? rooms[0] : null;
    } catch (error) {
      console.error('根据二维码查找房间失败:', error);
      throw error;
    }
  }

  // 根据令牌查找房间（用于反馈页面）
  static async findByToken(token) {
    try {
      const sql = `
        SELECT r.*, s.name as store_name
        FROM rooms r
        INNER JOIN stores s ON r.store_id = s.id
        WHERE r.qr_code_data = ?
      `;
      const rooms = await query(sql, [token]);
      return rooms.length > 0 ? rooms[0] : null;
    } catch (error) {
      console.error('根据令牌查找房间失败:', error);
      throw error;
    }
  }

  // 创建房间
  static async create(roomData) {
    try {
      const { store_id, room_number, status = 'available' } = roomData;
      
      const sql = `
        INSERT INTO rooms (store_id, room_number, status, created_at, updated_at)
        VALUES (?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
      `;
      
      const result = await query(sql, [store_id, room_number, status]);
      return result.insertId;
    } catch (error) {
      console.error('创建房间失败:', error);
      if (error.message && error.message.includes('UNIQUE')) {
        throw new Error('该门店已存在相同房间号');
      }
      throw error;
    }
  }

  // 更新房间
  static async update(roomId, roomData) {
    try {
      const { room_number, status } = roomData;
      
      const sql = `
        UPDATE rooms 
        SET room_number = COALESCE(?, room_number),
            status = COALESCE(?, status),
            updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `;
      
      await query(sql, [room_number, status, roomId]);
      return true;
    } catch (error) {
      console.error('更新房间失败:', error);
      if (error.message && error.message.includes('UNIQUE')) {
        throw new Error('该门店已存在相同房间号');
      }
      throw error;
    }
  }

  // 删除房间
  static async delete(roomId) {
    try {
      // 先删除关联的反馈记录，然后删除房间
      const deleteFeedbackSql = 'DELETE FROM feedback WHERE room_id = ?';
      await query(deleteFeedbackSql, [roomId]);

      const sql = 'DELETE FROM rooms WHERE id = ?';
      await query(sql, [roomId]);
      return true;
    } catch (error) {
      console.error('删除房间失败:', error);
      throw error;
    }
  }

  // 获取房间统计信息
  static async getStats(storeId = null) {
    try {
      let sql = `
        SELECT 
          status,
          COUNT(*) as count
        FROM rooms
      `;
      
      const params = [];
      if (storeId) {
        sql += ' WHERE store_id = ?';
        params.push(storeId);
      }
      
      sql += ' GROUP BY status';
      
      const results = await query(sql, params);
      
      // 格式化统计结果
      const stats = {
        total: 0,
        available: 0,
        occupied: 0,
        maintenance: 0
      };
      
      results.forEach(row => {
        stats[row.status] = row.count;
        stats.total += row.count;
      });
      
      return stats;
    } catch (error) {
      console.error('获取房间统计失败:', error);
      throw error;
    }
  }

  // 生成房间二维码
  static async generateQRCode(roomId) {
    try {
      const room = await this.findById(roomId);
      if (!room) {
        throw new Error('房间不存在');
      }

      // 生成唯一的二维码数据
      const qrCodeData = uuidv4();
      const baseUrl = process.env.BASE_URL || 'http://localhost:3000';
      const feedbackUrl = `${baseUrl}/public/feedback/${qrCodeData}`;

      // 生成二维码图片
      const qrCodeImage = await QRCode.toDataURL(feedbackUrl, {
        width: 300,
        margin: 2,
        color: {
          dark: '#000000',
          light: '#FFFFFF'
        }
      });

      // 更新房间的二维码数据
      const updateSql = `
        UPDATE rooms 
        SET qr_code_data = ?, updated_at = CURRENT_TIMESTAMP 
        WHERE id = ?
      `;
      await query(updateSql, [qrCodeData, roomId]);

      return {
        roomId: room.id,
        roomNumber: room.room_number,
        storeName: room.store_name,
        qrCodeData,
        qrCodeImage,
        feedbackUrl
      };
    } catch (error) {
      console.error('生成二维码失败:', error);
      throw error;
    }
  }

  // 批量生成二维码
  static async generateBatchQRCodes(roomIds, baseUrl) {
    try {
      const qrDataList = [];
      
      for (const roomId of roomIds) {
        try {
          const qrData = await this.generateQRCode(roomId, baseUrl);
          qrDataList.push(qrData);
        } catch (error) {
          console.error(`生成房间 ${roomId} 二维码失败:`, error);
          qrDataList.push({
            roomId,
            error: error.message
          });
        }
      }
      
      return qrDataList;
    } catch (error) {
      console.error('批量生成二维码失败:', error);
      throw error;
    }
  }

  // 更新房间状态
  static async updateStatus(roomId, status) {
    try {
      const sql = `
        UPDATE rooms 
        SET status = ?, updated_at = CURRENT_TIMESTAMP 
        WHERE id = ?
      `;
      await query(sql, [status, roomId]);
      return true;
    } catch (error) {
      console.error('更新房间状态失败:', error);
      throw error;
    }
  }

  // 批量更新房间状态
  static async batchUpdateStatus(roomIds, status) {
    try {
      if (!Array.isArray(roomIds) || roomIds.length === 0) {
        throw new Error('房间ID列表不能为空');
      }

      const placeholders = roomIds.map(() => '?').join(',');
      const sql = `
        UPDATE rooms 
        SET status = ?, updated_at = CURRENT_TIMESTAMP 
        WHERE id IN (${placeholders})
      `;
      
      await query(sql, [status, ...roomIds]);
      return true;
    } catch (error) {
      console.error('批量更新房间状态失败:', error);
      throw error;
    }
  }
}

module.exports = Room; 