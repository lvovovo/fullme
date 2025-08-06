const { query } = require('../config/database');

class LuopanRoomStats {
  static async findAll(limit = 100, offset = 0) {
    try {
      const sql = `
        SELECT rs.id, rs.hotel_id, h.hotel_name, rs.date, 
               rs.total_rooms, rs.rent_rooms, rs.occupancy_rate, 
               rs.raw_api_data, rs.sync_time
        FROM luopan_room_stats rs
        LEFT JOIN luopan_hotels h ON rs.hotel_id = h.hotel_id
        ORDER BY rs.date DESC, h.hotel_name
        LIMIT ? OFFSET ?
      `;
      const rows = await query(sql, [limit, offset]);
      return rows;
    } catch (error) {
      console.error('Error finding all room stats:', error);
      throw error;
    }
  }

  static async findByHotelId(hotelId, startDate = null, endDate = null, limit = 100) {
    try {
      let sql = `
        SELECT rs.id, rs.hotel_id, h.hotel_name, rs.date, 
               rs.total_rooms, rs.rent_rooms, rs.occupancy_rate, 
               rs.raw_api_data, rs.sync_time
        FROM luopan_room_stats rs
        LEFT JOIN luopan_hotels h ON rs.hotel_id = h.hotel_id
        WHERE rs.hotel_id = ?
      `;
      const params = [hotelId];

      if (startDate) {
        sql += ' AND rs.date >= ?';
        params.push(startDate);
      }
      if (endDate) {
        sql += ' AND rs.date <= ?';
        params.push(endDate);
      }

      sql += ' ORDER BY rs.date DESC LIMIT ?';
      params.push(limit);

      const rows = await query(sql, params);
      return rows;
    } catch (error) {
      console.error('Error finding room stats by hotel ID:', error);
      throw error;
    }
  }

  static async findByDate(date) {
    try {
      const sql = `
        SELECT rs.id, rs.hotel_id, h.hotel_name, rs.date, 
               rs.total_rooms, rs.rent_rooms, rs.occupancy_rate, 
               rs.raw_api_data, rs.sync_time
        FROM luopan_room_stats rs
        LEFT JOIN luopan_hotels h ON rs.hotel_id = h.hotel_id
        WHERE rs.date = ?
        ORDER BY h.hotel_name
      `;
      const rows = await query(sql, [date]);
      return rows;
    } catch (error) {
      console.error('Error finding room stats by date:', error);
      throw error;
    }
  }

  static async create(statsData) {
    try {
      const { hotel_id, date, total_rooms, rent_rooms, occupancy_rate, raw_api_data } = statsData;
      const sql = `
        INSERT OR REPLACE INTO luopan_room_stats 
        (hotel_id, date, total_rooms, rent_rooms, occupancy_rate, raw_api_data, sync_time)
        VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
      `;
      const result = await query(sql, [hotel_id, date, total_rooms, rent_rooms, occupancy_rate, raw_api_data]);
      return result.lastID;
    } catch (error) {
      console.error('Error creating room stats:', error);
      throw error;
    }
  }

  static async getLatestByHotel() {
    try {
      const sql = `
        SELECT rs.hotel_id, h.hotel_name, rs.date, 
               rs.total_rooms, rs.rent_rooms, rs.occupancy_rate, 
               rs.sync_time
        FROM luopan_room_stats rs
        LEFT JOIN luopan_hotels h ON rs.hotel_id = h.hotel_id
        WHERE rs.date = (
          SELECT MAX(date) FROM luopan_room_stats rs2 
          WHERE rs2.hotel_id = rs.hotel_id
        )
        AND h.status = 'active'
        ORDER BY h.hotel_name
      `;
      const rows = await query(sql);
      return rows;
    } catch (error) {
      console.error('Error getting latest room stats by hotel:', error);
      throw error;
    }
  }

  static async getOccupancyTrend(hotelId, days = 30) {
    try {
      const sql = `
        SELECT date, occupancy_rate, rent_rooms, total_rooms
        FROM luopan_room_stats
        WHERE hotel_id = ?
        AND date >= date('now', '-' || ? || ' days')
        ORDER BY date DESC
        LIMIT ?
      `;
      const rows = await query(sql, [hotelId, days, days]);
      return rows;
    } catch (error) {
      console.error('Error getting occupancy trend:', error);
      throw error;
    }
  }

  static async getAverageOccupancy(hotelId, startDate, endDate) {
    try {
      const sql = `
        SELECT AVG(occupancy_rate) as avg_occupancy,
               AVG(rent_rooms) as avg_rent_rooms,
               COUNT(*) as record_count
        FROM luopan_room_stats
        WHERE hotel_id = ?
        AND date BETWEEN ? AND ?
      `;
      const rows = await query(sql, [hotelId, startDate, endDate]);
      return rows[0];
    } catch (error) {
      console.error('Error getting average occupancy:', error);
      throw error;
    }
  }

  static async delete(id) {
    try {
      const sql = 'DELETE FROM luopan_room_stats WHERE id = ?';
      const result = await query(sql, [id]);
      return result.changes > 0;
    } catch (error) {
      console.error('Error deleting room stats:', error);
      throw error;
    }
  }
}

module.exports = LuopanRoomStats;