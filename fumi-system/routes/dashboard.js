const express = require('express');
const router = express.Router();
const { isAuthenticated } = require('../controllers/authController');
const dashboardController = require('../controllers/dashboardController');

// 仪表盘路由
router.get('/', isAuthenticated, dashboardController.getDashboard);

module.exports = router; 