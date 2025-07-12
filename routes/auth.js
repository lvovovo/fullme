const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { redirectIfAuthenticated, isAuthenticated } = require('../middleware/auth');

// 显示登录页面
router.get('/login', redirectIfAuthenticated, authController.showLogin);

// 处理登录
router.post('/login', authController.login);

// 注销
router.post('/logout', authController.logout);
router.get('/logout', authController.logout);

// 检查认证状态 (API)
router.get('/check', authController.checkAuth);

// 修改密码 (API)
router.post('/change-password', isAuthenticated, authController.changePassword);

module.exports = router; 