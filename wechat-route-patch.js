// 微信路由补丁 - 添加反馈详情页面路由

/**
 * 反馈详情页面（从微信工单点击跳转）
 * GET /wechat/feedback-detail/:id
 */
router.get('/feedback-detail/:id', wechatController.feedbackDetail);

/**
 * 更新反馈状态
 * POST /wechat/feedback-detail/:id/update-status
 */
router.post('/feedback-detail/:id/update-status', wechatController.updateFeedbackStatus);

module.exports = router; 