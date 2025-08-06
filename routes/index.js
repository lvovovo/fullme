const express = require('express');
const path = require('path');
const router = express.Router();

// 重定向根路径到登录页
router.get('/', (req, res) => {
  if (req.session && req.session.userId) {
    res.redirect('/dashboard');
  } else {
    res.redirect('/auth/login');
  }
});

// 罗盘运营系统路由 - 直接提供静态文件
router.get('/luopan', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'luopan', 'index.html'));
});

router.get('/luopan/', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'luopan', 'index.html'));
});

// 罗盘酒店管理系统仪表板页面 - 直接访问
router.get('/luopan-dashboard.html', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'luopan-dashboard.html'));
});

// 健康检查
router.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  });
});

module.exports = router; 