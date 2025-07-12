const WechatUser = require('../models/WechatUser');

/**
 * 显示微信用户管理页面
 * GET /wechat-users
 */
function showManagePage(req, res) {
  try {
    res.render('wechat-users', {
      title: '微信用户管理 - 富米内部系统',
      user: req.session.user
    });
  } catch (error) {
    console.error('显示微信用户管理页面失败:', error);
    res.status(500).render('error', {
      title: '系统错误',
      message: '加载页面失败',
      error: error
    });
  }
}

/**
 * 微信用户管理控制器
 */
class WechatUserController {
  
  /**
   * 获取用户列表
   * GET /api/wechat-users
   */
  static async getUsers(req, res) {
    try {
      const { status, role, page = 1, limit = 20 } = req.query;
      const offset = (page - 1) * limit;
      
      const users = await WechatUser.findAll({
        status,
        role,
        limit: parseInt(limit),
        offset: parseInt(offset)
      });
      
      const statistics = await WechatUser.getStatistics();
      
      res.json({
        success: true,
        data: {
          users,
          statistics,
          pagination: {
            page: parseInt(page),
            limit: parseInt(limit),
            total: statistics.total_users
          }
        }
      });
    } catch (error) {
      console.error('获取用户列表失败:', error);
      res.status(500).json({
        success: false,
        message: '获取用户列表失败: ' + error.message
      });
    }
  }
  
  /**
   * 获取单个用户信息
   * GET /api/wechat-users/:id
   */
  static async getUser(req, res) {
    try {
      const { id } = req.params;
      const user = await WechatUser.findById(parseInt(id));
      
      if (!user) {
        return res.status(404).json({
          success: false,
          message: '用户不存在'
        });
      }
      
      res.json({
        success: true,
        data: user
      });
    } catch (error) {
      console.error('获取用户信息失败:', error);
      res.status(500).json({
        success: false,
        message: '获取用户信息失败: ' + error.message
      });
    }
  }
  
  /**
   * 创建新用户
   * POST /api/wechat-users
   */
  static async createUser(req, res) {
    try {
      const {
        openid, nickname, avatar_url, real_name, phone, email,
        role, status, store_permissions, receive_notifications, notification_types
      } = req.body;
      
      // 验证必填字段
      if (!openid || !real_name || !phone) {
        return res.status(400).json({
          success: false,
          message: 'OpenID、真实姓名和手机号为必填字段'
        });
      }
      
      // 检查用户是否已存在
      const existingUser = await WechatUser.findByOpenId(openid);
      if (existingUser) {
        return res.status(400).json({
          success: false,
          message: '该微信用户已存在'
        });
      }
      
      const userId = await WechatUser.create({
        openid, nickname, avatar_url, real_name, phone, email,
        role, status, store_permissions, receive_notifications, notification_types
      });
      
      const newUser = await WechatUser.findById(userId);
      
      res.status(201).json({
        success: true,
        message: '用户创建成功',
        data: newUser
      });
    } catch (error) {
      console.error('创建用户失败:', error);
      res.status(500).json({
        success: false,
        message: '创建用户失败: ' + error.message
      });
    }
  }
  
  /**
   * 更新用户信息
   * PUT /api/wechat-users/:id
   */
  static async updateUser(req, res) {
    try {
      const { id } = req.params;
      const updateData = req.body;
      const operatorOpenid = req.user?.openid; // 从认证中间件获取
      
      const success = await WechatUser.update(parseInt(id), updateData, operatorOpenid);
      
      if (!success) {
        return res.status(404).json({
          success: false,
          message: '用户不存在或更新失败'
        });
      }
      
      const updatedUser = await WechatUser.findById(parseInt(id));
      
      res.json({
        success: true,
        message: '用户信息更新成功',
        data: updatedUser
      });
    } catch (error) {
      console.error('更新用户失败:', error);
      res.status(500).json({
        success: false,
        message: '更新用户失败: ' + error.message
      });
    }
  }
  
  /**
   * 删除用户
   * DELETE /api/wechat-users/:id
   */
  static async deleteUser(req, res) {
    try {
      const { id } = req.params;
      const operatorOpenid = req.user?.openid;
      
      const success = await WechatUser.delete(parseInt(id), operatorOpenid);
      
      if (!success) {
        return res.status(404).json({
          success: false,
          message: '用户不存在'
        });
      }
      
      res.json({
        success: true,
        message: '用户删除成功'
      });
    } catch (error) {
      console.error('删除用户失败:', error);
      res.status(500).json({
        success: false,
        message: '删除用户失败: ' + error.message
      });
    }
  }
  
  /**
   * 更新用户门店权限
   * PUT /api/wechat-users/:id/store-permissions
   */
  static async updateStorePermissions(req, res) {
    try {
      const { id } = req.params;
      const { store_permissions } = req.body;
      const operatorOpenid = req.user?.openid;
      
      if (!Array.isArray(store_permissions)) {
        return res.status(400).json({
          success: false,
          message: '门店权限格式错误'
        });
      }
      
      const success = await WechatUser.update(parseInt(id), {
        store_permissions
      }, operatorOpenid);
      
      if (!success) {
        return res.status(404).json({
          success: false,
          message: '用户不存在'
        });
      }
      
      const updatedUser = await WechatUser.findById(parseInt(id));
      
      res.json({
        success: true,
        message: '门店权限更新成功',
        data: updatedUser
      });
    } catch (error) {
      console.error('更新门店权限失败:', error);
      res.status(500).json({
        success: false,
        message: '更新门店权限失败: ' + error.message
      });
    }
  }
  
  /**
   * 更新用户消息接收设置
   * PUT /api/wechat-users/:id/notification-settings
   */
  static async updateNotificationSettings(req, res) {
    try {
      const { id } = req.params;
      const { receive_notifications, notification_types } = req.body;
      const operatorOpenid = req.user?.openid;
      
      const updateData = {};
      if (typeof receive_notifications === 'boolean') {
        updateData.receive_notifications = receive_notifications;
      }
      if (Array.isArray(notification_types)) {
        updateData.notification_types = notification_types;
      }
      
      if (Object.keys(updateData).length === 0) {
        return res.status(400).json({
          success: false,
          message: '没有有效的更新数据'
        });
      }
      
      const success = await WechatUser.update(parseInt(id), updateData, operatorOpenid);
      
      if (!success) {
        return res.status(404).json({
          success: false,
          message: '用户不存在'
        });
      }
      
      const updatedUser = await WechatUser.findById(parseInt(id));
      
      res.json({
        success: true,
        message: '消息接收设置更新成功',
        data: updatedUser
      });
    } catch (error) {
      console.error('更新消息接收设置失败:', error);
      res.status(500).json({
        success: false,
        message: '更新消息接收设置失败: ' + error.message
      });
    }
  }
  
  /**
   * 获取指定门店的消息接收者
   * GET /api/wechat-users/store/:storeId/receivers
   */
  static async getStoreReceivers(req, res) {
    try {
      const { storeId } = req.params;
      const { messageType = 'feedback' } = req.query;
      
      const receivers = await WechatUser.getNotificationReceivers(
        parseInt(storeId), 
        messageType
      );
      
      res.json({
        success: true,
        data: {
          store_id: parseInt(storeId),
          message_type: messageType,
          receivers: receivers.map(user => ({
            id: user.id,
            openid: user.openid,
            real_name: user.real_name,
            phone: user.phone,
            role: user.role
          }))
        }
      });
    } catch (error) {
      console.error('获取门店消息接收者失败:', error);
      res.status(500).json({
        success: false,
        message: '获取门店消息接收者失败: ' + error.message
      });
    }
  }
  
  /**
   * 获取用户统计信息
   * GET /api/wechat-users/statistics
   */
  static async getStatistics(req, res) {
    try {
      const statistics = await WechatUser.getStatistics();
      
      res.json({
        success: true,
        data: statistics
      });
    } catch (error) {
      console.error('获取统计信息失败:', error);
      res.status(500).json({
        success: false,
        message: '获取统计信息失败: ' + error.message
      });
    }
  }
  
  /**
   * 批量更新用户状态
   * PUT /api/wechat-users/batch/status
   */
  static async batchUpdateStatus(req, res) {
    try {
      const { user_ids, status } = req.body;
      const operatorOpenid = req.user?.openid;
      
      if (!Array.isArray(user_ids) || !status) {
        return res.status(400).json({
          success: false,
          message: '参数格式错误'
        });
      }
      
      const results = [];
      for (const id of user_ids) {
        try {
          const success = await WechatUser.update(parseInt(id), { status }, operatorOpenid);
          results.push({ id: parseInt(id), success });
        } catch (error) {
          results.push({ id: parseInt(id), success: false, error: error.message });
        }
      }
      
      const successCount = results.filter(r => r.success).length;
      
      res.json({
        success: true,
        message: `批量更新完成，成功更新 ${successCount}/${user_ids.length} 个用户`,
        data: results
      });
    } catch (error) {
      console.error('批量更新状态失败:', error);
      res.status(500).json({
        success: false,
        message: '批量更新状态失败: ' + error.message
      });
    }
  }
}

module.exports = WechatUserController;
module.exports.showManagePage = showManagePage;
