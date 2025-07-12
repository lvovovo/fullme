const Feedback = require('../models/Feedback');
const WechatPermission = require('../models/WechatPermission');
const Store = require('../models/Store');
const wechatPermissionService = require('../services/wechatPermissionService');
const wechatService = require('../services/wechatService');
const axios = require('axios');

// 从adminController导入会话存储
const AdminController = require('./adminController');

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
      const appId = process.env.WECHAT_APP_ID;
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
          appid: process.env.WECHAT_APP_ID,
          secret: process.env.WECHAT_APP_SECRET,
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
      const database = require('../config/database');
      const stores = await database.query('SELECT id, name FROM stores ORDER BY name');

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
      if (existingApplication && existingApplication.length > 0) {
        const hasExisting = existingApplication.some(app => 
          app.store_id == storeId && ['pending', 'approved'].includes(app.status)
        );
        if (hasExisting) {
          return res.status(400).json({
            success: false,
            message: '您已经提交过申请，请等待审核'
          });
        }
      }

      // 验证门店是否存在
      const database = require('../config/database');
      const store = await database.query('SELECT id, name FROM stores WHERE id = ?', [storeId]);
      if (!store || store.length === 0) {
        return res.status(400).json({
          success: false,
          message: '选择的门店不存在'
        });
      }

      // 解析用户信息
      let userInfoObj = null;
      if (userInfo) {
        try {
          userInfoObj = typeof userInfo === 'string' ? JSON.parse(userInfo) : userInfo;
        } catch (e) {
          console.warn('解析用户信息失败:', e);
        }
      }

      // 创建权限申请
      const application = await wechatPermissionService.applyPermission({
        openid,
        storeId: parseInt(storeId),
        realName,
        phone,
        reason,
        wechatUserInfo: userInfoObj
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
   * OpenID到姓名的映射
   */
  static getNameByOpenId(openid) {
    const nameMapping = {
      'opN8Q5wPFuAQeuqaPfykeMxhiGCo': '许勋翔',
      'opN8Q5_BzQt-7Muy-jtsUjpd-JS': '罗维'
    };
    return nameMapping[openid] || '未知用户';
  }

  /**
   * 格式化工单状态显示
   */
  static formatWorkOrderStatus(feedback, openid) {
    const userName = this.getNameByOpenId(openid);

    if (feedback.status === 'received') {
      return '待接单';
    } else if (feedback.status === 'processing') {
      const handlerName = this.getNameByOpenId(feedback.handler_openid) || feedback.handler_name || '未知';
      return `${handlerName}-处理中`;
    } else if (feedback.status === 'completed') {
      const handlerName = this.getNameByOpenId(feedback.handler_openid) || feedback.handler_name || '未知';
      return `${handlerName}-已完成`;
    }
    return feedback.status;
  }

  /**
   * [UPDATED] 显示反馈详情页面 - 支持工单号和状态格式
   * GET /wechat/feedback-detail/:id
   */
  static async feedbackDetail(req, res) {
    try {
      const { id } = req.params;
      const { openid } = req.query;

      if (!openid) {
        return res.status(400).render('error', { title: '访问错误', message: '无效的访问链接，缺少用户标识。', error: { status: 400 } });
      }

      // 1. 使用Model获取数据
      const feedbackData = await Feedback.findById(id);

      if (!feedbackData) {
        return res.status(404).render('error', { title: '页面不存在', message: '反馈记录不存在或已被删除。', error: { status: 404 } });
      }

      // 2. 适配视图所需的数据
      if (feedbackData.image_path) {
        feedbackData.attachment = feedbackData.image_path;
      }

      // 3. 权限验证
      const permission = await wechatPermissionService.validateUserPermission(openid, feedbackData.store_id);
      if (!permission.hasPermission) {
        return res.status(403).render('wechat/no-permission', { message: permission.message });
      }

      // 4. 计算视图所需的逻辑状态
      const isHandler = feedbackData.handler_openid === openid;
      const canTakeOrder = feedbackData.status === 'received' && !feedbackData.handler_openid;
      const canComplete = feedbackData.status === 'processing' && isHandler;

      // 5. 格式化工单号（使用联系方式/电话号码）
      const workOrderNumber = feedbackData.contact || feedbackData.user_phone || feedbackData.id;

      // 6. 格式化负责人状态
      const responsiblePersonStatus = this.formatWorkOrderStatus(feedbackData, openid);

      const statusMap = {
        'received': '待接单',
        'processing': '处理中',
        'completed': '已完成'
      };

      res.render('wechat/feedback-detail', {
        feedback: feedbackData,
        openid,
        permission,
        isHandler,
        canTakeOrder,
        canComplete,
        statusText: statusMap[feedbackData.status] || feedbackData.status,
        workOrderNumber,
        responsiblePersonStatus,
        currentUserName: this.getNameByOpenId(openid),
        title: '反馈详情 - 富米内部系统'
      });
    } catch (error) {
      console.error(`[UPDATED feedbackDetail] Error for id: ${req.params.id}:`, error);
      res.status(500).render('error', {
        title: '系统错误',
        message: '加载反馈详情页面时发生服务器内部错误。',
        error: error
      });
    }
  }

  /**
   * 发送微信模板消息通知
   */
  static async sendWechatNotification(feedbackData, action, operatorOpenid) {
    try {
      const operatorName = this.getNameByOpenId(operatorOpenid);
      const workOrderNumber = feedbackData.contact || feedbackData.user_phone || feedbackData.id;

      // 目标OpenID列表
      const targetOpenIds = ['opN8Q5wPFuAQeuqaPfykeMxhiGCo', 'opN8Q5_BzQt-7Muy-jtsUjpd-JS'];

      // 获取access_token
      const tokenResponse = await axios.get('https://api.weixin.qq.com/cgi-bin/token', {
        params: {
          grant_type: 'client_credential',
          appid: process.env.WECHAT_APP_ID,
          secret: process.env.WECHAT_APP_SECRET
        }
      });

      if (tokenResponse.data.errcode) {
        throw new Error(`获取access_token失败: ${tokenResponse.data.errmsg}`);
      }

      const accessToken = tokenResponse.data.access_token;
      const templateId = 'wBArlOcFWkvvdgYJVZworyFy4tylnLEyKfOBKjjNS1Q';

      // 构建状态文本
      let statusText = '';
      if (action === 'take') {
        statusText = `${operatorName}-处理中`;
      } else if (action === 'complete') {
        statusText = `${operatorName}-已完成`;
      }

      // 发送给每个目标用户
      for (const touser of targetOpenIds) {
        // 🔥 使用统一的工单通知模板格式
        // 模板格式：工单号{{character_string1.DATA}} 投诉门店{{thing5.DATA}} 投诉原因{{thing2.DATA}} 负责人{{thing6.DATA}}
        const templateData = {
          touser: touser,
          template_id: templateId,
          url: `http://8.138.197.23:3000/wechat/feedback-detail/${feedbackData.id}?openid=${touser}`,
          data: {
            character_string1: {
              value: workOrderNumber, // 工单号：优先使用电话号码
              color: '#173177'
            },
            thing5: {
              value: `${feedbackData.storeName || '门店'}-${feedbackData.roomNumber || '房间'}`, // 投诉门店
              color: '#173177'
            },
            thing2: {
              value: feedbackData.content ? feedbackData.content.substring(0, 20) : '工单处理', // 投诉原因
              color: '#666666'
            },
            thing6: {
              value: statusText, // 负责人：名字-状态
              color: action === 'complete' ? '#00AA00' : '#FF8C00'
            }
          }
        };

        await axios.post(`https://api.weixin.qq.com/cgi-bin/message/template/send?access_token=${accessToken}`, templateData);
      }

      console.log(`✅ 微信通知发送成功: 工单${workOrderNumber} ${statusText}`);
    } catch (error) {
      console.error('发送微信通知失败:', error);
      // 通知失败不影响主要业务流程
    }
  }

  /**
   * [UPDATED] 更新反馈状态 - 支持微信通知和权限控制
   * POST /wechat/feedback-detail/:id/update-status
   */
  static async updateFeedbackStatus(req, res) {
    try {
      const { id } = req.params;
      const { action, openid } = req.body;

      if (!openid || !action) {
        return res.status(400).json({ success: false, message: '缺少必要的操作参数。' });
      }

      const feedbackData = await Feedback.findById(id);
      if (!feedbackData) {
        return res.status(404).json({ success: false, message: '反馈记录不存在。' });
      }

      const permission = await wechatPermissionService.validateUserPermission(openid, feedbackData.store_id);
      if (!permission.hasPermission) {
        return res.status(403).json({ success: false, message: '您没有权限处理该门店的反馈。' });
      }

      const operatorName = this.getNameByOpenId(openid);
      let success = false;
      let message = '';

      if (action === 'take') {
        // 接单操作
        if (feedbackData.status !== 'received' || feedbackData.handler_openid) {
          return res.status(400).json({ success: false, message: '该工单已被处理或无法接单。' });
        }

        success = await Feedback.takeOrder(id, { openid, name: operatorName });
        message = '接单成功';

        if (success) {
          // 发送微信通知
          await this.sendWechatNotification(feedbackData, action, openid);
        }

      } else if (action === 'complete') {
        // 完成操作 - 只有接单人才能完成
        if (feedbackData.handler_openid !== openid) {
          return res.status(403).json({ success: false, message: '只有接单人才能完成此工单。' });
        }

        if (feedbackData.status !== 'processing') {
          return res.status(400).json({ success: false, message: '工单状态不正确，无法完成。' });
        }

        success = await Feedback.markCompleted(id, openid);
        message = '工单已标记为完成';

        if (success) {
          // 发送微信通知
          await this.sendWechatNotification(feedbackData, action, openid);
        }

      } else {
        return res.status(400).json({ success: false, message: '无效的操作。' });
      }

      if (success) {
        res.json({ success: true, message });
      } else {
        res.status(400).json({ success: false, message: '操作失败，工单状态可能已被改变。' });
      }
    } catch (error) {
      console.error(`[UPDATED updateFeedbackStatus] Error for id: ${req.params.id}:`, error);
      res.status(500).json({ success: false, message: '服务器错误，操作失败。' });
    }
  }

  /**
   * 显示管理员权限审核页面
   * GET /wechat/admin/permissions
   */
  static async showAdminPermissions(req, res) {
    try {
      const openid = req.query.openid || req.user?.openid;
      
      if (!openid) {
        return res.status(400).render('error', {
          title: '访问错误 - 富米内部系统',
          message: '缺少用户标识，请从微信消息链接进入'
        });
      }

      // 验证管理员权限
      const isAdmin = WechatPermission.isSuperAdmin(openid);
      if (!isAdmin) {
        return res.status(403).render('error', {
          title: '权限不足 - 富米内部系统',
          message: '您没有管理员权限，无法访问此页面'
        });
      }

      // 获取待审核的申请列表
      const pendingRequests = await WechatPermission.getPendingRequests(50, 0);
      const pendingCount = await WechatPermission.getPendingRequestCount();

      // 获取所有门店列表
      const stores = await Store.getAll();

      res.render('wechat/admin-permissions', {
        title: '权限审核管理 - 富米内部系统',
        openid,
        pendingRequests,
        pendingCount,
        stores,
        currentPage: 'admin-permissions'
      });
    } catch (error) {
      console.error('显示管理员权限审核页面失败:', error);
      res.status(500).render('error', {
        title: '错误 - 富米内部系统',
        message: '页面加载失败'
      });
    }
  }

  /**
   * 处理权限申请审核API
   * POST /wechat/admin/permissions/:id/:action
   */
  static async processPermissionRequest(req, res) {
    try {
      const requestId = req.params.id;
      const action = req.params.action; // 'approve' 或 'reject'
      const { adminOpenid, reason = '' } = req.body;

      // 验证参数
      if (!requestId || !action || !adminOpenid) {
        return res.status(400).json({
          success: false,
          message: '参数不完整'
        });
      }

      // 验证管理员权限
      const isAdmin = WechatPermission.isSuperAdmin(adminOpenid);
      if (!isAdmin) {
        return res.status(403).json({
          success: false,
          message: '您没有管理员权限'
        });
      }

      // 验证审核动作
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
          message: action === 'approve' ? '申请已批准' : '申请已拒绝',
          data: {
            requestId: parseInt(requestId),
            action,
            status: result.status
          }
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
        message: '处理申请失败: ' + error.message
      });
    }
  }

  /**
   * 获取权限申请详情API
   * GET /wechat/admin/permissions/:id
   */
  static async getPermissionRequestDetail(req, res) {
    try {
      const requestId = req.params.id;
      const adminOpenid = req.query.openid;

      // 验证管理员权限
      const isAdmin = WechatPermission.isSuperAdmin(adminOpenid);
      if (!isAdmin) {
        return res.status(403).json({
          success: false,
          message: '您没有管理员权限'
        });
      }

      // 获取申请详情
      const request = await WechatPermission.findById(requestId);
      if (!request) {
        return res.status(404).json({
          success: false,
          message: '申请记录不存在'
        });
      }

      res.json({
        success: true,
        data: request
      });
    } catch (error) {
      console.error('获取权限申请详情失败:', error);
      res.status(500).json({
        success: false,
        message: '获取详情失败'
      });
    }
  }

  /**
   * 批量处理权限申请API
   * POST /wechat/admin/permissions/batch/:action
   */
  static async batchProcessPermissionRequests(req, res) {
    try {
      const action = req.params.action; // 'approve' 或 'reject'
      const { requestIds, adminOpenid, reason = '' } = req.body;

      // 验证参数
      if (!requestIds || !Array.isArray(requestIds) || requestIds.length === 0) {
        return res.status(400).json({
          success: false,
          message: '请选择要处理的申请'
        });
      }

      // 验证管理员权限
      const isAdmin = WechatPermission.isSuperAdmin(adminOpenid);
      if (!isAdmin) {
        return res.status(403).json({
          success: false,
          message: '您没有管理员权限'
        });
      }

      // 验证审核动作
      if (!['approve', 'reject'].includes(action)) {
        return res.status(400).json({
          success: false,
          message: '无效的操作类型'
        });
      }

      let successCount = 0;
      const errors = [];

      // 逐个处理申请
      for (const requestId of requestIds) {
        try {
          const result = await wechatPermissionService.processPermissionRequest(requestId, action, {
            adminOpenid,
            reason
          });
          
          if (result.success) {
            successCount++;
          } else {
            errors.push(`申请 ${requestId}: ${result.message}`);
          }
        } catch (error) {
          errors.push(`申请 ${requestId}: ${error.message}`);
        }
      }

      res.json({
        success: true,
        message: `成功处理 ${successCount}/${requestIds.length} 条申请`,
        data: {
          successCount,
          totalCount: requestIds.length,
          action,
          errors
        }
      });

    } catch (error) {
      console.error('批量处理权限申请失败:', error);
      res.status(500).json({
        success: false,
        message: '批量处理失败'
      });
    }
  }

  /**
   * 添加管理员微信授权回调
   * GET /wechat/add-manager-callback
   */
  static async addManagerCallback(req, res) {
    try {
      const { code, state, sessionId } = req.query;

      console.log('收到添加管理员授权回调:', { 
        code: code ? 'exists' : 'missing', 
        state, 
        sessionId 
      });

      if (!code || !sessionId) {
        return res.render('error', {
          title: '授权失败',
          message: '授权失败或会话信息丢失',
          error: { status: 400 }
        });
      }

      // 获取会话信息
      const session = AdminController.qrCodeSessions.get(sessionId);
      if (!session) {
        return res.render('error', {
          title: '会话过期',
          message: '扫码会话已过期，请重新生成二维码',
          error: { status: 400 }
        });
      }

      // 通过code获取access_token
      const tokenResponse = await axios.get('https://api.weixin.qq.com/sns/oauth2/access_token', {
        params: {
          appid: process.env.WECHAT_APP_ID,
          secret: process.env.WECHAT_APP_SECRET,
          code: code,
          grant_type: 'authorization_code'
        }
      });

      console.log('获取添加管理员token响应:', tokenResponse.data);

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

      console.log('获取添加管理员用户信息响应:', userResponse.data);

      if (userResponse.data.errcode) {
        throw new Error(`获取用户信息失败: ${userResponse.data.errmsg}`);
      }

      const userInfo = userResponse.data;

      // 更新会话状态
      session.status = 'scanned';
      session.userInfo = {
        openid: openid,
        nickname: userInfo.nickname,
        headimgurl: userInfo.headimgurl
      };
      AdminController.qrCodeSessions.set(sessionId, session);

      console.log(`✅ 用户扫码成功: ${userInfo.nickname} (${openid}) → ${session.storeName}`);

      // 渲染成功页面
      res.render('wechat/add-manager-success', {
        title: '扫码成功',
        userInfo: userInfo,
        storeInfo: {
          storeId: session.storeId,
          storeName: session.storeName
        },
        message: '扫码成功！请等待管理员确认添加。'
      });

    } catch (error) {
      console.error('添加管理员微信授权回调处理失败:', error);
      res.render('error', {
        title: '授权处理失败',
        message: '处理微信授权时出现错误：' + error.message,
        error: { status: 500 }
      });
    }
  }

}

module.exports = WechatController; 