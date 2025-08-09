const MonthlyTarget = require('../../models/MonthlyTarget');
const SeasonalFactor = require('../../models/SeasonalFactor');
const RPBenchmark = require('../../models/RPBenchmark');
const SmartBackfillService = require('../../services/SmartBackfillService');
const { query } = require('../../config/database');

/**
 * 月度任务API控制器 - 增强版
 */
class MonthlyTargetsApiController {

  // ========================================
  // RP计算相关接口
  // ========================================

  /**
   * RP值计算
   * GET /api/luopan/rp/calculate
   */
  static async calculateRP(req, res) {
    try {
      const { targetAmount, month, hotelId } = req.query;

      if (!targetAmount || !month) {
        return res.status(400).json({
          success: false,
          message: '缺少必需参数: targetAmount, month'
        });
      }

      // 获取房间数
      let totalRooms = 100; // 默认值
      if (hotelId) {
        try {
          const hotelSql = `SELECT total_rooms FROM luopan_hotels WHERE hotel_id = ?`;
          const hotelData = await query(hotelSql, [hotelId]);
          if (hotelData && hotelData[0] && hotelData[0].total_rooms > 0) {
            totalRooms = hotelData[0].total_rooms;
          }
        } catch (error) {
          console.warn('获取酒店房间数失败，使用默认值:', error.message);
        }
      }

      // 计算RP值
      const [year, monthNum] = month.split('-').map(Number);
      const daysInMonth = new Date(year, monthNum, 0).getDate();
      const rpValue = Math.round((targetAmount / daysInMonth / totalRooms) * 100) / 100;

      // 获取基准值并验证
      const validation = await RPBenchmark.validateRP(rpValue);

      res.json({
        success: true,
        rpValue,
        calculation: {
          targetAmount: parseFloat(targetAmount),
          daysInMonth,
          totalRooms,
          formula: 'targetAmount / daysInMonth / totalRooms'
        },
        validation: validation,
        isOptimal: validation.status === 'optimal'
      });

    } catch (error) {
      console.error('RP计算失败:', error);
      res.status(500).json({
        success: false,
        message: 'RP计算失败',
        error: error.message
      });
    }
  }

  /**
   * RP分析报告
   * GET /api/luopan/rp/analysis
   */
  static async getRPAnalysis(req, res) {
    try {
      const { months, hotelIds } = req.query;
      
      let whereConditions = [];
      let params = [];

      // 构建查询条件
      if (months) {
        const monthList = Array.isArray(months) ? months : [months];
        const monthConditions = monthList.map(m => {
          const [year, monthNum] = m.split('-').map(Number);
          return '(mt.year = ? AND mt.month = ?)';
        });
        whereConditions.push(`(${monthConditions.join(' OR ')})`);
        
        monthList.forEach(m => {
          const [year, monthNum] = m.split('-').map(Number);
          params.push(year, monthNum);
        });
      }

      if (hotelIds) {
        const hotelList = Array.isArray(hotelIds) ? hotelIds : [hotelIds];
        const placeholders = hotelList.map(() => '?').join(',');
        whereConditions.push(`mt.hotel_id IN (${placeholders})`);
        params.push(...hotelList);
      }

      const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

      // 查询数据
      const sql = `
        SELECT 
          mt.hotel_id,
          h.hotel_name,
          mt.year,
          mt.month,
          printf('%04d-%02d', mt.year, mt.month) as month_str,
          mt.target_amount,
          mt.rp_value,
          mt.confidence_score,
          h.total_rooms,
          rb.min_rp,
          rb.max_rp,
          rb.optimal_rp_min,
          rb.optimal_rp_max
        FROM luopan_monthly_targets mt
        LEFT JOIN luopan_hotels h ON mt.hotel_id = h.hotel_id
        LEFT JOIN luopan_rp_benchmarks rb ON rb.hotel_category = COALESCE(h.hotel_category, 'standard')
        ${whereClause}
        AND mt.rp_value > 0
        ORDER BY mt.year, mt.month, mt.hotel_id
      `;

      const data = await query(sql, params);

      if (!data || data.length === 0) {
        return res.json({
          success: true,
          summary: {
            totalRecords: 0,
            averageRP: 0,
            minRP: 0,
            maxRP: 0,
            optimalCount: 0,
            warningCount: 0,
            dangerCount: 0
          },
          distribution: {},
          trends: []
        });
      }

      // 计算汇总统计
      const rpValues = data.map(d => d.rp_value);
      const summary = {
        totalRecords: data.length,
        averageRP: Math.round((rpValues.reduce((sum, rp) => sum + rp, 0) / rpValues.length) * 100) / 100,
        minRP: Math.min(...rpValues),
        maxRP: Math.max(...rpValues),
        optimalCount: 0,
        goodCount: 0,
        warningCount: 0,
        dangerCount: 0
      };

      // 分布统计
      const distribution = {
        '0-150': 0,
        '150-200': 0,
        '200-250': 0,
        '250-300': 0,
        '300-350': 0,
        '350+': 0
      };

      // 状态统计
      data.forEach(record => {
        const rp = record.rp_value;
        
        // RP分布
        if (rp <= 150) distribution['0-150']++;
        else if (rp <= 200) distribution['150-200']++;
        else if (rp <= 250) distribution['200-250']++;
        else if (rp <= 300) distribution['250-300']++;
        else if (rp <= 350) distribution['300-350']++;
        else distribution['350+']++;

        // 状态统计
        if (rp >= record.optimal_rp_min && rp <= record.optimal_rp_max) {
          summary.optimalCount++;
        } else if (rp >= record.min_rp && rp <= record.max_rp) {
          summary.goodCount++;
        } else if (rp > record.max_rp) {
          summary.warningCount++;
        } else {
          summary.dangerCount++;
        }
      });

      // 趋势分析（按月份）
      const trends = {};
      data.forEach(record => {
        const monthStr = record.month_str;
        if (!trends[monthStr]) {
          trends[monthStr] = {
            month: monthStr,
            totalRP: 0,
            count: 0,
            totalAmount: 0
          };
        }
        trends[monthStr].totalRP += record.rp_value;
        trends[monthStr].totalAmount += record.target_amount;
        trends[monthStr].count++;
      });

      const trendArray = Object.values(trends).map(trend => ({
        month: trend.month,
        avgRP: Math.round((trend.totalRP / trend.count) * 100) / 100,
        totalAmount: trend.totalAmount,
        hotelCount: trend.count
      })).sort((a, b) => a.month.localeCompare(b.month));

      res.json({
        success: true,
        summary,
        distribution,
        trends: trendArray,
        details: data
      });

    } catch (error) {
      console.error('RP分析失败:', error);
      res.status(500).json({
        success: false,
        message: 'RP分析失败',
        error: error.message
      });
    }
  }

  // ========================================
  // 批量补设相关接口
  // ========================================

  /**
   * 获取缺失任务额列表
   * GET /api/luopan/monthly-targets/missing
   */
  static async getMissingTargets(req, res) {
    try {
      const { year } = req.query;
      const currentYear = year || new Date().getFullYear();

      // 获取所有活跃酒店
      const hotelsSql = `
        SELECT hotel_id, hotel_name, total_rooms
        FROM luopan_hotels 
        WHERE status = 'active' AND hotel_id LIKE 'cng%'
        ORDER BY hotel_name
      `;
      const hotels = await query(hotelsSql);

      // 获取已设置的任务额
      const existingSql = `
        SELECT hotel_id, year, month
        FROM luopan_monthly_targets
        WHERE year = ?
      `;
      const existing = await query(existingSql, [currentYear]);

      // 构建已存在的映射
      const existingMap = new Set();
      existing.forEach(e => {
        existingMap.add(`${e.hotel_id}-${e.year}-${e.month}`);
      });

      // 计算缺失的月份
      const missingMonths = [];
      const hotelStats = {};

      for (const hotel of hotels) {
        hotelStats[hotel.hotel_id] = {
          hotelName: hotel.hotel_name,
          totalRooms: hotel.total_rooms,
          missingMonths: [],
          missingCount: 0,
          existingCount: 0
        };

        for (let month = 1; month <= 12; month++) {
          const key = `${hotel.hotel_id}-${currentYear}-${month}`;
          const monthStr = `${currentYear}-${String(month).padStart(2, '0')}`;
          
          if (!existingMap.has(key)) {
            missingMonths.push(monthStr);
            hotelStats[hotel.hotel_id].missingMonths.push(monthStr);
            hotelStats[hotel.hotel_id].missingCount++;
          } else {
            hotelStats[hotel.hotel_id].existingCount++;
          }
        }
      }

      // 去重和统计
      const uniqueMissingMonths = [...new Set(missingMonths)].sort();
      const totalMissingCount = Object.values(hotelStats).reduce((sum, stat) => sum + stat.missingCount, 0);

      res.json({
        success: true,
        year: currentYear,
        missingMonths: uniqueMissingMonths,
        totalMissingCount,
        totalHotels: hotels.length,
        hotelStats,
        summary: {
          totalHotels: hotels.length,
          totalPossible: hotels.length * 12,
          totalExisting: Object.values(hotelStats).reduce((sum, stat) => sum + stat.existingCount, 0),
          totalMissing: totalMissingCount,
          completionRate: Math.round(((Object.values(hotelStats).reduce((sum, stat) => sum + stat.existingCount, 0)) / (hotels.length * 12)) * 10000) / 100
        }
      });

    } catch (error) {
      console.error('获取缺失任务额失败:', error);
      res.status(500).json({
        success: false,
        message: '获取缺失任务额失败',
        error: error.message
      });
    }
  }

  /**
   * 预览批量补设结果
   * POST /api/luopan/monthly-targets/batch-backfill-preview
   */
  static async previewBatchBackfill(req, res) {
    try {
      const {
        baseMonth,
        targetMonths,
        strategy = {},
        filters = {}
      } = req.body;

      // 验证必需参数
      if (!baseMonth || !targetMonths || !Array.isArray(targetMonths)) {
        return res.status(400).json({
          success: false,
          message: '缺少必需参数: baseMonth, targetMonths'
        });
      }

      // 创建智能补设服务实例
      const backfillService = new SmartBackfillService({
        challengeFactor: strategy.challengeFactor || 1.1,
        useHistoricalData: strategy.useHistoricalData || false,
        seasonalAdjustment: strategy.seasonalAdjustment !== false,
        roomAdjustment: strategy.roomAdjustment !== false,
        rpRange: {
          min: filters.minRp || 150,
          max: filters.maxRp || 350
        }
      });

      // 执行预览计算
      const result = await backfillService.previewBatchBackfill(
        baseMonth,
        targetMonths,
        filters.hotelIds
      );

      res.json(result);

    } catch (error) {
      console.error('预览批量补设失败:', error);
      res.status(500).json({
        success: false,
        message: '预览批量补设失败',
        error: error.message
      });
    }
  }

  /**
   * 执行批量补设
   * POST /api/luopan/monthly-targets/batch-backfill
   */
  static async executeBatchBackfill(req, res) {
    try {
      const {
        baseMonth,
        targetMonths,
        strategy = {},
        filters = {}
      } = req.body;

      // 验证必需参数
      if (!baseMonth || !targetMonths || !Array.isArray(targetMonths)) {
        return res.status(400).json({
          success: false,
          message: '缺少必需参数: baseMonth, targetMonths'
        });
      }

      // 创建智能补设服务实例
      const backfillService = new SmartBackfillService({
        challengeFactor: strategy.challengeFactor || 1.1,
        useHistoricalData: strategy.useHistoricalData || false,
        seasonalAdjustment: strategy.seasonalAdjustment !== false,
        roomAdjustment: strategy.roomAdjustment !== false,
        rpRange: {
          min: filters.minRp || 150,
          max: filters.maxRp || 350
        }
      });

      // 执行实际的批量补设
      const result = await backfillService.executeBatchBackfill(
        baseMonth,
        targetMonths,
        filters.hotelIds,
        req.session?.user?.username || 'api_user'
      );

      res.json(result);

    } catch (error) {
      console.error('执行批量补设失败:', error);
      res.status(500).json({
        success: false,
        message: '执行批量补设失败',
        error: error.message
      });
    }
  }

  /**
   * 批量更新RP值
   * POST /api/luopan/monthly-targets/batch-update-rp
   */
  static async batchUpdateRP(req, res) {
    try {
      const { months, forceUpdate = false } = req.body;

      let whereConditions = [];
      let params = [];

      // 构建查询条件
      if (months && Array.isArray(months)) {
        const monthConditions = months.map(m => {
          const [year, monthNum] = m.split('-').map(Number);
          return '(year = ? AND month = ?)';
        });
        whereConditions.push(`(${monthConditions.join(' OR ')})`);
        
        months.forEach(m => {
          const [year, monthNum] = m.split('-').map(Number);
          params.push(year, monthNum);
        });
      }

      // 如果不是强制更新，只更新RP值为0的记录
      if (!forceUpdate) {
        whereConditions.push('(rp_value = 0 OR rp_value IS NULL)');
      }

      const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

      // 查询需要更新的记录
      const selectSql = `
        SELECT 
          mt.id,
          mt.hotel_id,
          mt.year,
          mt.month,
          mt.target_amount,
          h.total_rooms,
          printf('%04d-%02d', mt.year, mt.month) as month_str
        FROM luopan_monthly_targets mt
        LEFT JOIN luopan_hotels h ON mt.hotel_id = h.hotel_id
        ${whereClause}
        AND mt.target_amount > 0
      `;

      const records = await query(selectSql, params);

      if (!records || records.length === 0) {
        return res.json({
          success: true,
          message: '没有需要更新的记录',
          updatedCount: 0
        });
      }

      // 批量更新RP值
      let updatedCount = 0;
      let errorCount = 0;

      for (const record of records) {
        try {
          const [year, monthNum] = record.month_str.split('-').map(Number);
          const daysInMonth = new Date(year, monthNum, 0).getDate();
          const totalRooms = record.total_rooms || 100;
          
          const rpValue = Math.round((record.target_amount / daysInMonth / totalRooms) * 100) / 100;

          const updateSql = `
            UPDATE luopan_monthly_targets 
            SET rp_value = ? 
            WHERE id = ?
          `;

          await query(updateSql, [rpValue, record.id]);
          updatedCount++;

        } catch (error) {
          console.error(`更新RP值失败 (ID: ${record.id}):`, error);
          errorCount++;
        }
      }

      res.json({
        success: true,
        message: `RP值更新完成`,
        totalRecords: records.length,
        updatedCount,
        errorCount,
        details: {
          forceUpdate,
          monthsFilter: months || 'all'
        }
      });

    } catch (error) {
      console.error('批量更新RP值失败:', error);
      res.status(500).json({
        success: false,
        message: '批量更新RP值失败',
        error: error.message
      });
    }
  }

  // ========================================
  // 配置管理接口
  // ========================================

  /**
   * 获取季节性系数
   * GET /api/luopan/seasonal-factors
   */
  static async getSeasonalFactors(req, res) {
    try {
      const { region = 'default' } = req.query;
      
      const factors = await SeasonalFactor.getAllFactors();
      const regionFactors = factors.filter(f => f.region === region);

      res.json({
        success: true,
        region,
        factors: regionFactors,
        factorMap: regionFactors.reduce((map, f) => {
          map[f.month] = f.factor;
          return map;
        }, {})
      });

    } catch (error) {
      console.error('获取季节性系数失败:', error);
      res.status(500).json({
        success: false,
        message: '获取季节性系数失败',
        error: error.message
      });
    }
  }

  /**
   * 更新季节性系数
   * PUT /api/luopan/seasonal-factors
   */
  static async updateSeasonalFactors(req, res) {
    try {
      const { factors, region = 'default' } = req.body;

      if (!factors || !Array.isArray(factors)) {
        return res.status(400).json({
          success: false,
          message: '缺少必需参数: factors (array)'
        });
      }

      const result = await SeasonalFactor.updateFactors(factors, region);

      res.json({
        success: true,
        message: '季节性系数更新成功',
        region,
        ...result
      });

    } catch (error) {
      console.error('更新季节性系数失败:', error);
      res.status(500).json({
        success: false,
        message: '更新季节性系数失败',
        error: error.message
      });
    }
  }

  /**
   * 获取RP基准值
   * GET /api/luopan/rp-benchmarks
   */
  static async getRPBenchmarks(req, res) {
    try {
      const benchmarks = await RPBenchmark.getAllBenchmarks();

      res.json({
        success: true,
        benchmarks,
        benchmarkMap: benchmarks.reduce((map, b) => {
          map[b.hotel_category] = b;
          return map;
        }, {})
      });

    } catch (error) {
      console.error('获取RP基准值失败:', error);
      res.status(500).json({
        success: false,
        message: '获取RP基准值失败',
        error: error.message
      });
    }
  }

  /**
   * 更新RP基准值
   * PUT /api/luopan/rp-benchmarks/:category
   */
  static async updateRPBenchmark(req, res) {
    try {
      const { category } = req.params;
      const benchmarks = req.body;

      if (!benchmarks.min_rp || !benchmarks.max_rp) {
        return res.status(400).json({
          success: false,
          message: '缺少必需参数: min_rp, max_rp'
        });
      }

      const result = await RPBenchmark.updateBenchmark(category, benchmarks);

      res.json({
        success: true,
        message: 'RP基准值更新成功',
        ...result
      });

    } catch (error) {
      console.error('更新RP基准值失败:', error);
      res.status(500).json({
        success: false,
        message: '更新RP基准值失败',
        error: error.message
      });
    }
  }

  // ========================================
  // 批量操作历史查询
  // ========================================

  /**
   * 获取批量操作历史
   * GET /api/luopan/batch-operations
   */
  static async getBatchOperations(req, res) {
    try {
      const { limit = 20, offset = 0, status } = req.query;

      let whereClause = '';
      let params = [];

      if (status) {
        whereClause = 'WHERE operation_status = ?';
        params.push(status);
      }

      const sql = `
        SELECT *
        FROM luopan_batch_operations 
        ${whereClause}
        ORDER BY created_at DESC
        LIMIT ? OFFSET ?
      `;

      params.push(parseInt(limit), parseInt(offset));

      const operations = await query(sql, params);

      // 获取总数
      const countSql = `
        SELECT COUNT(*) as total 
        FROM luopan_batch_operations 
        ${whereClause}
      `;

      const countResult = await query(countSql, status ? [status] : []);
      const total = countResult && countResult[0] ? countResult[0].total : 0;

      res.json({
        success: true,
        operations,
        pagination: {
          total,
          limit: parseInt(limit),
          offset: parseInt(offset),
          hasMore: (parseInt(offset) + operations.length) < total
        }
      });

    } catch (error) {
      console.error('获取批量操作历史失败:', error);
      res.status(500).json({
        success: false,
        message: '获取批量操作历史失败',
        error: error.message
      });
    }
  }

  /**
   * 获取批量操作详情
   * GET /api/luopan/batch-operations/:id/details
   */
  static async getBatchOperationDetails(req, res) {
    try {
      const { id } = req.params;

      // 获取操作基本信息
      const operationSql = `
        SELECT * FROM luopan_batch_operations WHERE id = ?
      `;
      const operation = await query(operationSql, [id]);

      if (!operation || operation.length === 0) {
        return res.status(404).json({
          success: false,
          message: '批量操作记录不存在'
        });
      }

      // 获取操作详情
      const detailsSql = `
        SELECT 
          bod.*,
          h.hotel_name
        FROM luopan_batch_operation_details bod
        LEFT JOIN luopan_hotels h ON bod.hotel_id = h.hotel_id
        WHERE bod.batch_id = ?
        ORDER BY bod.hotel_id, bod.month
      `;
      const details = await query(detailsSql, [id]);

      res.json({
        success: true,
        operation: operation[0],
        details,
        summary: {
          totalDetails: details.length,
          successCount: details.filter(d => d.status === 'success').length,
          warningCount: details.filter(d => d.status === 'warning').length,
          failedCount: details.filter(d => d.status === 'failed').length
        }
      });

    } catch (error) {
      console.error('获取批量操作详情失败:', error);
      res.status(500).json({
        success: false,
        message: '获取批量操作详情失败',
        error: error.message
      });
    }
  }
}

module.exports = MonthlyTargetsApiController;