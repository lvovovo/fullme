const express = require('express');
const router = express.Router();
const wechatReplyController = require('../controllers/wechatReplyController');

// 中间件：检查管理员权限
function requireAdmin(req, res, next) {
  // 简单的权限检查，您可以根据需要修改
  if (req.session && req.session.user && req.session.user.role === 'admin') {
    next();
  } else {
    res.redirect('/auth/login?redirect=' + encodeURIComponent(req.originalUrl));
  }
}

// 显示管理页面
router.get('/', requireAdmin, wechatReplyController.showManagePage.bind(wechatReplyController));

// API路由
router.get('/api/config', requireAdmin, wechatReplyController.getConfig.bind(wechatReplyController));
router.post('/api/rules', requireAdmin, wechatReplyController.addRule.bind(wechatReplyController));
router.put('/api/rules/:id', requireAdmin, wechatReplyController.updateRule.bind(wechatReplyController));
router.delete('/api/rules/:id', requireAdmin, wechatReplyController.deleteRule.bind(wechatReplyController));
router.post('/api/test', requireAdmin, wechatReplyController.testKeyword.bind(wechatReplyController));
router.put('/api/event-replies', requireAdmin, wechatReplyController.updateEventReply.bind(wechatReplyController));
router.put('/api/default-reply', requireAdmin, wechatReplyController.updateDefaultReply.bind(wechatReplyController));

module.exports = router;
