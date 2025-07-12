const express = require('express');
const router = express.Router();
const { isAuthenticated } = require('../controllers/authController');
const dashboardController = require('../controllers/dashboardController');

// 主页路由 - 重定向到仪表盘
router.get('/', isAuthenticated, (req, res) => {
  res.redirect('/dashboard');
});

// 仪表盘路由
router.get('/dashboard', isAuthenticated, dashboardController.getDashboard);

module.exports = router; 