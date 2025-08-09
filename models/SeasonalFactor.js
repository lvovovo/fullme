const { query } = require('../config/database');

class SeasonalFactor {
  // 获取季节性系数
  static async getFactors(region = 'default') {
    try {
      const sql = `
        SELECT month, factor, description 
        FROM luopan_seasonal_factors 
        WHERE region = ? AND is_active = 1 
        ORDER BY month
      `;
      
      const factors = await query(sql, [region]);
      
      // 转换为对象格式便于使用
      const factorMap = {};
      factors.forEach(f => {
        factorMap[f.month] = f.factor;
      });
      
      return factorMap;
    } catch (error) {
      console.error('获取季节性系数失败:', error);
      throw error;
    }
  }

  // 获取指定月份的季节性系数
  static async getFactorByMonth(month, region = 'default') {
    try {
      const sql = `
        SELECT factor 
        FROM luopan_seasonal_factors 
        WHERE region = ? AND month = ? AND is_active = 1
      `;
      
      const result = await query(sql, [region, month]);
      return result && result[0] ? result[0].factor : 1.0;
    } catch (error) {
      console.error('获取月份季节系数失败:', error);
      return 1.0; // 默认系数
    }
  }

  // 更新季节性系数
  static async updateFactors(factors, region = 'default') {
    try {
      const results = [];
      
      for (const factor of factors) {
        const sql = `
          UPDATE luopan_seasonal_factors 
          SET factor = ?, updated_at = CURRENT_TIMESTAMP
          WHERE region = ? AND month = ?
        `;
        
        const result = await query(sql, [factor.factor, region, factor.month]);
        results.push({
          month: factor.month,
          success: true,
          affectedRows: result.affectedRows || result.changes || 0
        });
      }
      
      return { success: true, results };
    } catch (error) {
      console.error('更新季节性系数失败:', error);
      throw error;
    }
  }

  // 获取所有系数配置(管理用)
  static async getAllFactors() {
    try {
      const sql = `
        SELECT * 
        FROM luopan_seasonal_factors 
        ORDER BY region, month
      `;
      
      return await query(sql);
    } catch (error) {
      console.error('获取所有季节性系数失败:', error);
      throw error;
    }
  }

  // 重置为默认系数
  static async resetToDefaults(region = 'default') {
    try {
      const defaultFactors = [
        { month: 1, factor: 1.30, description: '春节旺季' },
        { month: 2, factor: 1.20, description: '春节延续' },
        { month: 3, factor: 0.70, description: '淡季' },
        { month: 4, factor: 0.80, description: '淡季' },
        { month: 5, factor: 0.90, description: '回暖期' },
        { month: 6, factor: 1.00, description: '平季' },
        { month: 7, factor: 1.10, description: '暑期旺季' },
        { month: 8, factor: 1.10, description: '暑期旺季' },
        { month: 9, factor: 1.00, description: '平季' },
        { month: 10, factor: 1.00, description: '平季' },
        { month: 11, factor: 1.10, description: '年末商务旺季' },
        { month: 12, factor: 1.20, description: '年末节庆' }
      ];

      for (const factor of defaultFactors) {
        const sql = `
          UPDATE luopan_seasonal_factors 
          SET factor = ?, description = ?, updated_at = CURRENT_TIMESTAMP
          WHERE region = ? AND month = ?
        `;
        
        await query(sql, [factor.factor, factor.description, region, factor.month]);
      }

      return { success: true, message: '季节性系数已重置为默认值' };
    } catch (error) {
      console.error('重置季节性系数失败:', error);
      throw error;
    }
  }
}

module.exports = SeasonalFactor;