const express = require('express');
const router = express.Router();
const Feedback = require('../models/Feedback');
const wechatPermissionService = require('../services/wechatPermissionService');
const wechatService = require('../services/wechatService');

// 微信服务器验证
router.get('/', (req, res) => {
  const { signature, timestamp, nonce, echostr } = req.query;
  if (wechatService.checkSignature(signature, timestamp, nonce)) {
    res.send(echostr);
  } else {
    res.status(401).send('签名验证失败');
  }
});

// 反馈详情页面
router.get('/feedback-detail/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { openid } = req.query;
    if (!openid) return res.status(400).send('Missing openid');

    const feedbackData = await Feedback.findById(id);
    if (!feedbackData) return res.status(404).send('Feedback not found');

    if (feedbackData.image_path) {
      feedbackData.attachment = feedbackData.image_path;
    }

    const permission = await wechatPermissionService.validateUserPermission(openid, feedbackData.store_id);
    if (!permission.hasPermission) {
      return res.status(403).render('wechat/no-permission', { message: permission.message });
    }

    const isHandler = feedbackData.handler_openid === openid;
    const canTakeOrder = feedbackData.status === 'received' && !feedbackData.handler_openid;
    const canComplete = feedbackData.status === 'processing' && isHandler;
    const statusMap = { 'received': '已接收', 'processing': '处理中', 'completed': '已完成' };

    res.render('wechat/feedback-detail', {
      feedback: feedbackData, openid, permission, isHandler, canTakeOrder, canComplete,
      statusText: statusMap[feedbackData.status] || feedbackData.status,
      title: '反馈详情'
    });
  } catch (error) {
    console.error('Error fetching feedback detail:', error);
    res.status(500).render('error', { title: '系统错误', message: '加载页面失败', error });
  }
});

// 更新反馈状态
router.post('/feedback-detail/:id/update-status', async (req, res) => {
  try {
    const { id } = req.params;
    const { action, openid } = req.body;
    if (!openid || !action) return res.status(400).json({ success: false, message: '缺少参数' });

    const feedbackData = await Feedback.findById(id);
    if (!feedbackData) return res.status(404).json({ success: false, message: '反馈记录不存在' });

    const permission = await wechatPermissionService.validateUserPermission(openid, feedbackData.store_id);
    if (!permission.hasPermission) return res.status(403).json({ success: false, message: '无权限' });

    let success = false;
    let message = '';

    if (action === 'take' && feedbackData.status === 'received' && !feedbackData.handler_openid) {
      success = await Feedback.takeOrder(id, { openid, name: permission.realName });
      message = '接单成功';
    } else if (action === 'complete' && feedbackData.status === 'processing' && feedbackData.handler_openid === openid) {
      success = await Feedback.markCompleted(id, openid);
      message = '工单已完成';
    } else {
      return res.status(400).json({ success: false, message: '无效操作或工单状态已变更' });
    }
    
    res.json({ success, message });
  } catch (error) {
    console.error('Error updating feedback status:', error);
    res.status(500).json({ success: false, message: '服务器错误' });
  }
});

module.exports = router; 