const db = require('../config/database');

class Shareholder {
  // 获取股东列表（支持按公司筛选）
  static async getAll(page = 1, limit = 10, filters = {}) {
    try {
      let whereClause = '';
      let params = [];
      
      // 构建WHERE条件
      const conditions = [];
      
      if (filters.company_id) {
        conditions.push('s.company_id = ?');
        params.push(filters.company_id);
      }
      
      if (filters.keyword) {
        conditions.push('s.name LIKE ?');
        params.push(`%${filters.keyword}%`);
      }
      
      if (conditions.length > 0) {
        whereClause = 'WHERE ' + conditions.join(' AND ');
      }
      
      // 计算偏移量
      const offset = (page - 1) * limit;
      params.push(limit, offset);
      
      const sql = `
        SELECT 
          s.*, 
          c.name as company_name,
          c.registered_capital,
          (s.percentage * c.registered_capital / 100) as theoretical_capital
        FROM shareholders s
        LEFT JOIN companies c ON s.company_id = c.id
        ${whereClause}
        ORDER BY s.created_at DESC
        LIMIT ? OFFSET ?
      `;
      
      const shareholders = await db.query(sql, params);
      
      // 获取总数
      const countSql = `
        SELECT COUNT(*) as total 
        FROM shareholders s 
        LEFT JOIN companies c ON s.company_id = c.id 
        ${whereClause}
      `;
      const countParams = params.slice(0, -2); // 移除limit和offset参数
      const countResult = await db.query(countSql, countParams);
      const total = countResult[0].total;
      
      return {
        shareholders,
        pagination: {
          current: page,
          total: Math.ceil(total / limit),
          totalItems: total,
          limit
        }
      };
    } catch (error) {
      console.error('获取股东列表失败:', error);
      throw error;
    }
  }
  
  // 根据ID获取股东
  static async getById(id) {
    try {
      const sql = `
        SELECT 
          s.*, 
          c.name as company_name,
          c.registered_capital
        FROM shareholders s
        LEFT JOIN companies c ON s.company_id = c.id
        WHERE s.id = ?
      `;
      const result = await db.query(sql, [id]);
      return result[0] || null;
    } catch (error) {
      console.error('获取股东信息失败:', error);
      throw error;
    }
  }
  
  // 根据公司ID获取股东列表
  static async getByCompanyId(companyId) {
    try {
      const sql = `
        SELECT s.*, 
               (s.percentage * c.registered_capital / 100) as theoretical_capital,
               (s.paid_capital / (s.percentage * c.registered_capital / 100) * 100) as paid_percentage
        FROM shareholders s
        LEFT JOIN companies c ON s.company_id = c.id
        WHERE s.company_id = ?
        ORDER BY s.percentage DESC
      `;
      
      const shareholders = await db.query(sql, [companyId]);
      return shareholders;
    } catch (error) {
      console.error('获取公司股东失败:', error);
      throw error;
    }
  }
  
  // 创建新股东
  static async create(shareholderData) {
    try {
      const { company_id, name, percentage, paid_capital = 0 } = shareholderData;
      
      // 检查持股比例总和是否超过100%
      const totalPercentage = await this.getTotalPercentage(company_id, null);
      if (totalPercentage + parseFloat(percentage) > 100) {
        throw new Error('持股比例总和不能超过100%');
      }
      
      const sql = `
        INSERT INTO shareholders (company_id, name, percentage, paid_capital, created_at, updated_at)
        VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
      `;
      
      const result = await db.query(sql, [company_id, name, percentage, paid_capital]);
      return result.insertId;
    } catch (error) {
      console.error('创建股东失败:', error);
      throw error;
    }
  }
  
  // 更新股东信息
  static async update(id, shareholderData) {
    try {
      const { name, percentage, paid_capital } = shareholderData;
      
      // 获取股东的公司ID
      const shareholder = await this.getById(id);
      if (!shareholder) {
        throw new Error('股东不存在');
      }
      
      // 检查持股比例总和是否超过100%
      const totalPercentage = await this.getTotalPercentage(shareholder.company_id, id);
      if (totalPercentage + parseFloat(percentage) > 100) {
        throw new Error('持股比例总和不能超过100%');
      }
      
      const sql = `
        UPDATE shareholders 
        SET name = ?, percentage = ?, paid_capital = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `;
      
      const result = await db.query(sql, [name, percentage, paid_capital, id]);
      return result.affectedRows > 0;
    } catch (error) {
      console.error('更新股东失败:', error);
      throw error;
    }
  }
  
  // 删除股东
  static async delete(id) {
    try {
      const sql = 'DELETE FROM shareholders WHERE id = ?';
      const result = await db.query(sql, [id]);
      return result.affectedRows > 0;
    } catch (error) {
      console.error('删除股东失败:', error);
      throw error;
    }
  }
  
  // 更新股东实缴资本
  static async updatePaidCapital(id, amount, operation = 'add') {
    try {
      const operator = operation === 'add' ? '+' : '-';
      const sql = `
        UPDATE shareholders 
        SET paid_capital = paid_capital ${operator} ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `;
      
      const result = await db.query(sql, [Math.abs(amount), id]);
      return result.affectedRows > 0;
    } catch (error) {
      console.error('更新股东实缴资本失败:', error);
      throw error;
    }
  }
  
  // 获取公司的股东持股比例总和（排除指定股东）
  static async getTotalPercentage(companyId, excludeShareholderId = null) {
    try {
      let sql = 'SELECT SUM(percentage) as total FROM shareholders WHERE company_id = ?';
      let params = [companyId];
      
      if (excludeShareholderId) {
        sql += ' AND id != ?';
        params.push(excludeShareholderId);
      }
      
      const result = await db.query(sql, params);
      return result[0].total || 0;
    } catch (error) {
      console.error('获取持股比例总和失败:', error);
      throw error;
    }
  }
  
  // 获取股东统计信息
  static async getStats() {
    try {
      const sql = `
        SELECT 
          COUNT(*) as total_shareholders,
          COUNT(DISTINCT company_id) as companies_with_shareholders,
          SUM(paid_capital) as total_paid_capital,
          AVG(percentage) as avg_percentage
        FROM shareholders
      `;
      
      const result = await db.query(sql);
      return result[0];
    } catch (error) {
      console.error('获取股东统计失败:', error);
      throw error;
    }
  }
  
  // 验证公司股东结构完整性
  static async validateCompanyStructure(companyId) {
    try {
      const totalPercentage = await this.getTotalPercentage(companyId);
      const shareholders = await this.getByCompanyId(companyId);
      
      return {
        totalPercentage,
        isComplete: totalPercentage === 100,
        shareholderCount: shareholders.length,
        shareholders
      };
    } catch (error) {
      console.error('验证公司股东结构失败:', error);
      throw error;
    }
  }
  
  // 批量导入股东
  static async batchCreate(shareholdersData) {
    try {
      const results = [];

      for (const shareholderData of shareholdersData) {
        try {
          const id = await this.create(shareholderData);
          results.push({ success: true, id, data: shareholderData });
        } catch (error) {
          results.push({ success: false, error: error.message, data: shareholderData });
        }
      }

      return results;
    } catch (error) {
      console.error('批量创建股东失败:', error);
      throw error;
    }
  }

  // 根据公司ID删除所有股东
  static async deleteByCompanyId(companyId) {
    try {
      const sql = 'DELETE FROM shareholders WHERE company_id = ?';
      const result = await db.query(sql, [companyId]);
      return result.affectedRows;
    } catch (error) {
      console.error('根据公司ID删除股东失败:', error);
      throw error;
    }
  }
}

module.exports = Shareholder; 