const { query } = require('../config/database');

class LuopanRevenueStats {
  static async findAll(limit = 100, offset = 0) {
    try {
      const sql = `
        SELECT rs.id, rs.hotel_id, h.hotel_name, rs.date, 
               rs.total_revenue, rs.room_fee_revenue, rs.extra_revenue,
               rs.hourly_room_revenue, rs.raw_api_data, rs.sync_time
        FROM luopan_revenue_stats rs
        LEFT JOIN luopan_hotels h ON rs.hotel_id = h.hotel_id
        ORDER BY rs.date DESC, h.hotel_name
        LIMIT ? OFFSET ?
      `;
      const rows = await query(sql, [limit, offset]);
      return rows;
    } catch (error) {
      console.error('Error finding all revenue stats:', error);
      throw error;
    }
  }

  static async findByHotelId(hotelId, startDate = null, endDate = null, limit = 100) {
    try {
      let sql = `
        SELECT rs.id, rs.hotel_id, h.hotel_name, rs.date, 
               rs.total_revenue, rs.room_fee_revenue, rs.extra_revenue,
               rs.hourly_room_revenue, rs.raw_api_data, rs.sync_time
        FROM luopan_revenue_stats rs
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
      console.error('Error finding revenue stats by hotel ID:', error);
      throw error;
    }
  }

  static async findByDate(date) {
    try {
      const sql = `
        SELECT rs.id, rs.hotel_id, h.hotel_name, rs.date, 
               rs.total_revenue, rs.room_fee_revenue, rs.extra_revenue,
               rs.hourly_room_revenue, rs.raw_api_data, rs.sync_time
        FROM luopan_revenue_stats rs
        LEFT JOIN luopan_hotels h ON rs.hotel_id = h.hotel_id
        WHERE rs.date = ?
        ORDER BY h.hotel_name
      `;
      const rows = await query(sql, [date]);
      return rows;
    } catch (error) {
      console.error('Error finding revenue stats by date:', error);
      throw error;
    }
  }

  static async create(statsData) {
    try {
      const { hotel_id, date, total_revenue, raw_api_data } = statsData;
      const sql = `
        INSERT OR REPLACE INTO luopan_revenue_stats 
        (hotel_id, date, total_revenue, raw_api_data, sync_time)
        VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
      `;
      const result = await query(sql, [hotel_id, date, total_revenue, raw_api_data]);
      return result.lastID;
    } catch (error) {
      console.error('Error creating revenue stats:', error);
      throw error;
    }
  }

  static async getLatestByHotel() {
    try {
      const sql = `
        SELECT rs.hotel_id, h.hotel_name, rs.date, 
               rs.total_revenue, rs.sync_time
        FROM luopan_revenue_stats rs
        LEFT JOIN luopan_hotels h ON rs.hotel_id = h.hotel_id
        WHERE rs.date = (
          SELECT MAX(date) FROM luopan_revenue_stats rs2 
          WHERE rs2.hotel_id = rs.hotel_id
        )
        ORDER BY h.hotel_name
      `;
      const rows = await query(sql);
      return rows;
    } catch (error) {
      console.error('Error getting latest revenue stats by hotel:', error);
      throw error;
    }
  }

  static async getRevenueTrend(hotelId, days = 30) {
    try {
      // 修复日期范围计算逻辑：
      // 问题：原来使用 date('now', '-' || ? || ' days') 会包含今天和未来日期
      // 解决：从昨天开始往前推指定天数，只包含已生效的日期
      // 例如：查询7天数据 = 昨天起往前7天 = 昨天、前天、大前天...共7天
      const sql = `
        SELECT date, total_revenue
        FROM luopan_revenue_stats
        WHERE hotel_id = ?
        AND date <= date('now', '-1 day')
        AND date >= date('now', '-1 day', '-' || (? - 1) || ' days')
        ORDER BY date DESC
        LIMIT ?
      `;
      const rows = await query(sql, [hotelId, days, days]);
      return rows;
    } catch (error) {
      console.error('Error getting revenue trend:', error);
      throw error;
    }
  }

  static async getTotalRevenue(hotelId, startDate, endDate) {
    try {
      const sql = `
        SELECT SUM(total_revenue) as total_revenue,
               AVG(total_revenue) as avg_daily_revenue,
               COUNT(*) as record_count
        FROM luopan_revenue_stats
        WHERE hotel_id = ?
        AND date BETWEEN ? AND ?
      `;
      const rows = await query(sql, [hotelId, startDate, endDate]);
      return rows[0];
    } catch (error) {
      console.error('Error getting total revenue:', error);
      throw error;
    }
  }

  static async getMonthlyRevenue(year, month) {
    try {
      const sql = `
        SELECT rs.hotel_id, h.hotel_name, 
               SUM(rs.total_revenue) as monthly_revenue,
               COUNT(*) as days_count
        FROM luopan_revenue_stats rs
        LEFT JOIN luopan_hotels h ON rs.hotel_id = h.hotel_id
        WHERE strftime('%Y', rs.date) = ? 
        AND strftime('%m', rs.date) = ?
        GROUP BY rs.hotel_id, h.hotel_name
        ORDER BY monthly_revenue DESC
      `;
      const rows = await query(sql, [year.toString(), month.toString().padStart(2, '0')]);
      return rows;
    } catch (error) {
      console.error('Error getting monthly revenue:', error);
      throw error;
    }
  }

  static async delete(id) {
    try {
      const sql = 'DELETE FROM luopan_revenue_stats WHERE id = ?';
      const result = await query(sql, [id]);
      return result.changes > 0;
    } catch (error) {
      console.error('Error deleting revenue stats:', error);
      throw error;
    }
  }
}

module.exports = LuopanRevenueStats;