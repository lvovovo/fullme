const { query } = require('../config/database');
const MonthlyTarget = require('../models/MonthlyTarget');
const SeasonalFactor = require('../models/SeasonalFactor');
const RPBenchmark = require('../models/RPBenchmark');

/**
 * RP计算工具函数
 */
function calculateRP(targetAmount, month, totalRooms) {
  if (!targetAmount || !totalRooms || totalRooms === 0) {
    return 0;
  }
  
  const [year, monthNum] = month.split('-').map(Number);
  const daysInMonth = new Date(year, monthNum, 0).getDate();
  
  const rpValue = targetAmount / daysInMonth / totalRooms;
  return Math.round(rpValue * 100) / 100; // 保留2位小数
}

/**
 * 智能批量补设服务
 */
class SmartBackfillService {
  constructor(options = {}) {
    this.options = {
      challengeFactor: options.challengeFactor || 1.1,
      useHistoricalData: options.useHistoricalData || false,
      seasonalAdjustment: options.seasonalAdjustment || true,
      roomAdjustment: options.roomAdjustment || true,
      rpRange: options.rpRange || { min: 150, max: 350 },
      region: options.region || 'default'
    };
  }

  /**
   * 执行批量补设预览
   */
  async previewBatchBackfill(baseMonth, targetMonths, hotelIds = null) {
    try {
      console.log('开始预览批量补设:', { baseMonth, targetMonths: targetMonths.length, hotelIds });
      
      const results = await this.calculateBatchTargets(baseMonth, targetMonths, hotelIds);
      
      return {
        success: true,
        preview: true,
        results: results.results,
        warnings: results.warnings,
        summary: this.generateSummary(results.results, results.warnings)
      };
    } catch (error) {
      console.error('预览批量补设失败:', error);
      throw error;
    }
  }

  /**
   * 执行实际的批量补设
   */
  async executeBatchBackfill(baseMonth, targetMonths, hotelIds = null, createdBy = 'system') {
    let batchId = null;
    
    try {
      console.log('开始执行批量补设:', { baseMonth, targetMonths: targetMonths.length, hotelIds });

      // 1. 创建批量操作记录
      batchId = await this.createBatchOperation({
        operationType: 'batch_backfill',
        baseMonth,
        targetMonths,
        hotelIds,
        createdBy
      });

      // 2. 更新操作状态为处理中
      await this.updateBatchOperationStatus(batchId, 'processing');

      // 3. 计算任务额
      const calculations = await this.calculateBatchTargets(baseMonth, targetMonths, hotelIds);

      // 4. 保存结果到数据库
      const saveResults = await this.saveBatchResults(batchId, calculations.results);

      // 5. 记录操作详情
      await this.saveBatchDetails(batchId, calculations.results, calculations.warnings);

      // 6. 更新批量操作状态为完成
      await this.updateBatchOperationStatus(batchId, 'completed', {
        totalCount: calculations.results.length,
        successCount: saveResults.successCount,
        failedCount: saveResults.failedCount,
        warningCount: calculations.warnings.length
      });

      return {
        success: true,
        batchId,
        results: calculations.results,
        warnings: calculations.warnings,
        summary: this.generateSummary(calculations.results, calculations.warnings),
        saveStats: {
          totalCalculated: calculations.results.length,
          successSaved: saveResults.successCount,
          failedSaved: saveResults.failedCount
        }
      };

    } catch (error) {
      console.error('执行批量补设失败:', error);
      
      // 更新批量操作状态为失败
      if (batchId) {
        await this.updateBatchOperationStatus(batchId, 'failed', {
          errorDetails: JSON.stringify({
            message: error.message,
            stack: error.stack
          })
        });
      }
      
      throw error;
    }
  }

  /**
   * 核心计算逻辑 - 计算批量任务额
   */
  async calculateBatchTargets(baseMonth, targetMonths, hotelIds = null) {
    const results = [];
    const warnings = [];

    try {
      // 1. 获取基准月份数据
      const baseTargets = await MonthlyTarget.findByMonth(baseMonth);
      
      if (!baseTargets || baseTargets.length === 0) {
        throw new Error(`基准月份 ${baseMonth} 没有任务额数据`);
      }

      console.log(`找到基准月份 ${baseMonth} 的 ${baseTargets.length} 个任务额`);

      // 2. 获取季节性系数
      const seasonalFactors = await SeasonalFactor.getFactors(this.options.region);
      console.log('获取季节性系数:', seasonalFactors);

      // 3. 为每个酒店和月份计算任务额
      for (const baseTarget of baseTargets) {
        // 过滤指定酒店
        if (hotelIds && hotelIds.length > 0 && !hotelIds.includes(baseTarget.hotel_id)) {
          continue;
        }

        for (const targetMonth of targetMonths) {
          try {
            // 检查是否已存在
            const existing = await this.checkExistingTarget(baseTarget.hotel_id, targetMonth);
            if (existing) {
              warnings.push({
                hotelId: baseTarget.hotel_id,
                hotelName: baseTarget.hotel_name,
                month: targetMonth,
                warning: 'target_exists',
                message: '任务额已存在，将跳过'
              });
              continue;
            }

            const result = await this.calculateSingleTarget(
              baseTarget, targetMonth, seasonalFactors
            );

            // 验证RP值
            const validation = await RPBenchmark.validateRP(result.rpValue, 'standard');
            result.rpValidation = validation;

            if (['too_low', 'too_high'].includes(validation.status)) {
              warnings.push({
                hotelId: result.hotelId,
                hotelName: result.hotelName,
                month: result.month,
                warning: 'rp_unusual',
                message: validation.message,
                rpValue: result.rpValue
              });
            }

            results.push(result);

          } catch (error) {
            console.error(`计算失败 ${baseTarget.hotel_id} ${targetMonth}:`, error);
            warnings.push({
              hotelId: baseTarget.hotel_id,
              hotelName: baseTarget.hotel_name,
              month: targetMonth,
              warning: 'calculation_failed',
              message: error.message
            });
          }
        }
      }

      console.log(`批量计算完成: ${results.length} 个成功, ${warnings.length} 个警告`);

      return { results, warnings };

    } catch (error) {
      console.error('批量计算失败:', error);
      throw error;
    }
  }

  /**
   * 计算单个任务额
   */
  async calculateSingleTarget(baseTarget, targetMonth, seasonalFactors) {
    const [targetYear, targetMonthNum] = targetMonth.split('-').map(Number);

    // 1. 基础任务额
    let targetAmount = baseTarget.target_amount;
    const originalAmount = targetAmount;

    // 2. 应用季节性系数
    let seasonalFactor = 1.0;
    if (this.options.seasonalAdjustment) {
      seasonalFactor = seasonalFactors[targetMonthNum] || 1.0;
      targetAmount *= seasonalFactor;
    }

    // 3. 房间量调整
    let roomAdjustment = 1.0;
    if (this.options.roomAdjustment) {
      roomAdjustment = await this.getRoomAdjustment(
        baseTarget.hotel_id, targetMonth, baseTarget.month
      );
      targetAmount *= roomAdjustment;
    }

    // 4. 应用挑战系数
    targetAmount *= this.options.challengeFactor;

    // 5. 历史数据验证调整
    if (this.options.useHistoricalData) {
      targetAmount = await this.adjustByHistoricalData(
        targetAmount, baseTarget.hotel_id, targetMonth
      );
    }

    // 6. 计算RP值
    const totalRooms = await this.getTotalRooms(baseTarget.hotel_id, targetMonth);
    let rpValue = calculateRP(targetAmount, targetMonth, totalRooms);

    // 7. RP值合理性调整
    const { adjustedAmount, adjusted } = this.adjustByRP(targetAmount, rpValue, targetMonth, totalRooms);
    if (adjusted) {
      targetAmount = adjustedAmount;
      rpValue = calculateRP(targetAmount, targetMonth, totalRooms);
    }

    // 8. 计算置信度
    const confidence = this.calculateConfidence(baseTarget, targetMonth, seasonalFactor, roomAdjustment);

    return {
      hotelId: baseTarget.hotel_id,
      hotelName: baseTarget.hotel_name || `酒店${baseTarget.hotel_id}`,
      month: targetMonth,
      targetAmount: Math.round(targetAmount),
      rpValue: rpValue,
      totalRooms: totalRooms,
      baseAmount: baseTarget.target_amount,
      seasonalFactor: seasonalFactor,
      roomAdjustment: roomAdjustment,
      challengeFactor: this.options.challengeFactor,
      confidence: confidence,
      calculationMethod: this.getCalculationMethod(),
      baseMonth: baseTarget.month,
      adjustments: {
        original: originalAmount,
        afterSeasonal: originalAmount * seasonalFactor,
        afterRoom: originalAmount * seasonalFactor * roomAdjustment,
        afterChallenge: originalAmount * seasonalFactor * roomAdjustment * this.options.challengeFactor,
        final: Math.round(targetAmount),
        rpAdjusted: adjusted
      }
    };
  }

  /**
   * 检查目标月份是否已存在任务额
   */
  async checkExistingTarget(hotelId, month) {
    try {
      const [year, monthNum] = month.split('-').map(Number);
      const sql = `
        SELECT id FROM luopan_monthly_targets 
        WHERE hotel_id = ? AND year = ? AND month = ?
      `;
      
      const result = await query(sql, [hotelId, year, monthNum]);
      return result && result.length > 0;
    } catch (error) {
      console.error('检查现有任务额失败:', error);
      return false;
    }
  }

  /**
   * 获取房间量调整系数
   */
  async getRoomAdjustment(hotelId, targetMonth, baseMonth) {
    try {
      const targetRooms = await this.getTotalRooms(hotelId, targetMonth);
      const baseRooms = await this.getTotalRooms(hotelId, baseMonth);
      
      if (!baseRooms || baseRooms === 0) {
        return 1.0;
      }
      
      const adjustment = targetRooms / baseRooms;
      
      // 限制调整范围，避免极端值
      return Math.max(0.5, Math.min(2.0, adjustment));
    } catch (error) {
      console.error('获取房间量调整系数失败:', error);
      return 1.0;
    }
  }

  /**
   * 获取指定月份的总房间数
   */
  async getTotalRooms(hotelId, month) {
    try {
      // 优先从room_stats表获取实际数据
      const [year, monthNum] = month.split('-').map(Number);
      
      const roomStatsSql = `
        SELECT AVG(total_rooms) as avg_rooms
        FROM luopan_room_stats 
        WHERE hotel_id = ? AND date LIKE ?
        AND total_rooms > 0
      `;
      
      const roomStats = await query(roomStatsSql, [hotelId, `${month}%`]);
      
      if (roomStats && roomStats[0] && roomStats[0].avg_rooms > 0) {
        return Math.round(roomStats[0].avg_rooms);
      }
      
      // 备用方案：从hotels表获取
      const hotelSql = `
        SELECT total_rooms FROM luopan_hotels WHERE hotel_id = ?
      `;
      
      const hotelData = await query(hotelSql, [hotelId]);
      
      if (hotelData && hotelData[0] && hotelData[0].total_rooms > 0) {
        return hotelData[0].total_rooms;
      }
      
      // 默认值
      return 100;
      
    } catch (error) {
      console.error('获取总房间数失败:', error);
      return 100;
    }
  }

  /**
   * 根据RP值调整任务额
   */
  adjustByRP(targetAmount, rpValue, month, totalRooms) {
    const { min, max } = this.options.rpRange;
    let adjusted = false;
    let adjustedAmount = targetAmount;
    
    if (rpValue < min) {
      // RP过低，提高任务额到最小值
      const [year, monthNum] = month.split('-').map(Number);
      const daysInMonth = new Date(year, monthNum, 0).getDate();
      adjustedAmount = min * daysInMonth * totalRooms;
      adjusted = true;
    } else if (rpValue > max) {
      // RP过高，降低任务额到最大值
      const [year, monthNum] = month.split('-').map(Number);
      const daysInMonth = new Date(year, monthNum, 0).getDate();
      adjustedAmount = max * daysInMonth * totalRooms;
      adjusted = true;
    }
    
    return { adjustedAmount, adjusted };
  }

  /**
   * 历史数据调整(占位符，后续可实现)
   */
  async adjustByHistoricalData(targetAmount, hotelId, month) {
    // TODO: 实现基于历史收入数据的调整逻辑
    return targetAmount;
  }

  /**
   * 计算置信度分数
   */
  calculateConfidence(baseTarget, targetMonth, seasonalFactor, roomAdjustment) {
    let confidence = 70; // 基础置信度

    // 基准月份越近，置信度越高
    const monthsDiff = this.getMonthsDifference(baseTarget.month, targetMonth);
    if (monthsDiff <= 1) confidence += 15;
    else if (monthsDiff <= 3) confidence += 10;
    else if (monthsDiff <= 6) confidence += 5;
    else if (monthsDiff > 12) confidence -= 10;

    // 季节性调整，中等系数置信度更高
    if (seasonalFactor >= 0.8 && seasonalFactor <= 1.2) confidence += 10;
    else if (seasonalFactor < 0.7 || seasonalFactor > 1.3) confidence -= 5;

    // 房间量调整，小幅调整置信度更高
    if (roomAdjustment >= 0.95 && roomAdjustment <= 1.05) confidence += 10;
    else if (roomAdjustment < 0.8 || roomAdjustment > 1.2) confidence -= 10;

    // 历史数据支持
    if (this.options.useHistoricalData) confidence += 5;

    return Math.min(100, Math.max(0, confidence));
  }

  /**
   * 获取月份差异
   */
  getMonthsDifference(baseMonth, targetMonth) {
    const [baseYear, baseMonthNum] = baseMonth.split('-').map(Number);
    const [targetYear, targetMonthNum] = targetMonth.split('-').map(Number);
    
    return Math.abs((targetYear - baseYear) * 12 + (targetMonthNum - baseMonthNum));
  }

  /**
   * 获取计算方法描述
   */
  getCalculationMethod() {
    const methods = [];
    if (this.options.seasonalAdjustment) methods.push('seasonal');
    if (this.options.roomAdjustment) methods.push('room_adjusted');
    if (this.options.useHistoricalData) methods.push('historical');
    
    return methods.length > 0 ? methods.join('+') : 'basic';
  }

  /**
   * 创建批量操作记录
   */
  async createBatchOperation(params) {
    try {
      const sql = `
        INSERT INTO luopan_batch_operations 
        (operation_type, operation_params, base_month, target_months, hotel_scope, created_by)
        VALUES (?, ?, ?, ?, ?, ?)
      `;
      
      const result = await query(sql, [
        params.operationType,
        JSON.stringify(this.options),
        params.baseMonth,
        JSON.stringify(params.targetMonths),
        JSON.stringify(params.hotelIds),
        params.createdBy
      ]);
      
      return result.insertId || result.lastID;
    } catch (error) {
      console.error('创建批量操作记录失败:', error);
      throw error;
    }
  }

  /**
   * 更新批量操作状态
   */
  async updateBatchOperationStatus(batchId, status, stats = {}) {
    try {
      const sql = `
        UPDATE luopan_batch_operations 
        SET operation_status = ?, 
            ${stats.totalCount !== undefined ? 'total_count = ?,' : ''}
            ${stats.successCount !== undefined ? 'success_count = ?,' : ''}
            ${stats.failedCount !== undefined ? 'failed_count = ?,' : ''}
            ${stats.warningCount !== undefined ? 'warning_count = ?,' : ''}
            ${stats.errorDetails ? 'error_details = ?,' : ''}
            ${status === 'processing' ? 'started_at = CURRENT_TIMESTAMP,' : ''}
            ${status === 'completed' || status === 'failed' ? 'completed_at = CURRENT_TIMESTAMP,' : ''}
            updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `;
      
      const params = [status];
      if (stats.totalCount !== undefined) params.push(stats.totalCount);
      if (stats.successCount !== undefined) params.push(stats.successCount);
      if (stats.failedCount !== undefined) params.push(stats.failedCount);
      if (stats.warningCount !== undefined) params.push(stats.warningCount);
      if (stats.errorDetails) params.push(stats.errorDetails);
      params.push(batchId);
      
      // 清理SQL中多余的逗号
      const cleanSql = sql.replace(/,(\s*WHERE)/, '$1');
      
      await query(cleanSql, params);
      console.log(`批量操作 ${batchId} 状态更新为: ${status}`);
    } catch (error) {
      console.error('更新批量操作状态失败:', error);
      throw error;
    }
  }

  /**
   * 保存批量结果到数据库
   */
  async saveBatchResults(batchId, results) {
    let successCount = 0;
    let failedCount = 0;
    
    for (const result of results) {
      try {
        const targetData = {
          hotel_id: result.hotelId,
          month: result.month,
          target_amount: result.targetAmount,
          notes: `批量补设 - 基于${result.baseMonth}`,
          created_by: 'batch_system'
        };
        
        // 使用MonthlyTarget的upsert方法
        await MonthlyTarget.upsert(targetData);
        
        // 更新RP值和其他扩展字段
        await this.updateTargetExtendedFields(result);
        
        successCount++;
      } catch (error) {
        console.error(`保存任务额失败 ${result.hotelId} ${result.month}:`, error);
        failedCount++;
      }
    }
    
    return { successCount, failedCount };
  }

  /**
   * 更新任务额的扩展字段
   */
  async updateTargetExtendedFields(result) {
    try {
      const [year, month] = result.month.split('-').map(Number);
      
      const sql = `
        UPDATE luopan_monthly_targets 
        SET rp_value = ?,
            confidence_score = ?,
            calculation_method = ?,
            base_month = ?,
            seasonal_factor = ?,
            room_adjustment = ?
        WHERE hotel_id = ? AND year = ? AND month = ?
      `;
      
      await query(sql, [
        result.rpValue,
        result.confidence,
        result.calculationMethod,
        result.baseMonth,
        result.seasonalFactor,
        result.roomAdjustment,
        result.hotelId,
        year,
        month
      ]);
    } catch (error) {
      console.error('更新扩展字段失败:', error);
      // 不抛出错误，避免影响主流程
    }
  }

  /**
   * 保存批量操作详情
   */
  async saveBatchDetails(batchId, results, warnings) {
    try {
      // 保存成功的结果
      for (const result of results) {
        const sql = `
          INSERT INTO luopan_batch_operation_details
          (batch_id, hotel_id, month, operation_action, new_target_amount, new_rp_value,
           seasonal_factor, room_adjustment, confidence_score, status)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;
        
        await query(sql, [
          batchId, result.hotelId, result.month, 'create',
          result.targetAmount, result.rpValue, result.seasonalFactor,
          result.roomAdjustment, result.confidence, 'success'
        ]);
      }
      
      // 保存警告信息
      for (const warning of warnings) {
        if (warning.hotelId && warning.month) {
          const sql = `
            INSERT INTO luopan_batch_operation_details
            (batch_id, hotel_id, month, operation_action, status, warning_message)
            VALUES (?, ?, ?, ?, ?, ?)
          `;
          
          await query(sql, [
            batchId, warning.hotelId, warning.month, 'skip', 'warning', warning.message
          ]);
        }
      }
      
      console.log(`批量操作详情保存完成: ${results.length} 成功, ${warnings.length} 警告`);
    } catch (error) {
      console.error('保存批量操作详情失败:', error);
      // 不抛出错误，避免影响主流程
    }
  }

  /**
   * 生成操作摘要
   */
  generateSummary(results, warnings) {
    const totalTargets = results.length;
    const avgRP = totalTargets > 0 ? results.reduce((sum, r) => sum + r.rpValue, 0) / totalTargets : 0;
    const avgConfidence = totalTargets > 0 ? results.reduce((sum, r) => sum + r.confidence, 0) / totalTargets : 0;
    
    // RP分布统计
    const rpDistribution = {
      '0-100': 0,
      '100-150': 0,
      '150-200': 0,
      '200-250': 0,
      '250-300': 0,
      '300-400': 0,
      '400+': 0
    };
    
    results.forEach(r => {
      const rp = r.rpValue;
      if (rp === 0) rpDistribution['0-100']++;
      else if (rp <= 100) rpDistribution['0-100']++;
      else if (rp <= 150) rpDistribution['100-150']++;
      else if (rp <= 200) rpDistribution['150-200']++;
      else if (rp <= 250) rpDistribution['200-250']++;
      else if (rp <= 300) rpDistribution['250-300']++;
      else if (rp <= 400) rpDistribution['300-400']++;
      else rpDistribution['400+']++;
    });

    // 置信度分布
    const confidenceDistribution = {
      high: results.filter(r => r.confidence >= 80).length,
      medium: results.filter(r => r.confidence >= 60 && r.confidence < 80).length,
      low: results.filter(r => r.confidence < 60).length
    };

    return {
      totalTargets,
      successCount: results.length,
      warningCount: warnings.length,
      averageRP: Math.round(avgRP * 100) / 100,
      averageConfidence: Math.round(avgConfidence * 100) / 100,
      rpDistribution,
      confidenceDistribution,
      totalTargetAmount: results.reduce((sum, r) => sum + r.targetAmount, 0),
      monthRange: {
        start: results.length > 0 ? Math.min(...results.map(r => r.month)) : null,
        end: results.length > 0 ? Math.max(...results.map(r => r.month)) : null
      }
    };
  }
}

module.exports = SmartBackfillService;