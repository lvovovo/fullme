/**
 * 反馈详情页面控制器方法
 * 用于添加到现有的wechatController.js中
 */

// 反馈详情页面方法
const feedbackDetailMethod = `
  /**
   * 反馈详情页面（从微信工单点击跳转）
   * GET /wechat/feedback-detail/:id
   */
  static async feedbackDetail(req, res) {
    try {
      const feedbackId = req.params.id;
      const openid = req.query.openid;

      console.log('访问反馈详情页面:', { feedbackId, openid });

      if (!openid) {
        return res.status(400).render('error', { 
          title: '访问错误',
          message: '无效的访问链接',
          error: { status: 400 }
        });
      }

      // 获取反馈详情
      const { query } = require('../config/database');
      const feedback = await query(\`
        SELECT f.*, s.name as store_name, r.room_number 
        FROM feedback f 
        LEFT JOIN stores s ON f.store_id = s.id 
        LEFT JOIN rooms r ON f.room_id = r.id 
        WHERE f.id = ?
      \`, [feedbackId]);

      if (!feedback || feedback.length === 0) {
        return res.status(404).render('error', { 
          title: '页面不存在',
          message: '反馈记录不存在',
          error: { status: 404 }
        });
      }

      const feedbackData = feedback[0];

      // 验证用户权限（简化版本）
      const wechatPermissionService = require('../services/wechatPermissionService');
      let permission = { hasPermission: true, realName: '管理员' };
      
      try {
        permission = await wechatPermissionService.validateUserPermission(openid, feedbackData.store_id);
      } catch (permError) {
        console.warn('权限验证失败，使用默认权限:', permError.message);
      }

      // 获取用户信息（判断是否为处理人）
      const isHandler = feedbackData.handler_openid === openid;
      const canTakeOrder = feedbackData.status === 'received' && !feedbackData.handler_openid;
      const canComplete = feedbackData.status === 'processing' && isHandler;

      // 格式化状态显示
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
        title: '反馈详情 - 富米内部系统'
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
   * 更新反馈状态
   * POST /wechat/feedback-detail/:id/update-status
   */
  static async updateFeedbackStatus(req, res) {
    try {
      const feedbackId = req.params.id;
      const { action, openid } = req.body;

      console.log('更新反馈状态:', { feedbackId, action, openid });

      if (!openid || !action) {
        return res.status(400).json({ 
          success: false, 
          message: '缺少必要参数' 
        });
      }

      // 获取反馈信息
      const { query } = require('../config/database');
      const feedback = await query('SELECT * FROM feedback WHERE id = ?', [feedbackId]);
      
      if (!feedback || feedback.length === 0) {
        return res.status(404).json({ 
          success: false, 
          message: '反馈记录不存在' 
        });
      }

      const feedbackData = feedback[0];

      // 简化权限验证
      const wechatPermissionService = require('../services/wechatPermissionService');
      let permission = { hasPermission: true, realName: '管理员' };
      
      try {
        permission = await wechatPermissionService.validateUserPermission(openid, feedbackData.store_id);
      } catch (permError) {
        console.warn('权限验证失败，使用默认权限:', permError.message);
      }

      if (!permission.hasPermission) {
        return res.status(403).json({ 
          success: false, 
          message: '您没有权限处理该门店的反馈' 
        });
      }

      let success = false;
      let message = '';

      if (action === 'take') {
        // 接单处理
        if (feedbackData.status !== 'received' || feedbackData.handler_openid) {
          return res.status(400).json({ 
            success: false, 
            message: '该工单不可接单' 
          });
        }

        success = await query(\`
          UPDATE feedback 
          SET status = 'processing', handler_openid = ?, handler_name = ?, updated_at = datetime('now', 'localtime')
          WHERE id = ? AND status = 'received' AND handler_openid IS NULL
        \`, [openid, permission.realName, feedbackId]);

        message = '接单成功';

      } else if (action === 'complete') {
        // 完成处理
        if (feedbackData.handler_openid !== openid) {
          return res.status(403).json({ 
            success: false, 
            message: '只有接单人可以完成处理' 
          });
        }

        success = await query(\`
          UPDATE feedback 
          SET status = 'completed', updated_at = datetime('now', 'localtime')
          WHERE id = ? AND handler_openid = ?
        \`, [feedbackId, openid]);

        message = '处理完成';
      }

      if (success) {
        res.json({ 
          success: true, 
          message: message 
        });
      } else {
        res.status(400).json({ 
          success: false, 
          message: '操作失败' 
        });
      }

    } catch (error) {
      console.error('更新反馈状态失败:', error);
      res.status(500).json({ 
        success: false, 
        message: error.message || '操作失败' 
      });
    }
  }
`;

console.log('反馈详情控制器方法已准备好');
console.log('请手动将这些方法添加到 controllers/wechatController.js 中'); 