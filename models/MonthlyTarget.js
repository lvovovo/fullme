const { query } = require('../config/database');

class MonthlyTarget {
  // 创建或更新月度任务额
  static async upsert(data) {
    const { hotel_id, month, target_amount, notes, created_by } = data;
    
    try {
      // 解析月份字符串 (YYYY-MM) 为年和月
      const [year, monthNum] = month.split('-').map(Number);
      
      // 先查询是否存在
      const existing = await query(
        'SELECT id, target_amount FROM luopan_monthly_targets WHERE hotel_id = ? AND year = ? AND month = ?',
        [hotel_id, year, monthNum]
      );

      if (existing && existing.length > 0) {
        // 更新现有记录
        const result = await query(
          `UPDATE luopan_monthly_targets 
           SET target_amount = ?, description = ?, updated_at = CURRENT_TIMESTAMP
           WHERE hotel_id = ? AND year = ? AND month = ?`,
          [target_amount, notes || null, hotel_id, year, monthNum]
        );
        
        return { success: true, action: 'updated', id: existing[0].id };
      } else {
        // 插入新记录
        const result = await query(
          `INSERT INTO luopan_monthly_targets 
           (hotel_id, year, month, target_amount, description, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
          [hotel_id, year, monthNum, target_amount, notes || null]
        );
        
        return { success: true, action: 'created', id: result.insertId || result.lastID };
      }
    } catch (error) {
      console.error('Upsert monthly target error:', error);
      throw error;
    }
  }

  // 批量保存月度任务额
  static async batchUpsert(targets) {
    const results = [];
    
    for (const target of targets) {
      try {
        const result = await this.upsert(target);
        results.push({ ...target, ...result });
      } catch (error) {
        console.error(`保存任务额失败 (${target.hotel_id}):`, error);
        results.push({ ...target, success: false, error: error.message });
      }
    }
    
    return results;
  }

  // 获取指定月份的任务额
  static async findByMonth(month) {
    try {
      const [year, monthNum] = month.split('-').map(Number);
      
      const sql = `
        SELECT 
          mt.id,
          mt.hotel_id,
          mt.year,
          mt.month,
          mt.target_amount,
          mt.description as notes,
          mt.created_by,
          mt.created_at,
          mt.updated_at,
          h.hotel_name,
          h.total_rooms
        FROM luopan_monthly_targets mt
        LEFT JOIN luopan_hotels h ON mt.hotel_id = h.hotel_id
        WHERE mt.year = ? AND mt.month = ?
        ORDER BY mt.hotel_id
      `;
      
      return await query(sql, [year, monthNum]);
    } catch (error) {
      console.error('Find monthly targets by month error:', error);
      throw error;
    }
  }

  // 获取指定酒店的历史任务额
  static async findByHotel(hotel_id, limit = 12) {
    try {
      const sql = `
        SELECT 
          mt.*,
          h.hotel_name,
          h.total_rooms
        FROM luopan_monthly_targets mt
        LEFT JOIN luopan_hotels h ON mt.hotel_id = h.hotel_id
        WHERE mt.hotel_id = ?
        ORDER BY mt.month DESC
        LIMIT ?
      `;
      
      return await query(sql, [hotel_id, limit]);
    } catch (error) {
      console.error('Find monthly targets by hotel error:', error);
      throw error;
    }
  }

  // 获取历史数据用于参考
  static async getHistoricalData(month) {
    try {
      const [year, monthNum] = month.split('-').map(Number);
      const lastMonth = new Date(year, monthNum - 2, 1); // 上个月
      const lastYearSameMonth = new Date(year - 1, monthNum - 1, 1); // 去年同月
      
      const lastMonthStr = `${lastMonth.getFullYear()}-${String(lastMonth.getMonth() + 1).padStart(2, '0')}`;
      const lastYearStr = `${lastYearSameMonth.getFullYear()}-${String(lastYearSameMonth.getMonth() + 1).padStart(2, '0')}`;
      
      const sql = `
        SELECT 
          h.hotel_id,
          h.hotel_name,
          h.total_rooms,
          COALESCE(lm.total_revenue, 0) as last_month_revenue,
          COALESCE(ly.total_revenue, 0) as same_month_last_year,
          COALESCE(AVG(rs.total_revenue), 0) as avg_daily_revenue,
          COALESCE(AVG(CASE WHEN room.rent_rooms > 0 THEN rs.total_revenue / room.rent_rooms ELSE 0 END), 0) as avg_room_rate
        FROM luopan_hotels h
        LEFT JOIN (
          SELECT hotel_id, SUM(total_revenue) as total_revenue
          FROM luopan_revenue_stats
          WHERE date LIKE ?
          GROUP BY hotel_id
        ) lm ON h.hotel_id = lm.hotel_id
        LEFT JOIN (
          SELECT hotel_id, SUM(total_revenue) as total_revenue
          FROM luopan_revenue_stats
          WHERE date LIKE ?
          GROUP BY hotel_id
        ) ly ON h.hotel_id = ly.hotel_id
        LEFT JOIN luopan_revenue_stats rs ON h.hotel_id = rs.hotel_id 
          AND rs.date >= date('now', '-30 days')
        LEFT JOIN luopan_room_stats room ON h.hotel_id = room.hotel_id 
          AND room.date = rs.date
        WHERE h.status = 'active' AND h.hotel_id LIKE 'cng%'
        GROUP BY h.hotel_id
        ORDER BY h.hotel_name
      `;
      
      const data = await query(sql, [`${lastMonthStr}%`, `${lastYearStr}%`]);
      
      // 转换为对象格式便于前端使用
      const result = {};
      data.forEach(row => {
        result[row.hotel_id] = {
          hotelName: row.hotel_name,
          totalRooms: row.total_rooms,
          lastMonthRevenue: row.last_month_revenue || 0,
          sameMonthLastYear: row.same_month_last_year || 0,
          avgDailyRevenue: row.avg_daily_revenue || 0,
          avgRoomRate: row.avg_room_rate || 0
        };
      });
      
      return result;
    } catch (error) {
      console.error('Get historical data error:', error);
      throw error;
    }
  }

  // 获取任务完成情况
  static async getPerformance(month) {
    try {
      const [year, monthNum] = month.split('-').map(Number);
      const startDate = `${month}-01`;
      const endDate = new Date(year, monthNum, 0).toISOString().split('T')[0]; // 月末
      const today = new Date().toISOString().split('T')[0];
      const actualEndDate = endDate < today ? endDate : today;
      
      const sql = `
        SELECT 
          h.hotel_id,
          h.hotel_name,
          h.total_rooms,
          COALESCE(mt.target_amount, 0) as target_amount,
          COALESCE(SUM(rs.total_revenue), 0) as actual_revenue,
          COUNT(DISTINCT rs.date) as days_with_data,
          CASE 
            WHEN mt.target_amount > 0 
            THEN ROUND(COALESCE(SUM(rs.total_revenue), 0) * 100.0 / mt.target_amount, 2)
            ELSE 0
          END as completion_rate,
          COALESCE(SUM(rs.total_revenue), 0) - COALESCE(mt.target_amount, 0) as revenue_gap
        FROM luopan_hotels h
        LEFT JOIN luopan_monthly_targets mt ON h.hotel_id = mt.hotel_id AND mt.month = ?
        LEFT JOIN luopan_revenue_stats rs ON h.hotel_id = rs.hotel_id 
          AND rs.date >= ? AND rs.date <= ?
        GROUP BY h.hotel_id, h.hotel_name, h.total_rooms, mt.target_amount
        ORDER BY h.hotel_id
      `;
      
      return await query(sql, [month, startDate, actualEndDate]);
    } catch (error) {
      console.error('Get performance data error:', error);
      throw error;
    }
  }

  // 记录历史变更
  static async recordHistory(data) {
    try {
      const sql = `
        INSERT INTO luopan_monthly_targets_history 
        (hotel_id, month, old_target_amount, new_target_amount, changed_by, change_reason, changed_at)
        VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
      `;
      
      await query(sql, [
        data.hotel_id,
        data.month,
        data.old_target_amount,
        data.new_target_amount,
        data.changed_by,
        data.change_reason
      ]);
    } catch (error) {
      console.error('Record history error:', error);
      // 不抛出错误，记录失败不影响主流程
    }
  }

  // 根据上月任务额和系数批量生成新月任务额
  static async generateByCoefficient(fromMonth, toMonth, coefficient) {
    try {
      const fromTargets = await this.findByMonth(fromMonth);
      
      if (!fromTargets || fromTargets.length === 0) {
        throw new Error(`${fromMonth} 没有设定任务额`);
      }
      
      const newTargets = fromTargets.map(target => ({
        hotel_id: target.hotel_id,
        month: toMonth,
        target_amount: Math.round(target.target_amount * coefficient),
        notes: `基于 ${fromMonth} 任务额 × ${coefficient} 系数生成`,
        created_by: 'system'
      }));
      
      return await this.batchUpsert(newTargets);
    } catch (error) {
      console.error('Generate by coefficient error:', error);
      throw error;
    }
  }

  // 删除指定月份的任务额
  static async deleteByMonth(month) {
    try {
      const sql = 'DELETE FROM luopan_monthly_targets WHERE month = ?';
      const result = await query(sql, [month]);
      return { success: true, affected: result.affectedRows || result.changes || 0 };
    } catch (error) {
      console.error('Delete by month error:', error);
      throw error;
    }
  }
}

module.exports = MonthlyTarget;