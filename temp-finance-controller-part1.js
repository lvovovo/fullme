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
      
      const result = await Company.getAll(page, 10, keyword);
      
      res.render('finance/companies', {
        title: '公司管理 - 富米内部系统',
        companies: result.companies,
        pagination: result.pagination,
        filters: { keyword },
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
