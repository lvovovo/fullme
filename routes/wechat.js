const express = require('express');
const router = express.Router();
const wechatService = require('../services/wechatService');
const wechatController = require('../controllers/wechatController');

/**
 * 微信公众号服务器验证
 * GET /wechat
 */
router.get('/', (req, res) => {
  const { signature, timestamp, nonce, echostr } = req.query;
  
  console.log('收到微信服务器验证请求:', { signature, timestamp, nonce, echostr });
  
  if (wechatService.checkSignature(signature, timestamp, nonce)) {
    console.log('微信签名验证成功');
    res.send(echostr);
  } else {
    console.log('微信签名验证失败');
    res.status(401).send('签名验证失败');
  }
});

/**
 * 接收微信消息
 * POST /wechat
 */
router.post('/', (req, res) => {
  const { signature, timestamp, nonce } = req.query;
  
  if (!wechatService.checkSignature(signature, timestamp, nonce)) {
    console.log('微信消息签名验证失败');
    return res.status(401).send('签名验证失败');
  }
  
  console.log('收到微信消息:', req.body);
  
  // 解析XML格式的微信消息
  if (req.body) {
    try {
      const xmlData = req.body.toString();
      console.log('收到的XML数据:', xmlData);
      
      // 简单的XML解析（提取主要字段）
      const fromUserMatch = xmlData.match(/<FromUserName><!\[CDATA\[(.*?)\]\]><\/FromUserName>/);
      const contentMatch = xmlData.match(/<Content><!\[CDATA\[(.*?)\]\]><\/Content>/);
      const msgTypeMatch = xmlData.match(/<MsgType><!\[CDATA\[(.*?)\]\]><\/MsgType>/);
      const createTimeMatch = xmlData.match(/<CreateTime>(\d+)<\/CreateTime>/);
      
      if (fromUserMatch) {
        const openid = fromUserMatch[1];
        const content = contentMatch ? contentMatch[1] : '非文本消息';
        const msgType = msgTypeMatch ? msgTypeMatch[1] : 'unknown';
        const createTime = createTimeMatch ? parseInt(createTimeMatch[1]) : Date.now() / 1000;
        
        console.log('='.repeat(60));
        console.log('🎉 成功获取到用户OpenID！');
        console.log('='.repeat(60));
        console.log('🆔 用户OpenID:', openid);
        console.log('📝 消息内容:', content);
        console.log('📱 消息类型:', msgType);
        console.log('⏰ 消息时间:', new Date(createTime * 1000).toLocaleString('zh-CN'));
        console.log('='.repeat(60));
        console.log('💡 配置步骤：');
        console.log('1. 复制上面的OpenID');
        console.log('2. 编辑.env文件');
        console.log('3. 将WECHAT_ADMIN_OPENIDS的值改为:', openid);
        console.log('4. 重启应用 (Ctrl+C 然后 npm run dev)');
        console.log('='.repeat(60));
      }
    } catch (error) {
      console.error('解析微信消息失败:', error);
    }
  }
  
  // 回复用户
  const replyXml = `<xml>
    <ToUserName><![CDATA[${req.body.toString().match(/<FromUserName><!\[CDATA\[(.*?)\]\]><\/FromUserName>/)?.[1] || ''}]]></ToUserName>
    <FromUserName><![CDATA[${req.body.toString().match(/<ToUserName><!\[CDATA\[(.*?)\]\]><\/ToUserName>/)?.[1] || ''}]]></FromUserName>
    <CreateTime>${Math.floor(Date.now() / 1000)}</CreateTime>
    <MsgType><![CDATA[text]]></MsgType>
    <Content><![CDATA[您好！您的OpenID已记录，管理员可以查看应用日志获取。感谢使用富米客房服务系统！]]></Content>
  </xml>`;
  
  res.set('Content-Type', 'application/xml');
  res.send(replyXml);
});

/**
 * 测试发送模板消息
 * POST /wechat/test
 */
router.post('/test', async (req, res) => {
  try {
    const { openid } = req.body;
    
    if (!openid) {
      return res.status(400).json({
        success: false,
        message: '请提供测试用的openid'
      });
    }
    
    const testFeedbackData = {
      feedbackId: 'TEST001',
      storeName: '富米酒店总店',
      roomNumber: '101',
      content: '这是一条测试反馈消息',
      contact: '13800138000'
    };
    
    const result = await wechatService.sendFeedbackNotification(testFeedbackData);
    
    res.json({
      success: true,
      message: '测试消息发送完成',
      data: result
    });
  } catch (error) {
    console.error('测试发送失败:', error);
    res.status(500).json({
      success: false,
      message: '测试发送失败: ' + error.message
    });
  }
});

/**
 * 获取微信Access Token（仅用于调试）
 * GET /wechat/token
 */
router.get('/token', async (req, res) => {
  try {
    const token = await wechatService.getAccessToken();
    res.json({
      success: true,
      access_token: token
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

/**
 * 获取用户OpenID信息页面
 * GET /wechat/openid
 */
router.get('/openid', wechatController.showOpenIdGuide);

// ========== 微信网页授权流程路由 ==========

/**
 * 权限申请入口 - 自动跳转到微信授权
 * GET /wechat/apply
 */
router.get('/apply', wechatController.apply);

/**
 * 微信网页授权回调
 * GET /wechat/auth/callback
 */
router.get('/auth/callback', wechatController.authCallback);

/**
 * 权限申请表单页面
 * GET /wechat/apply/form
 */
router.get('/apply/form', wechatController.applyForm);

/**
 * 提交权限申请
 * POST /wechat/apply
 */
router.post('/apply', wechatController.submitApplication);

/**
 * 用户权限状态页面
 * GET /wechat/my-permissions
 */
router.get('/my-permissions', wechatController.showUserPermissions);

// ========== 微信交互功能路由 ==========

/**
 * 反馈详情页面
 * GET /wechat/feedback/:id
 */
router.get('/feedback/:id', wechatController.showFeedbackDetail);

/**
 * 接单处理反馈
 * POST /wechat/feedback/:id/take
 */
router.post('/feedback/:id/take', wechatController.takeFeedbackOrder);

/**
 * 完成反馈处理
 * POST /wechat/feedback/:id/complete
 */
router.post('/feedback/:id/complete', wechatController.completeFeedback);

/**
 * 状态变更页面
 * GET /wechat/status/:id
 */
router.get('/status/:id', wechatController.showStatusChange);

/**
 * 无权限页面
 * GET /wechat/no-permission
 */
router.get('/no-permission', wechatController.showNoPermission);

/**
 * 获取用户权限信息API
 * GET /wechat/api/permission/:openid
 */
router.get('/api/permission/:openid', wechatController.getUserPermission);

// ========== 管理员功能路由 ==========

/**
 * 管理员权限申请审核页面
 * GET /wechat/admin/permissions
 */
router.get('/admin/permissions', wechatController.showAdminPermissions);

/**
 * 处理权限申请审核
 * POST /wechat/admin/permissions/:id/:action
 */
router.post('/admin/permissions/:id/:action', wechatController.processPermissionRequest);

module.exports = router; 