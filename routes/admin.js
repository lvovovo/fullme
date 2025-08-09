const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');

/**
 * 管理员反馈详情页面
 * GET /admin/feedback/:id
 */
router.get('/feedback/:id', adminController.showFeedbackDetail);

/**
 * 更新反馈状态 - 使用绑定姓名
 * POST /admin/feedback/:id/status
 */
router.post('/feedback/:id/status', adminController.updateFeedbackStatus);

// 管理员添加模块路由
router.get('/add-manager', adminController.addManagerPage);
router.post('/add-manager/generate-qr', adminController.generateManagerQR);
router.post('/add-manager/direct-add', adminController.directAddManager);
router.get('/add-manager/check-status/:sessionId', adminController.checkAddManagerStatus);
router.post('/add-manager/confirm', adminController.confirmAddManager);

// ========== 管理员管理模块路由 ==========

/**
 * 管理员管理调试端点 (开发用)
 * GET /admin/managers/debug
 */
router.get('/managers/debug', adminController.debugManagers);

/**
 * 管理员列表页面
 * GET /admin/managers
 */
router.get('/managers', adminController.showManagers);

/**
 * 创建管理员页面
 * GET /admin/managers/create
 */
router.get('/managers/create', adminController.createManagerPage);

/**
 * 创建管理员
 * POST /admin/managers
 */
router.post('/managers', adminController.createManager);

/**
 * 编辑管理员页面
 * GET /admin/managers/:id/edit
 */
router.get('/managers/:id/edit', adminController.editManagerPage);

/**
 * 更新管理员
 * PUT /admin/managers/:id
 */
router.put('/managers/:id', adminController.updateManager);

/**
 * 删除管理员
 * DELETE /admin/managers/:id
 */
router.delete('/managers/:id', adminController.deleteManager);


module.exports = router;