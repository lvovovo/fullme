const db = require('../config/database');

class Transaction {
  // 交易类型定义
  static TYPES = {
    INTERCOMPANY: 'intercompany',  // 往来款
    PAYABLE: 'payable',           // 应付款
    CAPITAL: 'capital'            // 实缴金
  };
  
  // 获取交易列表
  static async getAll(page = 1, limit = 10, filters = {}) {
    try {
      let whereClause = '';
      let params = [];
      
      // 构建WHERE条件
      const conditions = [];
      
      if (filters.transaction_type) {
        conditions.push('t.transaction_type = ?');
        params.push(filters.transaction_type);
      }
      
      if (filters.from_id) {
        conditions.push('t.from_id = ?');
        params.push(filters.from_id);
      }
      
      if (filters.to_id) {
        conditions.push('t.to_id = ?');
        params.push(filters.to_id);
      }
      
      if (filters.shareholder_id) {
        conditions.push('t.shareholder_id = ?');
        params.push(filters.shareholder_id);
      }
      
      if (filters.date_start) {
        conditions.push('t.transaction_date >= ?');
        params.push(filters.date_start);
      }
      
      if (filters.date_end) {
        conditions.push('t.transaction_date <= ?');
        params.push(filters.date_end);
      }
      
      if (filters.keyword) {
        conditions.push('t.description LIKE ?');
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
          t.*,
          c1.name as from_company_name,
          c2.name as to_company_name,
          s.name as shareholder_name
        FROM transactions t
        LEFT JOIN companies c1 ON t.from_id = c1.id
        LEFT JOIN companies c2 ON t.to_id = c2.id
        LEFT JOIN shareholders s ON t.shareholder_id = s.id
        ${whereClause}
        ORDER BY t.transaction_date DESC, t.created_at DESC
        LIMIT ? OFFSET ?
      `;
      
      const transactions = await db.query(sql, params);
      
      // 获取总数
      const countSql = `
        SELECT COUNT(*) as total 
        FROM transactions t
        LEFT JOIN companies c1 ON t.from_id = c1.id
        LEFT JOIN companies c2 ON t.to_id = c2.id
        LEFT JOIN shareholders s ON t.shareholder_id = s.id
        ${whereClause}
      `;
      const countParams = params.slice(0, -2); // 移除limit和offset参数
      const countResult = await db.query(countSql, countParams);
      const total = countResult[0].total;
      
      return {
        transactions,
        pagination: {
          current: page,
          total: Math.ceil(total / limit),
          totalItems: total,
          limit
        }
      };
    } catch (error) {
      console.error('获取交易列表失败:', error);
      throw error;
    }
  }
  
  // 根据ID获取交易
  static async getById(id) {
    try {
      const sql = `
        SELECT 
          t.*,
          c1.name as from_company_name,
          c2.name as to_company_name,
          s.name as shareholder_name,
          s.company_id as shareholder_company_id
        FROM transactions t
        LEFT JOIN companies c1 ON t.from_id = c1.id
        LEFT JOIN companies c2 ON t.to_id = c2.id
        LEFT JOIN shareholders s ON t.shareholder_id = s.id
        WHERE t.id = ?
      `;
      const result = await db.query(sql, [id]);
      return result[0] || null;
    } catch (error) {
      console.error('获取交易信息失败:', error);
      throw error;
    }
  }
  
  // 创建新交易
  static async create(transactionData) {
    try {
      const { 
        transaction_type, 
        from_id, 
        to_id, 
        shareholder_id, 
        amount, 
        description, 
        transaction_date 
      } = transactionData;
      
      // 验证交易数据
      this.validateTransactionData(transactionData);
      
      // 使用数据库事务
      return await db.transaction(async () => {
        // 创建交易记录
        const insertSql = `
          INSERT INTO transactions 
          (transaction_type, from_id, to_id, shareholder_id, amount, description, transaction_date, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
        `;
        
        const result = await db.query(insertSql, [
          transaction_type, from_id, to_id, shareholder_id, amount, description, transaction_date
        ]);
        
        const transactionId = result.insertId;
        
        // 根据交易类型更新相关数据
        await this.processTransaction(transactionData);
        
        return transactionId;
      });
    } catch (error) {
      console.error('创建交易失败:', error);
      throw error;
    }
  }
  
  // 删除交易（需要撤销相关的余额变动）
  static async delete(id) {
    try {
      // 获取交易信息
      const transaction = await this.getById(id);
      if (!transaction) {
        throw new Error('交易记录不存在');
      }
      
      // 使用数据库事务
      return await db.transaction(async () => {
        // 撤销交易影响
        await this.reverseTransaction(transaction);
        
        // 删除交易记录
        const sql = 'DELETE FROM transactions WHERE id = ?';
        const result = await db.query(sql, [id]);
        
        return result.affectedRows > 0;
      });
    } catch (error) {
      console.error('删除交易失败:', error);
      throw error;
    }
  }
  
  // 验证交易数据
  static validateTransactionData(data) {
    const { transaction_type, amount } = data;
    
    if (!Object.values(this.TYPES).includes(transaction_type)) {
      throw new Error('无效的交易类型');
    }
    
    if (!amount || amount <= 0) {
      throw new Error('交易金额必须大于0');
    }
    
    // 根据交易类型验证必需字段
    switch (transaction_type) {
      case this.TYPES.INTERCOMPANY:
        if (!data.from_id || !data.to_id) {
          throw new Error('往来款交易必须指定源公司和目标公司');
        }
        if (data.from_id === data.to_id) {
          throw new Error('源公司和目标公司不能相同');
        }
        break;
        
      case this.TYPES.PAYABLE:
        if (!data.from_id || !data.to_id) {
          throw new Error('应付款交易必须指定源公司和目标公司');
        }
        break;
        
      case this.TYPES.CAPITAL:
        if (!data.shareholder_id) {
          throw new Error('实缴金交易必须指定股东');
        }
        break;
    }
  }
  
  // 处理交易（更新相关账户余额）
  static async processTransaction(transactionData) {
    const Company = require('./Company');
    const Shareholder = require('./Shareholder');
    
    const { transaction_type, from_id, to_id, shareholder_id, amount } = transactionData;
    
    switch (transaction_type) {
      case this.TYPES.INTERCOMPANY:
        // 往来款：从源公司扣除，向目标公司增加
        if (from_id) {
          await Company.updateBalance(from_id, amount, 'subtract');
        }
        if (to_id) {
          await Company.updateBalance(to_id, amount, 'add');
        }
        break;
        
      case this.TYPES.PAYABLE:
        // 应付款：从源公司扣除，向目标公司增加
        if (from_id) {
          await Company.updateBalance(from_id, amount, 'subtract');
        }
        if (to_id) {
          await Company.updateBalance(to_id, amount, 'add');
        }
        break;
        
      case this.TYPES.CAPITAL:
        // 实缴金：增加股东实缴资本和公司余额
        if (shareholder_id) {
          await Shareholder.updatePaidCapital(shareholder_id, amount, 'add');
          
          // 获取股东信息以更新对应公司余额
          const shareholder = await Shareholder.getById(shareholder_id);
          if (shareholder && shareholder.company_id) {
            await Company.updateBalance(shareholder.company_id, amount, 'add');
          }
        }
        break;
    }
  }
  
  // 撤销交易（删除时恢复账户余额）
  static async reverseTransaction(transaction) {
    const Company = require('./Company');
    const Shareholder = require('./Shareholder');
    
    const { transaction_type, from_id, to_id, shareholder_id, amount } = transaction;
    
    switch (transaction_type) {
      case this.TYPES.INTERCOMPANY:
        // 撤销往来款：恢复源公司余额，扣除目标公司余额
        if (from_id) {
          await Company.updateBalance(from_id, amount, 'add');
        }
        if (to_id) {
          await Company.updateBalance(to_id, amount, 'subtract');
        }
        break;
        
      case this.TYPES.PAYABLE:
        // 撤销应付款：恢复源公司余额，扣除目标公司余额
        if (from_id) {
          await Company.updateBalance(from_id, amount, 'add');
        }
        if (to_id) {
          await Company.updateBalance(to_id, amount, 'subtract');
        }
        break;
        
      case this.TYPES.CAPITAL:
        // 撤销实缴金：扣除股东实缴资本和公司余额
        if (shareholder_id) {
          await Shareholder.updatePaidCapital(shareholder_id, amount, 'subtract');
          
          // 获取股东信息以更新对应公司余额
          if (transaction.shareholder_company_id) {
            await Company.updateBalance(transaction.shareholder_company_id, amount, 'subtract');
          }
        }
        break;
    }
  }
  
  // 获取交易统计信息
  static async getStats() {
    try {
      const sql = `
        SELECT 
          transaction_type,
          COUNT(*) as count,
          SUM(amount) as total_amount,
          AVG(amount) as avg_amount
        FROM transactions
        GROUP BY transaction_type
      `;
      
      const result = await db.query(sql);
      
      // 格式化统计结果
      const stats = {
        total_transactions: 0,
        total_amount: 0,
        by_type: {}
      };
      
      result.forEach(row => {
        stats.total_transactions += row.count;
        stats.total_amount += row.total_amount;
        stats.by_type[row.transaction_type] = {
          count: row.count,
          total_amount: row.total_amount,
          avg_amount: row.avg_amount
        };
      });
      
      return stats;
    } catch (error) {
      console.error('获取交易统计失败:', error);
      throw error;
    }
  }
  
  // 批量导入交易
  static async batchCreate(transactionsData) {
    try {
      const results = [];
      
      for (const transactionData of transactionsData) {
        try {
          const id = await this.create(transactionData);
          results.push({ success: true, id, data: transactionData });
        } catch (error) {
          results.push({ success: false, error: error.message, data: transactionData });
        }
      }
      
      return results;
    } catch (error) {
      console.error('批量创建交易失败:', error);
      throw error;
    }
  }
}

module.exports = Transaction; 