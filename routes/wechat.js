const express = require('express');
const router = express.Router();
const wechatService = require('../services/wechatService');
const wechatController = require('../controllers/wechatController');
const wechatPermissionService = require('../services/wechatPermissionService');
const adminController = require('../controllers/adminController');

// 微信服务器验证
router.get('/', (req, res) => {
  const { signature, timestamp, nonce, echostr } = req.query;
  if (wechatService.checkSignature(signature, timestamp, nonce)) {
    res.send(echostr);
  } else {
    res.status(401).send('签名验证失败');
  }
});

// 接收微信消息推送
router.post('/', async (req, res) => {
  try {
    // 解析XML消息
    const xml2js = require('xml2js');
    const parser = new xml2js.Parser({ explicitArray: false });

    let messageData;
    let xmlString;

    // 处理不同类型的请求体
    if (Buffer.isBuffer(req.body)) {
      // 如果是Buffer（来自express.raw中间件）
      xmlString = req.body.toString('utf8');
    } else if (typeof req.body === 'string') {
      // 如果是字符串
      xmlString = req.body;
    } else {
      // 如果已经是对象，直接使用
      messageData = req.body;
    }

    // 解析XML字符串
    if (xmlString && !messageData) {
      const result = await parser.parseStringPromise(xmlString);
      messageData = result.xml;
    }

    // 处理消息并获取回复
    const reply = await wechatService.handleMessage(messageData);

    if (reply) {
      res.set('Content-Type', 'application/xml');
      res.send(reply);
    } else {
      res.send('success');
    }
  } catch (error) {
    console.error('处理微信消息失败:', error);
    res.send('success');
  }
});
  
// 权限申请页面
router.get('/apply', wechatController.applyForm);
router.post('/apply', wechatController.submitApplication);

// 微信OAuth回调
router.get('/auth/callback', wechatController.authCallback);

// 核心功能：反馈详情页面
router.get('/feedback-detail/:id', wechatController.feedbackDetail);

// 核心功能：更新反馈状态 (接单/完成)
// **THIS IS THE CRITICAL MISSING ROUTE**
router.post('/feedback-detail/:id/update-status', wechatController.updateFeedbackStatus);

// 微信权限管理页面（简化路径）
router.get('/permissions', async (req, res) => {
  try {
    const pending = await wechatPermissionService.getPendingApplications();
    res.render('wechat/admin-permissions', { 
      pending, 
      title: '微信权限管理',
      user: req.session.user,
      isAuthenticated: true
    });
  } catch (error) {
    console.error('微信权限页面渲染失败:', error);
    res.status(500).render('error', { 
      title: '错误',
      message: '微信权限管理页面加载失败',
      error: error
    });
  }
});

// 一个简单的管理员页面示例，用于审批
router.get('/admin/permissions', async (req, res) => {
  try {
    const pending = await wechatPermissionService.getPendingApplications();
    res.render('wechat/admin-permissions', { pending, title: '权限审批' });
  } catch (error) {
    res.status(500).render('error', { 
      title: '错误',
      error 
    });
  }
});

// 处理权限申请的路由
router.post('/admin/permissions/process', async (req, res) => {
  try {
        const { requestId, action, adminOpenid, reason } = req.body;
        const result = await wechatPermissionService.processPermissionRequest(requestId, action, { adminOpenid, reason });
        if(result.success) {
            res.redirect('/wechat/admin/permissions');
        } else {
            res.status(400).render('error', { 
              title: '错误',
              message: result.message, 
              error: {} 
            });
        }
  } catch (error) {
        res.status(500).render('error', { 
          title: '错误',
          error 
        });
    }
});

// 添加管理员OAuth回调路由
router.get('/add-manager-callback', adminController.addManagerCallback);

module.exports = router;