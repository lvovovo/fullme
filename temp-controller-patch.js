const fs = require('fs');
const path = require('path');

const correctControllerContent = `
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
      const appId = process.env.WECHAT_APPID;
      const baseUrl = process.env.WECHAT_BASE_URL || 'http://localhost:3000';
      const redirectUri = encodeURIComponent(\`\${baseUrl}/wechat/auth/callback\`);
      const scope = 'snsapi_userinfo'; // 需要用户信息
      const state = 'apply_permission'; // 标识这是权限申请流程

      if (!appId) {
        return res.render('wechat/error', {
          title: '配置错误',
          message: '微信公众号AppID未配置，请联系管理员',
          backUrl: '/wechat/openid'
        });
      }

      const authUrl = \`https://open.weixin.qq.com/connect/oauth2/authorize?appid=\${appId}&redirect_uri=\${redirectUri}&response_type=code&scope=\${scope}&state=\${state}#wechat_redirect\`;
      res.redirect(authUrl);
    } catch (error) {
      console.error('申请权限跳转失败:', error);
      res.render('wechat/error', {
        title: '系统错误',
        message: '申请权限时出现错误，请稍后再试',
        backUrl: '/wechat/apply'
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
      if (!code) {
        return res.render('wechat/error', {
          title: '授权失败',
          message: '用户取消授权或授权失败',
          backUrl: '/wechat/apply'
        });
      }

      const tokenResponse = await axios.get('https://api.weixin.qq.com/sns/oauth2/access_token', {
        params: {
          appid: process.env.WECHAT_APPID,
          secret: process.env.WECHAT_SECRET,
          code: code,
          grant_type: 'authorization_code'
        }
      });

      if (tokenResponse.data.errcode) {
        throw new Error(\`获取access_token失败: \${tokenResponse.data.errmsg}\`);
      }

      const { access_token, openid } = tokenResponse.data;
      const userResponse = await axios.get('https://api.weixin.qq.com/sns/userinfo', {
        params: {
          access_token: access_token,
          openid: openid,
          lang: 'zh_CN'
        }
      });

      if (userResponse.data.errcode) {
        throw new Error(\`获取用户信息失败: \${userResponse.data.errmsg}\`);
      }

      const userInfo = userResponse.data;
      if (state === 'apply_permission') {
        res.redirect(\`/wechat/apply/form?openid=\${openid}&userinfo=\${encodeURIComponent(JSON.stringify(userInfo))}\`);
      } else {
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
      if (!openid) return res.redirect('/wechat/apply');

      let userInfoObj = null;
      if (userinfo) {
        try {
          userInfoObj = JSON.parse(decodeURIComponent(userinfo));
        } catch (e) {
          console.warn('解析用户信息失败:', e);
        }
      }

      const existingPermission = await WechatPermission.findByOpenId(openid);
      const { query } = require('../config/database');
      const stores = await query('SELECT id, name FROM stores ORDER BY name');

      res.render('wechat/apply-form', {
        title: '申请权限',
        openid,
        userInfo: userInfoObj,
        stores,
        existingPermission,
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
        return res.status(400).json({ success: false, message: '请填写完整信息' });
      }

      const existingApplication = await WechatPermission.findByOpenId(openid);
      if (existingApplication && existingApplication.some(app => app.store_id == storeId && ['pending', 'approved'].includes(app.status))) {
        return res.status(400).json({ success: false, message: '您已经提交过申请，请等待审核' });
      }

      const { query } = require('../config/database');
      const store = await query('SELECT id, name FROM stores WHERE id = ?', [storeId]);
      if (!store || store.length === 0) {
        return res.status(400).json({ success: false, message: '选择的门店不存在' });
      }

      let userInfoObj = null;
      if (userInfo) {
        try {
          userInfoObj = typeof userInfo === 'string' ? JSON.parse(userInfo) : userInfo;
        } catch (e) {
          console.warn('解析用户信息失败:', e);
        }
      }

      const application = await wechatPermissionService.applyPermission({
        openid,
        storeId: parseInt(storeId),
        realName,
        phone,
        reason,
        wechatUserInfo: userInfoObj
      });

      if (application.success) {
        res.json({ success: true, message: '申请提交成功，请等待管理员审核' });
      } else {
        res.status(400).json({ success: false, message: application.message });
      }
    } catch (error) {
      console.error('提交权限申请失败:', error);
      res.status(500).json({ success: false, message: '系统错误，请稍后再试' });
    }
  }

  /**
   * 显示OpenID获取指南页面
   * GET /wechat/openid
   */
  static async showOpenIdGuide(req, res) {
    try {
      res.render('wechat/openid-guide', { title: '微信配置指南' });
    } catch (error) {
      console.error('显示OpenID指南失败:', error);
      res.status(500).render('error', { title: '系统错误', message: '页面加载失败', error: { status: 500 } });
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
        return res.render('wechat/error', { title: '参数错误', message: '缺少用户标识', backUrl: '/wechat/openid' });
      }
      const permissions = await WechatPermission.findByOpenId(openid);
      res.render('wechat/user-permissions', { title: '我的权限', openid, permissions });
  } catch (error) {
      console.error('显示用户权限失败:', error);
      res.status(500).render('error', { title: '系统错误', message: '页面加载失败', error: { status: 500 } });
    }
  }

  /**
   * (DEPRECATED) 旧的反馈详情路由
   * GET /wechat/feedback/:id
   */
  static async showFeedbackDetail(req, res) {
    return res.redirect(\`/wechat/feedback-detail/\${req.params.id}?\${new URLSearchParams(req.query).toString()}\`);
  }

  /**
   * 添加管理员微信授权回调
   * GET /wechat/add-manager-callback
   */
  static async addManagerCallback(req, res) {
    try {
      const { code, state, sessionId } = req.query;
      if (!code || !sessionId) {
        return res.render('error', { title: '授权失败', message: '授权失败或会话信息丢失', error: { status: 400 } });
      }

      const session = AdminController.qrCodeSessions.get(sessionId);
      if (!session) {
        return res.render('error', { title: '会话过期', message: '扫码会话已过期，请重新生成二维码', error: { status: 400 } });
      }

      const tokenResponse = await axios.get('https://api.weixin.qq.com/sns/oauth2/access_token', {
        params: {
          appid: process.env.WECHAT_APPID,
          secret: process.env.WECHAT_SECRET,
          code,
          grant_type: 'authorization_code'
        }
      });

      if (tokenResponse.data.errcode) throw new Error(\`获取access_token失败: \${tokenResponse.data.errmsg}\`);
      
      const { access_token, openid } = tokenResponse.data;
      const userResponse = await axios.get('https://api.weixin.qq.com/sns/userinfo', {
        params: { access_token, openid, lang: 'zh_CN' }
      });

      if (userResponse.data.errcode) throw new Error(\`获取用户信息失败: \${userResponse.data.errmsg}\`);
      
      const userInfo = userResponse.data;
      session.status = 'scanned';
      session.userInfo = { openid, nickname: userInfo.nickname, headimgurl: userInfo.headimgurl };
      AdminController.qrCodeSessions.set(sessionId, session);

      res.render('wechat/add-manager-success', {
        title: '扫码成功',
        userInfo,
        storeInfo: { storeId: session.storeId, storeName: session.storeName },
        message: '扫码成功！请等待管理员确认添加。'
      });
    } catch (error) {
      console.error('添加管理员微信授权回调处理失败:', error);
      res.render('error', { title: '授权处理失败', message: '处理微信授权时出现错误：' + error.message, error: { status: 500 } });
    }
  }

  /**
   * [PRIMARY] 反馈详情页面
   * GET /wechat/feedback-detail/:id
   */
  static async feedbackDetail(req, res) {
    try {
      const { id } = req.params;
      const { openid } = req.query;

      if (!openid) {
        return res.status(400).render('error', { title: '访问错误', message: '无效的访问链接，缺少用户标识。', error: { status: 400 } });
      }

      const { query } = require('../config/database');
      const feedbackResult = await query(
        \`SELECT f.*, s.name as store_name, r.room_number 
         FROM feedback f 
         LEFT JOIN stores s ON f.store_id = s.id 
         LEFT JOIN rooms r ON f.room_id = r.id 
         WHERE f.id = ?\`,
        [id]
      );

      if (!feedbackResult || feedbackResult.length === 0) {
        return res.status(404).render('error', { title: '页面不存在', message: '反馈记录不存在或已被删除。', error: { status: 404 } });
      }

      const feedbackData = feedbackResult[0];
      
      // *** THE FIX ***: Map image_path to attachment for the view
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

      const statusMap = {
        'received': '已接收',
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
        title: '反馈详情 - 富米内部系统'
      });
    } catch (error) {
      console.error(\`显示反馈详情(id: \${req.params.id})失败:\`, error);
      res.status(500).render('error', { title: '系统错误', message: '加载反馈详情时发生服务器内部错误。', error });
    }
  }

  /**
   * [PRIMARY] 更新反馈状态
   * POST /wechat/feedback-detail/:id/update-status
   */
  static async updateFeedbackStatus(req, res) {
    try {
      const { id } = req.params;
      const { action, openid } = req.body;

      if (!openid || !action) {
        return res.status(400).json({ success: false, message: '缺少必要的操作参数。' });
      }

      const { query } = require('../config/database');
      const feedbackResult = await query('SELECT * FROM feedback WHERE id = ?', [id]);
      if (!feedbackResult || feedbackResult.length === 0) {
        return res.status(404).json({ success: false, message: '反馈记录不存在。' });
      }

      const feedbackData = feedbackResult[0];
      const permission = await wechatPermissionService.validateUserPermission(openid, feedbackData.store_id);
      if (!permission.hasPermission) {
        return res.status(403).json({ success: false, message: '您没有权限处理该门店的反馈。' });
      }

      let success = false;
      let message = '';
      let updateQuery = '';
      let queryParams = [];

      if (action === 'take') {
        if (feedbackData.status !== 'received' || feedbackData.handler_openid) {
          return res.status(400).json({ success: false, message: '该工单已被处理或无法接单。' });
        }
        updateQuery = \`UPDATE feedback SET status = 'processing', handler_openid = ?, handler_name = ?, updated_at = datetime('now', 'localtime') WHERE id = ? AND status = 'received' AND handler_openid IS NULL\`;
        queryParams = [openid, permission.realName, id];
        message = '接单成功';
      } else if (action === 'complete') {
        if (feedbackData.handler_openid !== openid && feedbackData.status === 'processing') {
          return res.status(403).json({ success: false, message: '只有接单人才能完成此工单。' });
        }
        updateQuery = \`UPDATE feedback SET status = 'completed', updated_at = datetime('now', 'localtime') WHERE id = ?\`;
        queryParams = [id];
        message = '工单已标记为完成';
      } else {
        return res.status(400).json({ success: false, message: '无效的操作。' });
      }
      
      const result = await query(updateQuery, queryParams);
      success = result.changes > 0;

      if (success) {
        res.json({ success: true, message });
    } else {
        res.status(400).json({ success: false, message: '操作失败，工单状态可能已被改变。' });
      }
    } catch (error) {
      console.error(\`更新反馈状态(id: \${req.params.id})失败:\`, error);
      res.status(500).json({ success: false, message: '服务器错误，操作失败。' });
    }
  }
}

module.exports = WechatController;
`;

const targetPath = '/root/feedback_new_complete/controllers/wechatController.js';

try {
  fs.writeFileSync(targetPath, correctControllerContent.trim());
  console.log(`Successfully overwrote ${targetPath}`);
} catch (error) {
  console.error(`Failed to write to ${targetPath}:`, error);
  process.exit(1); // Exit with error code
}
