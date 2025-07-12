const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');

// 登录路由
router.get('/login', authController.login);
router.post('/login', authController.login);

// 注销路由
router.get('/logout', authController.logout);

// 修改密码路由
router.get('/change-password', authController.isAuthenticated, authController.changePassword);
router.post('/change-password', authController.isAuthenticated, authController.changePassword);

module.exports = router; 