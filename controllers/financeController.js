const Company = require('../models/Company');
const Shareholder = require('../models/Shareholder');
const Transaction = require('../models/Transaction');

class FinanceController {
  // ============ 公司管理 ============
  
  // 显示公司列表页面
  static async getCompanies(req, res) {
    try {
      const page = parseInt(req.query.page) || 1;
      const keyword = req.query.keyword || '';
      const highlight = req.query.highlight || ''; // 从搜索传来的高亮公司ID
      
      const result = await Company.getAll(page, 10, keyword);
      
      res.render('finance/companies', {
        title: '公司管理 - 富米内部系统',
        companies: result.companies,
        pagination: result.pagination,
        filters: { keyword },
        highlight, // 传递给模板用于高亮显示
        currentPage: 'finance-companies'
      });
    } catch (error) {
      console.error('获取公司列表失败:', error);
      res.status(500).render('error', {
        title: '错误 - 富米内部系统',
        message: '获取公司列表失败',
        error: {}
      });
    }
  }
  
  // 添加公司
  static async addCompany(req, res) {
    try {
      const { name, legal_person, registered_capital, balance } = req.body;

      if (!name || !name.trim()) {
        return res.status(400).json({
          success: false,
          message: '公司名称不能为空'
        });
      }

      if (!legal_person || !legal_person.trim()) {
        return res.status(400).json({
          success: false,
          message: '法人代表不能为空'
        });
      }

      const companyData = {
        name: name.trim(),
        legal_person: legal_person.trim(),
        registered_capital: parseFloat(registered_capital) || 0,
        balance: parseFloat(balance) || 0
      };
      
      const id = await Company.create(companyData);
      
      res.json({
        success: true,
        message: '公司添加成功',
        data: { id, ...companyData }
      });
    } catch (error) {
      console.error('添加公司失败:', error);
      res.status(500).json({
        success: false,
        message: error.message || '添加公司失败'
      });
    }
  }
  
  // 批量导入公司
  static async batchImportCompanies(req, res) {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: '请选择要导入的CSV文件'
        });
      }
      
      const csvContent = req.file.buffer.toString('utf8');
      const lines = csvContent.split('\n').filter(line => line.trim());
      
      if (lines.length < 2) {
        return res.status(400).json({
          success: false,
          message: 'CSV文件格式错误，至少需要包含表头和一行数据'
        });
      }
      
      // 解析CSV表头
      const headers = lines[0].split(',').map(h => h.trim().replace(/["']/g, ''));
      const expectedHeaders = [
        'name', 'legal_person', 'registered_capital', 'balance',
        'shareholder1_name', 'shareholder1_share', 'shareholder1_paid',
        'shareholder2_name', 'shareholder2_share', 'shareholder2_paid'
      ];

      // 检查必填字段
      if (!headers.includes('name')) {
        return res.status(400).json({
          success: false,
          message: 'CSV文件必须包含 name（公司名称）字段'
        });
      }

      if (!headers.includes('legal_person')) {
        return res.status(400).json({
          success: false,
          message: 'CSV文件必须包含 legal_person（法人代表）字段'
        });
      }
      
      let successCount = 0;
      let failedCount = 0;
      const errors = [];
      
      // 处理数据行
      for (let i = 1; i < lines.length; i++) {
        const values = lines[i].split(',').map(v => v.trim().replace(/["']/g, ''));
        
        if (values.length === 0 || values.every(v => !v)) {
          continue; // 跳过空行
        }
        
        try {
          const companyData = {};
          const shareholders = [];
          
          // 解析每个字段
          headers.forEach((header, index) => {
            const value = values[index] || '';
            
            switch (header) {
              case 'name':
                companyData.name = value.trim();
                break;
              case 'legal_person':
                companyData.legal_person = value.trim();
                break;
              case 'registered_capital':
                companyData.registered_capital = value ? parseFloat(value) : 0;
                break;
              case 'balance':
                companyData.balance = value ? parseFloat(value) : 0;
                break;
              // 股东1相关信息
              case 'shareholder1_name':
                if (value) {
                  shareholders.push({
                    index: 1,
                    name: value.trim(),
                    share: 0,
                    paid: 0
                  });
                }
                break;
              case 'shareholder1_share':
                if (shareholders.length > 0 && shareholders[0].index === 1) {
                  // 处理百分号并验证数据合理性
                  let shareValue = value ? value.toString().replace('%', '').trim() : '0';
                  let parsedShare = parseFloat(shareValue);
                  // 如果数值过大，可能是错误数据，限制在合理范围内
                  if (parsedShare > 100) {
                    console.warn(`股东1持股比例异常: ${parsedShare}%，已调整为100%`);
                    parsedShare = 100;
                  }
                  shareholders[0].share = parsedShare;
                }
                break;
              case 'shareholder1_paid':
                if (shareholders.length > 0 && shareholders[0].index === 1) {
                  shareholders[0].paid = value ? parseFloat(value) : 0;
                }
                break;
              // 股东2相关信息
              case 'shareholder2_name':
                if (value) {
                  shareholders.push({
                    index: 2,
                    name: value.trim(),
                    share: 0,
                    paid: 0
                  });
                }
                break;
              case 'shareholder2_share':
                if (shareholders.length > 1 && shareholders[1].index === 2) {
                  // 处理百分号并验证数据合理性
                  let shareValue = value ? value.toString().replace('%', '').trim() : '0';
                  let parsedShare = parseFloat(shareValue);
                  // 如果数值过大，可能是错误数据，限制在合理范围内
                  if (parsedShare > 100) {
                    console.warn(`股东2持股比例异常: ${parsedShare}%，已调整为100%`);
                    parsedShare = 100;
                  }
                  shareholders[1].share = parsedShare;
                }
                break;
              case 'shareholder2_paid':
                if (shareholders.length > 1 && shareholders[1].index === 2) {
                  shareholders[1].paid = value ? parseFloat(value) : 0;
                }
                break;
            }
          });
          
          // 验证必填字段
          if (!companyData.name) {
            errors.push(`第${i + 1}行：公司名称不能为空`);
            failedCount++;
            continue;
          }
          
          // 设置默认值
          if (companyData.registered_capital === undefined) companyData.registered_capital = 0;
          if (companyData.balance === undefined) companyData.balance = 0;
          
          // 创建公司
          const companyId = await Company.create(companyData);

          // 创建股东信息
          if (companyId && shareholders.length > 0) {

            for (const shareholder of shareholders) {
              if (shareholder.name && shareholder.share > 0) {
                try {
                  await Shareholder.create({
                    company_id: companyId,
                    name: shareholder.name,
                    percentage: shareholder.share,
                    paid_capital: shareholder.paid
                  });
                } catch (shareholderError) {
                  console.warn(`创建股东失败 (${shareholder.name}):`, shareholderError.message);
                  // 继续处理其他股东，不中断整个导入过程
                }
              }
            }
          }
          
          successCount++;
          
        } catch (error) {
          console.error(`第${i + 1}行数据处理失败:`, error);
          errors.push(`第${i + 1}行：${error.message}`);
          failedCount++;
        }
      }
      
      res.json({
        success: true,
        message: `批量导入完成！成功：${successCount}条，失败：${failedCount}条`,
        data: {
          successCount,
          failedCount,
          errors: errors.slice(0, 10) // 最多返回10个错误信息
        }
      });
      
    } catch (error) {
      console.error('批量导入公司失败:', error);
      res.status(500).json({
        success: false,
        message: error.message || '批量导入失败'
      });
    }
  }
  
  // 更新公司信息
  static async updateCompany(req, res) {
    try {
      const { id } = req.params;
      const { name, legal_person, registered_capital, balance } = req.body;

      if (!name || !name.trim()) {
        return res.status(400).json({
          success: false,
          message: '公司名称不能为空'
        });
      }

      if (!legal_person || !legal_person.trim()) {
        return res.status(400).json({
          success: false,
          message: '法人代表不能为空'
        });
      }

      const companyData = {
        name: name.trim(),
        legal_person: legal_person.trim(),
        registered_capital: parseFloat(registered_capital) || 0,
        balance: parseFloat(balance) || 0
      };
      
      const success = await Company.update(id, companyData);
      
      if (success) {
        res.json({
          success: true,
          message: '公司信息更新成功'
        });
      } else {
        res.status(404).json({
          success: false,
          message: '公司不存在'
        });
      }
    } catch (error) {
      console.error('更新公司失败:', error);
      res.status(500).json({
        success: false,
        message: error.message || '更新公司失败'
      });
    }
  }
  
  // 删除公司
  static async deleteCompany(req, res) {
    try {
      const { id } = req.params;
      
      const success = await Company.delete(id);
      
      if (success) {
        res.json({
          success: true,
          message: '公司删除成功'
        });
      } else {
        res.status(404).json({
          success: false,
          message: '公司不存在'
        });
      }
    } catch (error) {
      console.error('删除公司失败:', error);
      res.status(500).json({
        success: false,
        message: error.message || '删除公司失败'
      });
    }
  }
  
  // 公司详情页面
  static async getCompanyDetail(req, res) {
    try {
      const { id } = req.query;
      
      if (!id) {
        return res.status(400).render('error', {
          title: '参数错误 - 富米内部系统',
          message: '缺少公司ID参数',
          error: {}
        });
      }
      
      const company = await Company.getById(id);
      
      if (!company) {
        return res.status(404).render('error', {
          title: '公司不存在 - 富米内部系统',
          message: '未找到指定的公司信息',
          error: {}
        });
      }

      // 获取公司的股东信息
      const shareholders = await Shareholder.getByCompanyId(id);
      
      // 获取公司相关的交易记录
      const transactions = await Transaction.getAll(1, 10, { 
        from_id: id 
      });

      res.render('finance/company-detail', {
        title: `${company.name} - 公司详情 - 富米内部系统`,
        company,
        shareholders,
        transactions: transactions.transactions || [],
        currentPage: 'finance-companies'
      });
      
    } catch (error) {
      console.error('获取公司详情失败:', error);
      res.status(500).render('error', {
        title: '错误 - 富米内部系统',
        message: '获取公司详情失败',
        error: {}
      });
    }
  }
  
  // 获取公司信息（API）
  static async getCompanyById(req, res) {
    try {
      const { id } = req.params;
      
      const company = await Company.getById(id);
      
      if (company) {
        res.json({
          success: true,
          data: company
        });
      } else {
        res.status(404).json({
          success: false,
          message: '公司不存在'
        });
      }
    } catch (error) {
      console.error('获取公司信息失败:', error);
      res.status(500).json({
        success: false,
        message: error.message || '获取公司信息失败'
      });
    }
  }
  
  // ============ 股东管理 ============
  
  // 显示股东列表页面
  static async getShareholders(req, res) {
    try {
      const page = parseInt(req.query.page) || 1;
      const filters = {
        company_id: req.query.company_id || '',
        keyword: req.query.keyword || ''
      };
      
      const result = await Shareholder.getAll(page, 10, filters);
      const companies = await Company.search(); // 获取公司列表用于筛选
      
      res.render('finance/shareholders', {
        title: '股东管理 - 富米内部系统',
        shareholders: result.shareholders,
        companies,
        pagination: result.pagination,
        filters,
        currentPage: 'finance-shareholders'
      });
    } catch (error) {
      console.error('获取股东列表失败:', error);
      res.status(500).render('error', {
        title: '错误 - 富米内部系统',
        message: '获取股东列表失败',
        error: {}
      });
    }
  }
  
  // 添加股东
  static async addShareholder(req, res) {
    try {
      const { company_id, name, percentage, paid_capital } = req.body;
      
      if (!company_id || !name || !name.trim() || !percentage) {
        return res.status(400).json({
          success: false,
          message: '请填写完整的股东信息'
        });
      }
      
      const shareholderData = {
        company_id: parseInt(company_id),
        name: name.trim(),
        percentage: parseFloat(percentage),
        paid_capital: parseFloat(paid_capital) || 0
      };
      
      const id = await Shareholder.create(shareholderData);
      
      res.json({
        success: true,
        message: '股东添加成功',
        data: { id, ...shareholderData }
      });
    } catch (error) {
      console.error('添加股东失败:', error);
      res.status(500).json({
        success: false,
        message: error.message || '添加股东失败'
      });
    }
  }
  
  // 更新股东信息
  static async updateShareholder(req, res) {
    try {
      const { id } = req.params;
      const { name, percentage, paid_capital } = req.body;
      
      if (!name || !name.trim() || !percentage) {
        return res.status(400).json({
          success: false,
          message: '请填写完整的股东信息'
        });
      }
      
      const shareholderData = {
        name: name.trim(),
        percentage: parseFloat(percentage),
        paid_capital: parseFloat(paid_capital) || 0
      };
      
      const success = await Shareholder.update(id, shareholderData);
      
      if (success) {
        res.json({
          success: true,
          message: '股东信息更新成功'
        });
      } else {
        res.status(404).json({
          success: false,
          message: '股东不存在'
        });
      }
    } catch (error) {
      console.error('更新股东失败:', error);
      res.status(500).json({
        success: false,
        message: error.message || '更新股东失败'
      });
    }
  }
  
  // 删除股东
  static async deleteShareholder(req, res) {
    try {
      const { id } = req.params;
      
      const success = await Shareholder.delete(id);
      
      if (success) {
        res.json({
          success: true,
          message: '股东删除成功'
        });
      } else {
        res.status(404).json({
          success: false,
          message: '股东不存在'
        });
      }
    } catch (error) {
      console.error('删除股东失败:', error);
      res.status(500).json({
        success: false,
        message: error.message || '删除股东失败'
      });
    }
  }
  
  // 获取股东信息（API）
  static async getShareholderById(req, res) {
    try {
      const { id } = req.params;
      
      const shareholder = await Shareholder.getById(id);
      
      if (shareholder) {
        res.json({
          success: true,
          data: shareholder
        });
      } else {
        res.status(404).json({
          success: false,
          message: '股东不存在'
        });
      }
    } catch (error) {
      console.error('获取股东信息失败:', error);
      res.status(500).json({
        success: false,
        message: error.message || '获取股东信息失败'
      });
    }
  }
  
  // 验证公司股东结构
  static async validateCompanyStructure(req, res) {
    try {
      const { company_id } = req.params;
      
      const validation = await Shareholder.validateCompanyStructure(company_id);
      
      res.json({
        success: true,
        data: validation
      });
    } catch (error) {
      console.error('验证公司股东结构失败:', error);
      res.status(500).json({
        success: false,
        message: error.message || '验证失败'
      });
    }
  }
  
  // ============ 交易管理 ============
  
  // 显示交易列表页面
  static async getTransactions(req, res) {
    try {
      const page = parseInt(req.query.page) || 1;
      const filters = {
        transaction_type: req.query.transaction_type || '',
        from_id: req.query.from_id || '',
        to_id: req.query.to_id || '',
        shareholder_id: req.query.shareholder_id || '',
        date_start: req.query.date_start || '',
        date_end: req.query.date_end || '',
        keyword: req.query.keyword || ''
      };
      
      const result = await Transaction.getAll(page, 10, filters);
      const companies = await Company.search(); // 获取公司列表用于筛选
      const shareholders = await Shareholder.getAll(1, 1000, {}); // 获取股东列表用于筛选
      
      res.render('finance/transactions', {
        title: '交易管理 - 富米内部系统',
        transactions: result.transactions,
        companies,
        shareholders: shareholders.shareholders,
        transactionTypes: Transaction.TYPES,
        pagination: result.pagination,
        filters,
        currentPage: 'finance-transactions'
      });
    } catch (error) {
      console.error('获取交易列表失败:', error);
      res.status(500).render('error', {
        title: '错误 - 富米内部系统',
        message: '获取交易列表失败',
        error: {}
      });
    }
  }
  
  // 添加交易
  static async addTransaction(req, res) {
    try {
      const { 
        transaction_type, 
        from_id, 
        to_id, 
        shareholder_id, 
        amount, 
        description, 
        transaction_date 
      } = req.body;
      
      if (!transaction_type || !amount || !transaction_date) {
        return res.status(400).json({
          success: false,
          message: '请填写完整的交易信息'
        });
      }
      
      const transactionData = {
        transaction_type,
        from_id: from_id || null,
        to_id: to_id || null,
        shareholder_id: shareholder_id || null,
        amount: parseFloat(amount),
        description: description ? description.trim() : '',
        transaction_date
      };
      
      const id = await Transaction.create(transactionData);
      
      res.json({
        success: true,
        message: '交易添加成功',
        data: { id, ...transactionData }
      });
    } catch (error) {
      console.error('添加交易失败:', error);
      res.status(500).json({
        success: false,
        message: error.message || '添加交易失败'
      });
    }
  }
  
  // 删除交易
  static async deleteTransaction(req, res) {
    try {
      const { id } = req.params;
      
      const success = await Transaction.delete(id);
      
      if (success) {
        res.json({
          success: true,
          message: '交易删除成功'
        });
      } else {
        res.status(404).json({
          success: false,
          message: '交易记录不存在'
        });
      }
    } catch (error) {
      console.error('删除交易失败:', error);
      res.status(500).json({
        success: false,
        message: error.message || '删除交易失败'
      });
    }
  }
  
  // 获取交易详情
  static async getTransactionById(req, res) {
    try {
      const { id } = req.params;
      
      const transaction = await Transaction.getById(id);
      
      if (transaction) {
        res.json({
          success: true,
          data: transaction
        });
      } else {
        res.status(404).json({
          success: false,
          message: '交易记录不存在'
        });
      }
    } catch (error) {
      console.error('获取交易详情失败:', error);
      res.status(500).json({
        success: false,
        message: error.message || '获取交易详情失败'
      });
    }
  }
  
  // ============ 财务仪表板 ============
  
  // 显示财务仪表板
  static async getDashboard(req, res) {
    try {
      // 获取统计数据
      const companyStats = await Company.getStats();
      const shareholderStats = await Shareholder.getStats();
      const transactionStats = await Transaction.getStats();
      
      // 获取最近的交易记录
      const recentTransactions = await Transaction.getAll(1, 5, {});
      
      // 获取公司列表（用于显示公司概览）
      const companiesResult = await Company.getAll(1, 10, '');
      
      res.render('finance/dashboard', {
        title: '财务仪表板 - 富米内部系统',
        companyStats,
        shareholderStats,
        transactionStats,
        recentTransactions: recentTransactions.transactions,
        companies: companiesResult.companies,
        currentPage: 'finance-dashboard'
      });
    } catch (error) {
      console.error('获取财务仪表板数据失败:', error);
      res.status(500).render('error', {
        title: '错误 - 富米内部系统',
        message: '获取财务仪表板数据失败',
        error: {}
      });
    }
  }
  
  // ============ API 接口 ============
  
  // 获取公司的股东列表（API）
  static async getCompanyShareholders(req, res) {
    try {
      const { company_id } = req.params;
      
      const shareholders = await Shareholder.getByCompanyId(company_id);
      
      res.json({
        success: true,
        data: shareholders
      });
    } catch (error) {
      console.error('获取公司股东失败:', error);
      res.status(500).json({
        success: false,
        message: error.message || '获取公司股东失败'
      });
    }
  }
  
  // 搜索公司（API）
  static async searchCompanies(req, res) {
    try {
      const { keyword } = req.query;
      
      const companies = await Company.search(keyword);
      
      res.json({
        success: true,
        data: companies
      });
    } catch (error) {
      console.error('搜索公司失败:', error);
      res.status(500).json({
        success: false,
        message: error.message || '搜索公司失败'
      });
    }
  }

  // 批量删除公司
  static async batchDeleteCompanies(req, res) {
    try {
      const { companyIds } = req.body;

      if (!companyIds || !Array.isArray(companyIds) || companyIds.length === 0) {
        return res.status(400).json({
          success: false,
          message: '请提供要删除的公司ID列表'
        });
      }

      // 验证所有ID都是数字
      const validIds = companyIds.filter(id => !isNaN(parseInt(id)));
      if (validIds.length !== companyIds.length) {
        return res.status(400).json({
          success: false,
          message: '提供的公司ID格式不正确'
        });
      }

      let deletedCount = 0;
      const errors = [];

      // 逐个删除公司（包括相关的股东信息）
      for (const companyId of validIds) {
        try {
          // 先删除股东信息
          await Shareholder.deleteByCompanyId(companyId);

          // 再删除公司
          const result = await Company.delete(companyId);
          if (result) {
            deletedCount++;
          }
        } catch (error) {
          console.error(`删除公司 ${companyId} 失败:`, error);
          errors.push(`公司ID ${companyId} 删除失败`);
        }
      }

      if (deletedCount > 0) {
        res.json({
          success: true,
          message: `成功删除 ${deletedCount} 个公司${errors.length > 0 ? `，${errors.length} 个失败` : ''}`,
          data: {
            deletedCount,
            failedCount: errors.length,
            errors
          }
        });
      } else {
        res.status(400).json({
          success: false,
          message: '没有公司被删除',
          data: { errors }
        });
      }
    } catch (error) {
      console.error('批量删除公司失败:', error);
      res.status(500).json({
        success: false,
        message: error.message || '批量删除公司失败'
      });
    }
  }
}

module.exports = FinanceController;