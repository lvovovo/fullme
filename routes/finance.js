const express = require('express');
const multer = require('multer');
const router = express.Router();
const { isAuthenticated } = require('../middleware/auth');
const FinanceController = require('../controllers/financeController');

// 配置multer用于文件上传
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'text/csv' || file.originalname.endsWith('.csv')) {
      cb(null, true);
    } else {
      cb(new Error('只支持CSV文件格式'));
    }
  }
});

// 所有财务路由都需要认证
router.use(isAuthenticated);

// ============ 财务仪表板 ============
router.get('/dashboard', FinanceController.getDashboard);

// ============ 公司管理路由 ============

// 公司列表页面
router.get('/companies', FinanceController.getCompanies);

// 公司详情页面
router.get('/companies/detail', FinanceController.getCompanyDetail);

// 公司 API 路由
router.post('/api/companies', FinanceController.addCompany);
router.post('/api/companies/batch-import', upload.single('csvFile'), FinanceController.batchImportCompanies);
router.get('/api/companies/:id', FinanceController.getCompanyById);
router.put('/api/companies/:id', FinanceController.updateCompany);
router.delete('/api/companies/:id', FinanceController.deleteCompany);
router.post('/companies/batch-delete', FinanceController.batchDeleteCompanies);

// 搜索公司 API
router.get('/api/companies-search', FinanceController.searchCompanies);

// ============ 股东管理路由 ============

// 股东列表页面
router.get('/shareholders', FinanceController.getShareholders);

// 股东 API 路由
router.post('/api/shareholders', FinanceController.addShareholder);
router.get('/api/shareholders/:id', FinanceController.getShareholderById);
router.put('/api/shareholders/:id', FinanceController.updateShareholder);
router.delete('/api/shareholders/:id', FinanceController.deleteShareholder);

// 公司股东相关 API
router.get('/api/companies/:company_id/shareholders', FinanceController.getCompanyShareholders);
router.get('/api/companies/:company_id/structure', FinanceController.validateCompanyStructure);

// ============ 交易管理路由 ============

// 交易列表页面
router.get('/transactions', FinanceController.getTransactions);

// 交易 API 路由
router.post('/api/transactions', FinanceController.addTransaction);
router.get('/api/transactions/:id', FinanceController.getTransactionById);
router.delete('/api/transactions/:id', FinanceController.deleteTransaction);

module.exports = router; 