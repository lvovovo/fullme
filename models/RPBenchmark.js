const { query } = require('../config/database');

class RPBenchmark {
  // 获取RP基准值
  static async getBenchmarks(category = 'standard') {
    try {
      const sql = `
        SELECT * 
        FROM luopan_rp_benchmarks 
        WHERE hotel_category = ? AND is_active = 1
      `;
      
      const result = await query(sql, [category]);
      return result && result[0] ? result[0] : null;
    } catch (error) {
      console.error('获取RP基准值失败:', error);
      throw error;
    }
  }

  // 获取所有基准值配置
  static async getAllBenchmarks() {
    try {
      const sql = `
        SELECT * 
        FROM luopan_rp_benchmarks 
        WHERE is_active = 1
        ORDER BY hotel_category
      `;
      
      return await query(sql);
    } catch (error) {
      console.error('获取所有RP基准值失败:', error);
      throw error;
    }
  }

  // 更新基准值
  static async updateBenchmark(category, benchmarks) {
    try {
      const { min_rp, max_rp, optimal_rp_min, optimal_rp_max, description } = benchmarks;
      
      const sql = `
        UPDATE luopan_rp_benchmarks 
        SET min_rp = ?, max_rp = ?, optimal_rp_min = ?, optimal_rp_max = ?, 
            description = ?, updated_at = CURRENT_TIMESTAMP
        WHERE hotel_category = ?
      `;
      
      const result = await query(sql, [
        min_rp, max_rp, optimal_rp_min, optimal_rp_max, description, category
      ]);
      
      return {
        success: true,
        category,
        affectedRows: result.affectedRows || result.changes || 0
      };
    } catch (error) {
      console.error('更新RP基准值失败:', error);
      throw error;
    }
  }

  // 验证RP值状态
  static async validateRP(rpValue, category = 'standard') {
    try {
      const benchmark = await this.getBenchmarks(category);
      
      if (!benchmark) {
        return {
          status: 'unknown',
          message: '未找到对应的RP基准值',
          color: 'secondary'
        };
      }

      if (rpValue <= 0) {
        return {
          status: 'not_calculated',
          message: 'RP值未计算',
          color: 'secondary',
          benchmark
        };
      }

      if (rpValue < benchmark.min_rp) {
        return {
          status: 'too_low',
          message: `RP值过低 (建议>${benchmark.min_rp})`,
          color: 'danger',
          benchmark
        };
      }

      if (rpValue > benchmark.max_rp) {
        return {
          status: 'too_high',
          message: `RP值过高 (建议<${benchmark.max_rp})`,
          color: 'warning',
          benchmark
        };
      }

      if (rpValue >= benchmark.optimal_rp_min && rpValue <= benchmark.optimal_rp_max) {
        return {
          status: 'optimal',
          message: 'RP值在最优范围内',
          color: 'success',
          benchmark
        };
      }

      return {
        status: 'good',
        message: 'RP值良好',
        color: 'info',
        benchmark
      };

    } catch (error) {
      console.error('验证RP值失败:', error);
      return {
        status: 'error',
        message: '验证失败',
        color: 'danger'
      };
    }
  }

  // 批量验证多个RP值
  static async batchValidateRP(rpData) {
    try {
      const results = [];
      
      for (const item of rpData) {
        const validation = await this.validateRP(item.rpValue, item.category || 'standard');
        results.push({
          ...item,
          validation
        });
      }

      return {
        success: true,
        results,
        summary: this.generateValidationSummary(results)
      };
    } catch (error) {
      console.error('批量验证RP值失败:', error);
      throw error;
    }
  }

  // 生成验证摘要
  static generateValidationSummary(results) {
    const summary = {
      total: results.length,
      optimal: 0,
      good: 0,
      warning: 0,
      danger: 0,
      notCalculated: 0
    };

    results.forEach(result => {
      const status = result.validation.status;
      switch (status) {
        case 'optimal':
          summary.optimal++;
          break;
        case 'good':
          summary.good++;
          break;
        case 'too_high':
          summary.warning++;
          break;
        case 'too_low':
          summary.danger++;
          break;
        case 'not_calculated':
          summary.notCalculated++;
          break;
      }
    });

    return summary;
  }

  // 创建新的基准值配置
  static async createBenchmark(category, benchmarks) {
    try {
      const { min_rp, max_rp, optimal_rp_min, optimal_rp_max, description } = benchmarks;
      
      const sql = `
        INSERT INTO luopan_rp_benchmarks 
        (hotel_category, min_rp, max_rp, optimal_rp_min, optimal_rp_max, description)
        VALUES (?, ?, ?, ?, ?, ?)
      `;
      
      const result = await query(sql, [
        category, min_rp, max_rp, optimal_rp_min, optimal_rp_max, description
      ]);
      
      return {
        success: true,
        id: result.insertId || result.lastID,
        category
      };
    } catch (error) {
      console.error('创建RP基准值失败:', error);
      throw error;
    }
  }
}

module.exports = RPBenchmark;