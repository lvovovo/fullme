const { query } = require('../config/database');

class LuopanHotel {
  // 根据开发规则.md定义的有效酒店ID列表
  static getValidHotelIds() {
    return [
      'cngdzhhywb',  // 珠海拱北海印店
      'cngdfsfmgj',  // 港珠澳未来城
      'cngdzhfmjw',  // 鹏瑞·美高影视
      'cngdzhbthf',  // 华发商都店
      'cngdzhashz',  // 中山.悦珑湾店
      'cngdzhfmwk',  // 鹏瑞.富米行政
      'cngdzhfmay',  // 肇庆星岛湖景酒店
      'cngdzqfmxh'   // 肇庆星湖一方店
    ];
  }

  static async findAll() {
    try {
      const validHotelIds = this.getValidHotelIds();
      const placeholders = validHotelIds.map(() => '?').join(',');
      
      const sql = `
        SELECT id, hotel_id, hotel_name, total_rooms, status, 
               created_at, updated_at 
        FROM luopan_hotels 
        WHERE status = 'active' 
        AND hotel_id IN (${placeholders})
        ORDER BY hotel_name
      `;
      const rows = await query(sql, validHotelIds);
      return rows;
    } catch (error) {
      console.error('Error finding all Luopan hotels:', error);
      throw error;
    }
  }

  static async findById(id) {
    try {
      const sql = `
        SELECT id, hotel_id, hotel_name, total_rooms, status, 
               created_at, updated_at 
        FROM luopan_hotels 
        WHERE id = ?
      `;
      const rows = await query(sql, [id]);
      return rows[0] || null;
    } catch (error) {
      console.error('Error finding Luopan hotel by ID:', error);
      throw error;
    }
  }

  static async findByHotelId(hotelId) {
    try {
      const sql = `
        SELECT id, hotel_id, hotel_name, total_rooms, status, 
               created_at, updated_at 
        FROM luopan_hotels 
        WHERE hotel_id = ?
      `;
      const rows = await query(sql, [hotelId]);
      return rows[0] || null;
    } catch (error) {
      console.error('Error finding Luopan hotel by hotel_id:', error);
      throw error;
    }
  }

  static async create(hotelData) {
    try {
      const { hotel_id, hotel_name, total_rooms, status = 'active' } = hotelData;
      const sql = `
        INSERT INTO luopan_hotels (hotel_id, hotel_name, total_rooms, status)
        VALUES (?, ?, ?, ?)
      `;
      const result = await query(sql, [hotel_id, hotel_name, total_rooms, status]);
      return result.lastID;
    } catch (error) {
      console.error('Error creating Luopan hotel:', error);
      throw error;
    }
  }

  static async update(id, hotelData) {
    try {
      const { hotel_name, total_rooms, status } = hotelData;
      const sql = `
        UPDATE luopan_hotels 
        SET hotel_name = ?, total_rooms = ?, status = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `;
      const result = await query(sql, [hotel_name, total_rooms, status, id]);
      return result.changes > 0;
    } catch (error) {
      console.error('Error updating Luopan hotel:', error);
      throw error;
    }
  }

  static async delete(id) {
    try {
      const sql = 'UPDATE luopan_hotels SET status = "inactive" WHERE id = ?';
      const result = await query(sql, [id]);
      return result.changes > 0;
    } catch (error) {
      console.error('Error deleting Luopan hotel:', error);
      throw error;
    }
  }

  static async getHotelCount() {
    try {
      const sql = 'SELECT COUNT(*) as count FROM luopan_hotels WHERE status = "active"';
      const rows = await query(sql);
      return rows[0].count;
    } catch (error) {
      console.error('Error getting hotel count:', error);
      throw error;
    }
  }
}

module.exports = LuopanHotel;