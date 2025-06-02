const Feedback = require('../models/Feedback');
const WechatPermission = require('../models/WechatPermission');
const Store = require('../models/Store');
const wechatPermissionService = require('../services/wechatPermissionService');
const wechatService = require('../services/wechatService');
const axios = require('axios');

/**
 * 微信交互控制器
 */
class WechatController {

  /**
   * 微信网页授权 - 申请入口（自动跳转到微信授权）
   * GET /wechat/apply
   */
  static async apply(req, res) {
    try {
      const appId = process.env.WECHAT_APPID;
      const baseUrl = process.env.WECHAT_BASE_URL || 'http://localhost:3000';
      const redirectUri = encodeURIComponent(`${baseUrl}/wechat/auth/callback`);
      const scope = 'snsapi_userinfo'; // 需要用户信息
      const state = 'apply_permission'; // 标识这是权限申请流程

      if (!appId) {
        return res.render('wechat/error', {
          title: '配置错误',
          message: '微信公众号AppID未配置，请联系管理员',
          backUrl: '/wechat/openid'
        });
      }

      // 构建微信网页授权URL
      const authUrl = `https://open.weixin.qq.com/connect/oauth2/authorize?appid=${appId}&redirect_uri=${redirectUri}&response_type=code&scope=${scope}&state=${state}#wechat_redirect`;

      console.log('生成授权URL:', authUrl);

      // 自动跳转到微信授权页面
      res.redirect(authUrl);

    } catch (error) {
      console.error('申请权限跳转失败:', error);
      res.render('wechat/error', {
        title: '系统错误',
        message: '申请权限时出现错误，请稍后再试',
        backUrl: '/wechat/openid'
      });
    }
  }

  /**
   * 微信网页授权回调处理
   * GET /wechat/auth/callback
   */
  static async authCallback(req, res) {
    try {
      const { code, state } = req.query;

      console.log('收到授权回调:', { code: code ? 'exists' : 'missing', state });

      if (!code) {
        return res.render('wechat/error', {
          title: '授权失败',
          message: '用户取消授权或授权失败',
          backUrl: '/wechat/apply'
        });
      }

      // 通过code获取access_token
      const tokenResponse = await axios.get('https://api.weixin.qq.com/sns/oauth2/access_token', {
        params: {
          appid: process.env.WECHAT_APPID,
          secret: process.env.WECHAT_SECRET,
          code: code,
          grant_type: 'authorization_code'
        }
      });

      console.log('获取token响应:', tokenResponse.data);

      if (tokenResponse.data.errcode) {
        throw new Error(`获取access_token失败: ${tokenResponse.data.errmsg}`);
      }

      const { access_token, openid } = tokenResponse.data;

      // 通过access_token获取用户信息
      const userResponse = await axios.get('https://api.weixin.qq.com/sns/userinfo', {
        params: {
          access_token: access_token,
          openid: openid,
          lang: 'zh_CN'
        }
      });

      console.log('获取用户信息响应:', userResponse.data);

      if (userResponse.data.errcode) {
        throw new Error(`获取用户信息失败: ${userResponse.data.errmsg}`);
      }

      const userInfo = userResponse.data;

      // 根据state参数决定跳转目标
      if (state === 'apply_permission') {
        // 跳转到权限申请表单，携带用户信息
        res.redirect(`/wechat/apply/form?openid=${openid}&userinfo=${encodeURIComponent(JSON.stringify(userInfo))}`);
      } else {
        // 其他情况跳转到默认页面
        res.redirect('/wechat/openid');
      }

    } catch (error) {
      console.error('微信授权回调处理失败:', error);
      res.render('wechat/error', {
        title: '授权处理失败',
        message: '处理微信授权时出现错误：' + error.message,
        backUrl: '/wechat/apply'
      });
    }
  }

  /**
   * 权限申请表单页面
   * GET /wechat/apply/form
   */
  static async applyForm(req, res) {
    try {
      const { openid, userinfo } = req.query;

      if (!openid) {
        return res.redirect('/wechat/apply'); // 重新走授权流程
      }

      let userInfoObj = null;
      if (userinfo) {
        try {
          userInfoObj = JSON.parse(decodeURIComponent(userinfo));
        } catch (e) {
          console.warn('解析用户信息失败:', e);
        }
      }

      // 检查是否已有权限申请
      const existingPermission = await WechatPermission.findByOpenId(openid);
      
      // 获取门店列表
      const { query } = require('../config/database');
      const stores = await query('SELECT id, name FROM stores ORDER BY name');

      res.render('wechat/apply-form', {
        title: '申请权限',
        openid: openid,
        userInfo: userInfoObj,
        stores: stores,
        existingPermission: existingPermission,
        baseUrl: process.env.WECHAT_BASE_URL || 'http://localhost:3000'
      });

    } catch (error) {
      console.error('权限申请表单页面错误:', error);
      res.render('wechat/error', {
        title: '页面错误',
        message: '加载申请表单时出现错误',
        backUrl: '/wechat/apply'
      });
    }
  }

  /**
   * 提交权限申请
   * POST /wechat/apply
   */
  static async submitApplication(req, res) {
    try {
      const { openid, storeId, realName, phone, reason, userInfo } = req.body;

      if (!openid || !storeId || !realName || !phone) {
        return res.status(400).json({
          success: false,
          message: '请填写完整信息'
        });
      }

      // 检查是否已有申请
      const existingApplication = await WechatPermission.findByOpenId(openid);
      if (existingApplication) {
        return res.status(400).json({
          success: false,
          message: '您已经提交过申请，请等待审核'
        });
      }

      // 验证门店是否存在
      const { query } = require('../config/database');
      const store = await query('SELECT id, name FROM stores WHERE id = ?', [storeId]);
      if (!store || store.length === 0) {
        return res.status(400).json({
          success: false,
          message: '选择的门店不存在'
        });
      }

      // 创建权限申请
      const application = await wechatPermissionService.applyPermission({
        openid,
        storeId: parseInt(storeId),
        realName,
        phone,
        reason,
        userInfo: userInfo ? JSON.parse(userInfo) : null
      });

      if (application.success) {
        res.json({
          success: true,
          message: '申请提交成功，请等待管理员审核'
        });
      } else {
        res.status(400).json({
          success: false,
          message: application.message
        });
      }

    } catch (error) {
      console.error('提交权限申请失败:', error);
      res.status(500).json({
        success: false,
        message: '系统错误，请稍后再试'
      });
    }
  }

  /**
   * 显示OpenID获取指南页面
   * GET /wechat/openid
   */
  static async showOpenIdGuide(req, res) {
    try {
      res.render('wechat/openid-guide', {
        title: '微信配置指南'
      });
    } catch (error) {
      console.error('显示OpenID指南失败:', error);
      res.status(500).render('error', { 
        title: '系统错误',
        message: '页面加载失败',
        error: { status: 500 }
      });
    }
  }

  /**
   * 显示用户权限状态页面
   * GET /wechat/my-permissions
   */
  static async showUserPermissions(req, res) {
    try {
      const { openid } = req.query;
      
      if (!openid) {
        return res.render('wechat/error', {
          title: '参数错误',
          message: '缺少用户标识',
          backUrl: '/wechat/openid'
        });
      }

      const permissions = await WechatPermission.findByOpenId(openid);
      
      res.render('wechat/user-permissions', {
        title: '我的权限',
        openid,
        permissions
      });
    } catch (error) {
      console.error('显示用户权限失败:', error);
      res.status(500).render('error', { 
        title: '系统错误',
        message: '页面加载失败',
        error: { status: 500 }
      });
    }
  }

  /**
   * 显示反馈详情页面
   * GET /wechat/feedback/:id
   */
  static async showFeedbackDetail(req, res) {
    try {
      const feedbackId = req.params.id;
      const openid = req.query.openid; // 从微信消息链接获取

      if (!openid) {
        return res.status(400).render('error', { 
          title: '访问错误',
          message: '无效的访问链接',
          error: { status: 400 }
        });
      }

      // 获取反馈详情（包含日志）
      const feedback = await Feedback.findByIdWithLogs(feedbackId);
      if (!feedback) {
        return res.status(404).render('error', { 
          title: '页面不存在',
          message: '反馈记录不存在',
          error: { status: 404 }
        });
      }

      // 验证用户权限
      const permission = await wechatPermissionService.validateUserPermission(openid, feedback.store_id);
      if (!permission.hasPermission) {
        return res.status(403).render('wechat/no-permission', { 
          message: permission.message 
        });
      }

      // 获取用户信息（判断是否为处理人）
      const isHandler = feedback.handler_openid === openid;
      const canTakeOrder = feedback.status === 'received' && !feedback.handler_openid;
      const canComplete = feedback.status === 'processing' && isHandler;

      res.render('wechat/feedback-detail', {
        feedback,
        openid,
        permission,
        isHandler,
        canTakeOrder,
        canComplete,
        title: '反馈详情'
      });
    } catch (error) {
      console.error('显示反馈详情失败:', error);
      res.status(500).render('error', { 
        title: '系统错误',
        message: '系统错误',
        error: { status: 500 }
      });
    }
  }

  /**
   * 接单处理反馈
   * POST /wechat/feedback/:id/take
   */
  static async takeFeedbackOrder(req, res) {
    try {
      const feedbackId = req.params.id;
      const { openid, name } = req.body;

      if (!openid || !name) {
        return res.status(400).json({ 
          success: false, 
          message: '缺少必要参数' 
        });
      }

      // 获取反馈信息验证权限
      const feedback = await Feedback.findById(feedbackId);
      if (!feedback) {
        return res.status(404).json({ 
          success: false, 
          message: '反馈记录不存在' 
        });
      }

      // 验证用户权限
      const permission = await wechatPermissionService.validateUserPermission(openid, feedback.store_id);
      if (!permission.hasPermission) {
        return res.status(403).json({ 
          success: false, 
          message: '您没有权限处理该门店的反馈' 
        });
      }

      // 接单处理
      await Feedback.takeOrder(feedbackId, { openid, name });

      // 发送进度通知
      const updatedFeedback = await Feedback.findById(feedbackId);
      await wechatService.sendProgressNotification({
        id: updatedFeedback.id,
        storeId: updatedFeedback.store_id,
        storeName: updatedFeedback.store_name,
        roomNumber: updatedFeedback.room_number,
        contact: updatedFeedback.contact,
        handlerName: name
      });

      res.json({ 
        success: true, 
        message: '接单成功' 
      });
    } catch (error) {
      console.error('接单失败:', error);
      res.status(500).json({ 
        success: false, 
        message: error.message || '接单失败' 
      });
    }
  }

  /**
   * 完成反馈处理
   * POST /wechat/feedback/:id/complete
   */
  static async completeFeedback(req, res) {
    try {
      const feedbackId = req.params.id;
      const { openid, remarks = '' } = req.body;

      if (!openid) {
        return res.status(400).json({ 
          success: false, 
          message: '缺少必要参数' 
        });
      }

      // 获取反馈信息
      const feedback = await Feedback.findById(feedbackId);
      if (!feedback) {
        return res.status(404).json({ 
          success: false, 
          message: '反馈记录不存在' 
        });
      }

      // 验证是否为处理人
      if (feedback.handler_openid !== openid) {
        return res.status(403).json({ 
          success: false, 
          message: '只有接单人可以完成处理' 
        });
      }

      // 标记完成
      const success = await Feedback.markCompleted(feedbackId, openid);
      if (!success) {
        return res.status(400).json({ 
          success: false, 
          message: '完成操作失败' 
        });
      }

      // 添加完成日志
      await Feedback.addLog(feedbackId, openid, feedback.handler_name, 'complete', 'processing', 'completed', remarks);

      // 发送完成通知
      await wechatService.sendCompletionNotification({
        id: feedback.id,
        storeId: feedback.store_id,
        storeName: feedback.store_name,
        roomNumber: feedback.room_number,
        contact: feedback.contact
      });

      res.json({ 
        success: true, 
        message: '处理完成' 
      });
    } catch (error) {
      console.error('完成处理失败:', error);
      res.status(500).json({ 
        success: false, 
        message: error.message || '完成处理失败' 
      });
    }
  }

  /**
   * 显示状态变更页面
   * GET /wechat/status/:id
   */
  static async showStatusChange(req, res) {
    try {
      const feedbackId = req.params.id;
      const openid = req.query.openid;

      if (!openid) {
        return res.status(400).render('error', { 
          title: '访问错误',
          message: '无效的访问链接',
          error: { status: 400 }
        });
      }

      // 获取反馈详情
      const feedback = await Feedback.findById(feedbackId);
      if (!feedback) {
        return res.status(404).render('error', { 
          title: '页面不存在',
          message: '反馈记录不存在',
          error: { status: 404 }
        });
      }

      res.render('wechat/status-change', {
        feedback,
        openid,
        title: '状态变更'
      });
    } catch (error) {
      console.error('显示状态变更页面失败:', error);
      res.status(500).render('error', { 
        title: '系统错误',
        message: '系统错误',
        error: { status: 500 }
      });
    }
  }

  /**
   * 显示无权限页面
   * GET /wechat/no-permission
   */
  static async showNoPermission(req, res) {
    try {
      const message = req.query.message || '您没有权限访问该资源';
      
      res.render('wechat/no-permission', {
        title: '权限不足',
        message: message
      });
    } catch (error) {
      console.error('显示无权限页面失败:', error);
      res.status(500).render('error', { 
        title: '系统错误',
        message: '页面加载失败',
        error: { status: 500 }
      });
    }
  }

  /**
   * 获取用户权限信息API
   * GET /wechat/api/permission/:openid
   */
  static async getUserPermission(req, res) {
    try {
      const openid = req.params.openid;
      
      if (!openid) {
        return res.status(400).json({
          success: false,
          message: '缺少用户标识'
        });
      }

      const permission = await WechatPermission.findByOpenId(openid);
      
      res.json({
        success: true,
        data: permission
      });
    } catch (error) {
      console.error('获取用户权限失败:', error);
      res.status(500).json({
        success: false,
        message: '获取权限信息失败'
      });
    }
  }

  /**
   * 管理员权限申请审核页面
   * GET /wechat/admin/permissions
   */
  static async showAdminPermissions(req, res) {
    try {
      const { openid } = req.query;
      
      // 验证管理员权限
      const isAdmin = await wechatPermissionService.isAdmin(openid);
      if (!isAdmin) {
        return res.status(403).render('wechat/no-permission', {
          title: '权限不足',
          message: '您没有管理员权限'
        });
      }

      // 获取待审核的权限申请
      const pendingRequests = await WechatPermission.getPendingRequests();
      
      res.render('wechat/admin-permissions', {
        title: '权限申请管理',
        requests: pendingRequests,
        adminOpenid: openid
      });
    } catch (error) {
      console.error('显示管理员权限页面失败:', error);
      res.status(500).render('error', { 
        title: '系统错误',
        message: '页面加载失败',
        error: { status: 500 }
      });
    }
  }

  /**
   * 处理权限申请审核
   * POST /wechat/admin/permissions/:id/:action
   */
  static async processPermissionRequest(req, res) {
    try {
      const requestId = req.params.id;
      const action = req.params.action; // 'approve' 或 'reject'
      const { adminOpenid, reason = '' } = req.body;

      // 验证管理员权限
      const isAdmin = await wechatPermissionService.isAdmin(adminOpenid);
      if (!isAdmin) {
        return res.status(403).json({
          success: false,
          message: '您没有管理员权限'
        });
      }

      if (!['approve', 'reject'].includes(action)) {
        return res.status(400).json({
          success: false,
          message: '无效的操作类型'
        });
      }

      // 处理权限申请
      const result = await wechatPermissionService.processPermissionRequest(requestId, action, {
        adminOpenid,
        reason
      });

      if (result.success) {
        res.json({
          success: true,
          message: action === 'approve' ? '申请已批准' : '申请已拒绝'
        });
      } else {
        res.status(400).json({
          success: false,
          message: result.message
        });
      }

    } catch (error) {
      console.error('处理权限申请失败:', error);
      res.status(500).json({
        success: false,
        message: '处理申请失败'
      });
    }
  }
}

module.exports = WechatController; 