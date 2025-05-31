const Feedback = require('../models/Feedback');
const WechatPermission = require('../models/WechatPermission');
const Store = require('../models/Store');
const wechatPermissionService = require('../services/wechatPermissionService');
const wechatService = require('../services/wechatService');

/**
 * 微信交互控制器
 */
class WechatController {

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
          message: '无效的访问链接',
          error: { status: 400 }
        });
      }

      // 获取反馈详情（包含日志）
      const feedback = await Feedback.findByIdWithLogs(feedbackId);
      if (!feedback) {
        return res.status(404).render('error', { 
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
   * 显示权限申请页面
   * GET /wechat/apply
   */
  static async showApplyPermission(req, res) {
    try {
      const openid = req.query.openid;

      if (!openid) {
        return res.status(400).render('error', { 
          message: '无效的访问链接',
          error: { status: 400 }
        });
      }

      // 获取用户权限摘要
      const summary = await wechatPermissionService.getUserPermissionSummary(openid);
      
      // 获取所有门店列表
      const allStores = await Store.getAll();

      res.render('wechat/apply-permission', {
        openid,
        summary,
        stores: allStores,
        title: '申请权限'
      });
    } catch (error) {
      console.error('显示权限申请页面失败:', error);
      res.status(500).render('error', { 
        message: '系统错误',
        error: { status: 500 }
      });
    }
  }

  /**
   * 提交权限申请
   * POST /wechat/apply
   */
  static async submitPermissionApplication(req, res) {
    try {
      const { openid, storeId, realName, phone, reason } = req.body;

      if (!openid || !storeId || !realName || !phone) {
        return res.status(400).json({ 
          success: false, 
          message: '请填写完整信息' 
        });
      }

      // 处理权限申请
      const result = await wechatPermissionService.handlePermissionApplication({
        openid,
        storeId: parseInt(storeId),
        realName,
        phone,
        reason
      });

      res.json(result);
    } catch (error) {
      console.error('提交权限申请失败:', error);
      res.status(500).json({ 
        success: false, 
        message: error.message || '申请提交失败' 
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
          message: '无效的访问链接',
          error: { status: 400 }
        });
      }

      // 获取反馈信息
      const feedback = await Feedback.findById(feedbackId);
      if (!feedback) {
        return res.status(404).render('error', { 
          message: '反馈记录不存在',
          error: { status: 404 }
        });
      }

      // 验证权限
      const permission = await wechatPermissionService.validateUserPermission(openid, feedback.store_id);
      if (!permission.hasPermission) {
        return res.status(403).render('wechat/no-permission', { 
          message: permission.message 
        });
      }

      // 定义可用的状态变更选项
      const statusOptions = [];
      
      if (feedback.status === 'received') {
        statusOptions.push({ value: 'processing', label: '开始处理', action: 'take' });
      }
      
      if (feedback.status === 'processing' && feedback.handler_openid === openid) {
        statusOptions.push({ value: 'completed', label: '完成处理', action: 'complete' });
      }
      
      if (permission.isSuperAdmin) {
        statusOptions.push({ value: 'closed', label: '关闭', action: 'close' });
      }

      res.render('wechat/status-change', {
        feedback,
        openid,
        permission,
        statusOptions,
        title: '状态变更'
      });
    } catch (error) {
      console.error('显示状态变更页面失败:', error);
      res.status(500).render('error', { 
        message: '系统错误',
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
      const summary = await wechatPermissionService.getUserPermissionSummary(openid);
      res.json({ success: true, data: summary });
    } catch (error) {
      console.error('获取用户权限信息失败:', error);
      res.status(500).json({ 
        success: false, 
        message: '获取权限信息失败' 
      });
    }
  }

  /**
   * 无权限页面
   * GET /wechat/no-permission
   */
  static async showNoPermission(req, res) {
    const message = req.query.message || '您暂无权限访问此功能';
    res.render('wechat/no-permission', { 
      message,
      title: '无权限' 
    });
  }

  /**
   * 管理员权限申请审核页面
   * GET /wechat/admin/permissions
   */
  static async showAdminPermissions(req, res) {
    try {
      const openid = req.query.openid;

      if (!openid) {
        return res.status(400).render('error', { 
          message: '无效的访问链接',
          error: { status: 400 }
        });
      }

      // 验证管理员权限
      const permission = await wechatPermissionService.validateUserPermission(openid);
      if (!permission.isSuperAdmin) {
        return res.status(403).render('wechat/no-permission', { 
          message: '仅超级管理员可以访问此页面' 
        });
      }

      // 获取待审核申请列表
      const pendingRequests = await wechatPermissionService.getPendingApplications(openid);

      res.render('wechat/admin-permissions', {
        openid,
        requests: pendingRequests,
        title: '权限审核'
      });
    } catch (error) {
      console.error('显示管理员权限页面失败:', error);
      res.status(500).render('error', { 
        message: '系统错误',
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
      const requestId = parseInt(req.params.id);
      const action = req.params.action; // approve or reject
      const { openid, remarks = '' } = req.body;

      if (!openid) {
        return res.status(400).json({ 
          success: false, 
          message: '缺少必要参数' 
        });
      }

      // 处理申请
      const result = await wechatPermissionService.processPermissionRequest(
        requestId, 
        action, 
        openid, 
        remarks
      );

      res.json(result);
    } catch (error) {
      console.error('处理权限申请失败:', error);
      res.status(500).json({ 
        success: false, 
        message: error.message || '处理申请失败' 
      });
    }
  }
}

module.exports = WechatController; 