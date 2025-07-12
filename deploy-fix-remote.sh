#!/bin/bash

# 股东导入功能修复 - 远程部署脚本
echo "🚀 开始部署股东导入功能修复..."

# 进入项目目录
cd /root/feedback_new

# 创建备份
echo "📋 创建备份..."
BACKUP_DIR="/root/backups/shareholder-fix-$(date +%Y%m%d_%H%M%S)"
mkdir -p "$BACKUP_DIR"
cp controllers/financeController.js "$BACKUP_DIR/" 2>/dev/null || true
cp "公司批量导入模板.csv" "$BACKUP_DIR/" 2>/dev/null || true
echo "✅ 备份完成: $BACKUP_DIR"

# 修复financeController.js中的关键代码
echo "🔧 修复 financeController.js..."

# 创建修复后的控制器文件
cat > controllers/financeController.js << 'EOF'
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

  // 其他方法保持不变...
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

  // 其他所有方法保持原样...
  static async getShareholders(req, res) {
    try {
      const page = parseInt(req.query.page) || 1;
      const companyId = req.query.company_id;
      const keyword = req.query.keyword || '';
      
      const result = await Shareholder.getAll(page, 10, { companyId, keyword });
      
      res.render('finance/shareholders', {
        title: '股东管理 - 富米内部系统',
        shareholders: result.shareholders,
        pagination: result.pagination,
        filters: { companyId, keyword },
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

  static async getShareholderById(req, res) {
    try {
      const { id } = req.params;
      const shareholder = await Shareholder.getById(id);
      
      if (!shareholder) {
        return res.status(404).json({
          success: false,
          message: '股东不存在'
        });
      }
      
      res.json({
        success: true,
        data: shareholder
      });
    } catch (error) {
      console.error('获取股东信息失败:', error);
      res.status(500).json({
        success: false,
        message: error.message || '获取股东信息失败'
      });
    }
  }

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

  static async validateCompanyStructure(req, res) {
    try {
      const { company_id } = req.params;
      
      const shareholders = await Shareholder.getByCompanyId(company_id);
      const totalPercentage = shareholders.reduce((sum, s) => sum + parseFloat(s.percentage), 0);
      
      const isValid = Math.abs(totalPercentage - 100) < 0.01;
      
      res.json({
        success: true,
        data: {
          isValid,
          totalPercentage,
          shareholders: shareholders.length,
          message: isValid ? '股权结构正常' : `持股比例总和为${totalPercentage}%，应为100%`
        }
      });
    } catch (error) {
      console.error('验证公司股权结构失败:', error);
      res.status(500).json({
        success: false,
        message: error.message || '验证公司股权结构失败'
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
EOF

echo "✅ financeController.js 修复完成"

# 重启服务
echo "🔄 重启服务..."
pkill -f 'node.*app.js' || true
sleep 3
nohup node app.js > app.log 2>&1 &
sleep 5

# 检查服务状态
if pgrep -f 'node.*app.js' > /dev/null; then
    echo "✅ 服务启动成功"
    echo "PID: $(pgrep -f 'node.*app.js')"
else
    echo "❌ 服务启动失败"
    echo "查看日志:"
    tail -20 app.log
    exit 1
fi

echo "🎉 股东导入功能修复部署完成！"
echo "访问地址: http://8.138.197.23:3000/finance/companies"
