const express = require('express');
const router = express.Router();
const WechatUserController = require('../controllers/wechatUserController');
const { showManagePage } = require('../controllers/wechatUserController');

// 中间件：验证管理员权限
const requireAdmin = (req, res, next) => {
  // 这里应该实现真正的权限验证逻辑
  // 暂时简化处理，实际应该检查用户的登录状态和权限
  const isAuthenticated = req.session && req.session.user;
  
  if (!isAuthenticated) {
    return res.status(401).json({
      success: false,
      message: '请先登录'
    });
  }
  
  // 可以在这里添加更严格的权限检查
  // 例如检查用户是否为管理员
  
  next();
};

// 中间件：验证超级管理员权限
const requireSuperAdmin = async (req, res, next) => {
  try {
    const WechatUser = require('../models/WechatUser');
    const userOpenid = req.session?.user?.openid;
    
    if (!userOpenid) {
      return res.status(401).json({
        success: false,
        message: '请先登录'
      });
    }
    
    const isSuperAdmin = await WechatUser.isSuperAdmin(userOpenid);
    if (!isSuperAdmin) {
      return res.status(403).json({
        success: false,
        message: '需要超级管理员权限'
      });
    }
    
    req.user = { openid: userOpenid };
    next();
  } catch (error) {
    console.error('权限验证失败:', error);
    res.status(500).json({
      success: false,
      message: '权限验证失败'
    });
  }
};

// 页面路由

// 显示微信用户管理页面
router.get('/wechat-users', requireAdmin, showManagePage);

// API路由

// 获取用户列表
router.get('/api/wechat-users', requireAdmin, WechatUserController.getUsers);

// 获取用户统计信息
router.get('/api/wechat-users/statistics', requireAdmin, WechatUserController.getStatistics);

// 获取指定门店的消息接收者
router.get('/api/wechat-users/store/:storeId/receivers', requireAdmin, WechatUserController.getStoreReceivers);

// 批量更新用户状态
router.put('/api/wechat-users/batch/status', requireSuperAdmin, WechatUserController.batchUpdateStatus);

// 获取单个用户信息
router.get('/api/wechat-users/:id', requireAdmin, WechatUserController.getUser);

// 创建新用户
router.post('/api/wechat-users', requireSuperAdmin, WechatUserController.createUser);

// 更新用户信息
router.put('/api/wechat-users/:id', requireSuperAdmin, WechatUserController.updateUser);

// 删除用户
router.delete('/api/wechat-users/:id', requireSuperAdmin, WechatUserController.deleteUser);

// 更新用户门店权限
router.put('/api/wechat-users/:id/store-permissions', requireSuperAdmin, WechatUserController.updateStorePermissions);

// 更新用户消息接收设置
router.put('/api/wechat-users/:id/notification-settings', requireAdmin, WechatUserController.updateNotificationSettings);

module.exports = router;
