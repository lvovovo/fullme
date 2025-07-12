#!/bin/bash

# 上传完整的 financeController.js 到阿里云
echo "开始上传 financeController.js..."

cd /opt/feedback_new

# 创建完整的 financeController.js 文件
cat > controllers/financeController.js << 'FINANCE_CONTROLLER_EOF'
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
          if (!companyData.name || !companyData.name.trim()) {
            throw new Error('公司名称不能为空');
          }
          
          if (!companyData.legal_person || !companyData.legal_person.trim()) {
            throw new Error('法人代表不能为空');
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

  // 获取公司信息
  static async getCompanyById(req, res) {
    try {
      const { id } = req.params;
      const company = await Company.getById(id);
      
      if (!company) {
        return res.status(404).json({
          success: false,
          message: '公司不存在'
        });
      }
      
      res.json({
        success: true,
        data: company
      });
    } catch (error) {
      console.error('获取公司信息失败:', error);
      res.status(500).json({
        success: false,
        message: error.message || '获取公司信息失败'
      });
    }
  }

  // 更新公司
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

  // 批量删除公司
  static async batchDeleteCompanies(req, res) {
    try {
      const { companyIds } = req.body;
      
      if (!companyIds || !Array.isArray(companyIds) || companyIds.length === 0) {
        return res.status(400).json({
          success: false,
          message: '请选择要删除的公司'
        });
      }
      
      let successCount = 0;
      let failedCount = 0;
      
      for (const id of companyIds) {
        try {
          const success = await Company.delete(id);
          if (success) {
            successCount++;
          } else {
            failedCount++;
          }
        } catch (error) {
          console.error(`删除公司 ${id} 失败:`, error);
          failedCount++;
        }
      }
      
      res.json({
        success: true,
        message: `批量删除完成！成功：${successCount}条，失败：${failedCount}条`,
        data: {
          successCount,
          failedCount
        }
      });
    } catch (error) {
      console.error('批量删除公司失败:', error);
      res.status(500).json({
        success: false,
        message: error.message || '批量删除公司失败'
      });
    }
  }

  // 搜索公司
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

  // 财务仪表板
  static async getDashboard(req, res) {
    try {
      res.render('finance/dashboard', {
        title: '财务仪表板 - 富米内部系统',
        currentPage: 'finance-dashboard'
      });
    } catch (error) {
      console.error('获取财务仪表板失败:', error);
      res.status(500).render('error', {
        title: '错误 - 富米内部系统',
        message: '获取财务仪表板失败',
        error: {}
      });
    }
  }
}

module.exports = FinanceController;
FINANCE_CONTROLLER_EOF

echo "financeController.js 上传完成"
wc -l controllers/financeController.js
echo "检查语法..."
node -c controllers/financeController.js && echo "语法检查通过" || echo "语法错误"
