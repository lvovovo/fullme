const db = require('../config/database');

class Company {
  // 获取所有公司列表
  static async getAll(page = 1, limit = 10, keyword = '') {
    try {
      let whereClause = '';
      let params = [];

      if (keyword) {
        whereClause = 'WHERE (name LIKE ? OR legal_person LIKE ?)';
        params.push(`%${keyword}%`, `%${keyword}%`);
      }
      
      // 计算偏移量
      const offset = (page - 1) * limit;
      params.push(limit, offset);
      
      const sql = `
        SELECT * FROM companies 
        ${whereClause} 
        ORDER BY created_at DESC 
        LIMIT ? OFFSET ?
      `;
      
      const companies = await db.query(sql, params);
      
      // 获取总数
      const countSql = `SELECT COUNT(*) as total FROM companies ${whereClause}`;
      const countParams = keyword ? [`%${keyword}%`, `%${keyword}%`] : [];
      const countResult = await db.query(countSql, countParams);
      const total = countResult[0].total;
      
      return {
        companies,
        pagination: {
          current: page,
          total: Math.ceil(total / limit),
          totalItems: total,
          limit
        }
      };
    } catch (error) {
      console.error('获取公司列表失败:', error);
      throw error;
    }
  }
  
  // 根据ID获取公司
  static async getById(id) {
    try {
      const sql = 'SELECT * FROM companies WHERE id = ?';
      const result = await db.query(sql, [id]);
      return result[0] || null;
    } catch (error) {
      console.error('获取公司信息失败:', error);
      throw error;
    }
  }
  
  // 创建新公司
  static async create(companyData) {
    try {
      const { name, legal_person, registered_capital = 0, balance = 0 } = companyData;

      const sql = `
        INSERT INTO companies (name, legal_person, registered_capital, balance, created_at, updated_at)
        VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
      `;

      const result = await db.query(sql, [name, legal_person, registered_capital, balance]);
      return result.insertId;
    } catch (error) {
      console.error('创建公司失败:', error);
      throw error;
    }
  }
  
  // 更新公司信息
  static async update(id, companyData) {
    try {
      const { name, legal_person, registered_capital, balance } = companyData;

      const sql = `
        UPDATE companies
        SET name = ?, legal_person = ?, registered_capital = ?, balance = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `;

      const result = await db.query(sql, [name, legal_person, registered_capital, balance, id]);
      return result.affectedRows > 0;
    } catch (error) {
      console.error('更新公司失败:', error);
      throw error;
    }
  }
  
  // 删除公司
  static async delete(id) {
    try {
      const sql = 'DELETE FROM companies WHERE id = ?';
      const result = await db.query(sql, [id]);
      return result.affectedRows > 0;
    } catch (error) {
      console.error('删除公司失败:', error);
      throw error;
    }
  }
  
  // 更新公司余额
  static async updateBalance(id, amount, operation = 'add') {
    try {
      const operator = operation === 'add' ? '+' : '-';
      const sql = `
        UPDATE companies 
        SET balance = balance ${operator} ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `;
      
      const result = await db.query(sql, [Math.abs(amount), id]);
      return result.affectedRows > 0;
    } catch (error) {
      console.error('更新公司余额失败:', error);
      throw error;
    }
  }
  
  // 获取公司统计信息
  static async getStats() {
    try {
      const sql = `
        SELECT 
          COUNT(*) as total_companies,
          SUM(registered_capital) as total_registered_capital,
          SUM(balance) as total_balance,
          AVG(balance) as avg_balance
        FROM companies
      `;
      
      const result = await db.query(sql);
      return result[0];
    } catch (error) {
      console.error('获取公司统计失败:', error);
      throw error;
    }
  }
  
  // 搜索公司（用于下拉选择）
  static async search(keyword = '') {
    try {
      let sql = 'SELECT id, name, legal_person FROM companies';
      let params = [];

      if (keyword) {
        sql += ' WHERE (name LIKE ? OR legal_person LIKE ?)';
        params.push(`%${keyword}%`, `%${keyword}%`);
      }

      sql += ' ORDER BY name ASC';

      const companies = await db.query(sql, params);
      return companies;
    } catch (error) {
      console.error('搜索公司失败:', error);
      throw error;
    }
  }
  
  // 批量导入公司
  static async batchCreate(companiesData) {
    try {
      const results = [];
      
      for (const companyData of companiesData) {
        try {
          const id = await this.create(companyData);
          results.push({ success: true, id, data: companyData });
        } catch (error) {
          results.push({ success: false, error: error.message, data: companyData });
        }
      }
      
      return results;
    } catch (error) {
      console.error('批量创建公司失败:', error);
      throw error;
    }
  }
}

module.exports = Company; 