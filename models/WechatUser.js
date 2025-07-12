const { query } = require('../config/database');

/**
 * 微信用户管理模型
 */
class WechatUser {
  
  /**
   * 获取所有微信用户
   * @param {Object} options - 查询选项
   * @returns {Promise<Array>} 用户列表
   */
  static async findAll(options = {}) {
    try {
      const { status, role, limit = 100, offset = 0 } = options;
      
      let sql = `
        SELECT 
          id, openid, nickname, avatar_url, real_name, phone, email,
          role, status, store_permissions, receive_notifications, 
          notification_types, created_at, updated_at, last_login_at
        FROM wechat_users 
        WHERE 1=1
      `;
      const params = [];
      
      if (status) {
        sql += ' AND status = ?';
        params.push(status);
      }
      
      if (role) {
        sql += ' AND role = ?';
        params.push(role);
      }
      
      sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
      params.push(limit, offset);
      
      const users = await query(sql, params);
      
      // 解析JSON字段
      return users.map(user => ({
        ...user,
        store_permissions: JSON.parse(user.store_permissions || '[]'),
        notification_types: JSON.parse(user.notification_types || '[]')
      }));
    } catch (error) {
      console.error('获取微信用户列表失败:', error);
      throw error;
    }
  }
  
  /**
   * 根据OpenID查找用户
   * @param {string} openid - 微信OpenID
   * @returns {Promise<Object|null>} 用户信息
   */
  static async findByOpenId(openid) {
    try {
      const sql = `
        SELECT 
          id, openid, nickname, avatar_url, real_name, phone, email,
          role, status, store_permissions, receive_notifications, 
          notification_types, created_at, updated_at, last_login_at
        FROM wechat_users 
        WHERE openid = ?
      `;
      
      const result = await query(sql, [openid]);
      
      if (result.length === 0) {
        return null;
      }
      
      const user = result[0];
      return {
        ...user,
        store_permissions: JSON.parse(user.store_permissions || '[]'),
        notification_types: JSON.parse(user.notification_types || '[]')
      };
    } catch (error) {
      console.error('根据OpenID查找用户失败:', error);
      throw error;
    }
  }
  
  /**
   * 根据ID查找用户
   * @param {number} id - 用户ID
   * @returns {Promise<Object|null>} 用户信息
   */
  static async findById(id) {
    try {
      const sql = `
        SELECT 
          id, openid, nickname, avatar_url, real_name, phone, email,
          role, status, store_permissions, receive_notifications, 
          notification_types, created_at, updated_at, last_login_at
        FROM wechat_users 
        WHERE id = ?
      `;
      
      const result = await query(sql, [id]);
      
      if (result.length === 0) {
        return null;
      }
      
      const user = result[0];
      return {
        ...user,
        store_permissions: JSON.parse(user.store_permissions || '[]'),
        notification_types: JSON.parse(user.notification_types || '[]')
      };
    } catch (error) {
      console.error('根据ID查找用户失败:', error);
      throw error;
    }
  }
  
  /**
   * 创建新用户
   * @param {Object} userData - 用户数据
   * @returns {Promise<number>} 创建的用户ID
   */
  static async create(userData) {
    try {
      const {
        openid, nickname, avatar_url, real_name, phone, email,
        role = 'user', status = 'active', store_permissions = [],
        receive_notifications = true, notification_types = ['feedback', 'status_change']
      } = userData;
      
      const sql = `
        INSERT INTO wechat_users (
          openid, nickname, avatar_url, real_name, phone, email,
          role, status, store_permissions, receive_notifications, 
          notification_types, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
      `;
      
      const result = await query(sql, [
        openid, nickname, avatar_url, real_name, phone, email,
        role, status, JSON.stringify(store_permissions), 
        receive_notifications ? 1 : 0, JSON.stringify(notification_types)
      ]);
      
      const userId = result.insertId || result.lastInsertRowid;
      
      // 记录操作日志
      await this.logUserAction(userId, openid, 'create', {
        created_by: 'system',
        initial_data: userData
      });
      
      return userId;
    } catch (error) {
      console.error('创建微信用户失败:', error);
      throw error;
    }
  }
  
  /**
   * 更新用户信息
   * @param {number} id - 用户ID
   * @param {Object} updateData - 更新数据
   * @param {string} operatorOpenid - 操作人OpenID
   * @returns {Promise<boolean>} 是否更新成功
   */
  static async update(id, updateData, operatorOpenid = null) {
    try {
      // 获取原始数据用于日志记录
      const originalUser = await this.findById(id);
      if (!originalUser) {
        throw new Error('用户不存在');
      }
      
      const allowedFields = [
        'nickname', 'avatar_url', 'real_name', 'phone', 'email',
        'role', 'status', 'store_permissions', 'receive_notifications', 
        'notification_types'
      ];
      
      const updateFields = [];
      const updateValues = [];
      
      Object.keys(updateData).forEach(key => {
        if (allowedFields.includes(key)) {
          updateFields.push(`${key} = ?`);
          
          if (key === 'store_permissions' || key === 'notification_types') {
            updateValues.push(JSON.stringify(updateData[key]));
          } else if (key === 'receive_notifications') {
            updateValues.push(updateData[key] ? 1 : 0);
          } else {
            updateValues.push(updateData[key]);
          }
        }
      });
      
      if (updateFields.length === 0) {
        return false;
      }
      
      updateFields.push('updated_at = CURRENT_TIMESTAMP');
      updateValues.push(id);
      
      const sql = `
        UPDATE wechat_users 
        SET ${updateFields.join(', ')} 
        WHERE id = ?
      `;
      
      await query(sql, updateValues);
      
      // 记录操作日志
      await this.logUserAction(id, originalUser.openid, 'update', {
        operator_openid: operatorOpenid,
        changes: updateData,
        original_data: originalUser
      }, operatorOpenid);
      
      return true;
    } catch (error) {
      console.error('更新微信用户失败:', error);
      throw error;
    }
  }
  
  /**
   * 删除用户
   * @param {number} id - 用户ID
   * @param {string} operatorOpenid - 操作人OpenID
   * @returns {Promise<boolean>} 是否删除成功
   */
  static async delete(id, operatorOpenid = null) {
    try {
      const user = await this.findById(id);
      if (!user) {
        return false;
      }
      
      // 记录删除日志
      await this.logUserAction(id, user.openid, 'delete', {
        operator_openid: operatorOpenid,
        deleted_user: user
      }, operatorOpenid);
      
      const sql = 'DELETE FROM wechat_users WHERE id = ?';
      await query(sql, [id]);
      
      return true;
    } catch (error) {
      console.error('删除微信用户失败:', error);
      throw error;
    }
  }
  
  /**
   * 获取有权限接收指定门店消息的用户
   * @param {number} storeId - 门店ID
   * @param {string} messageType - 消息类型
   * @returns {Promise<Array>} 用户列表
   */
  static async getNotificationReceivers(storeId, messageType = 'feedback') {
    try {
      const sql = `
        SELECT 
          id, openid, real_name, phone, role, store_permissions, 
          notification_types, receive_notifications
        FROM wechat_users 
        WHERE status = 'active' AND receive_notifications = 1
      `;
      
      const users = await query(sql);
      
      return users.filter(user => {
        try {
          const storePermissions = JSON.parse(user.store_permissions || '[]');
          const notificationTypes = JSON.parse(user.notification_types || '[]');
          
          // 检查是否有该门店权限
          const hasStorePermission = storePermissions.some(perm => 
            perm.store_id === storeId || perm.store_id === parseInt(storeId)
          );
          
          // 检查是否接收该类型消息
          const receivesMessageType = notificationTypes.includes(messageType);
          
          return hasStorePermission && receivesMessageType;
        } catch (error) {
          console.error('解析用户权限失败:', error);
          return false;
        }
      }).map(user => ({
        ...user,
        store_permissions: JSON.parse(user.store_permissions || '[]'),
        notification_types: JSON.parse(user.notification_types || '[]')
      }));
    } catch (error) {
      console.error('获取消息接收者失败:', error);
      throw error;
    }
  }
  
  /**
   * 检查用户是否为超级管理员
   * @param {string} openid - 用户OpenID
   * @returns {Promise<boolean>} 是否为超级管理员
   */
  static async isSuperAdmin(openid) {
    try {
      const user = await this.findByOpenId(openid);
      return user && user.role === 'super_admin';
    } catch (error) {
      console.error('检查超级管理员权限失败:', error);
      return false;
    }
  }
  
  /**
   * 记录用户操作日志
   * @param {number} userId - 用户ID
   * @param {string} openid - 用户OpenID
   * @param {string} action - 操作类型
   * @param {Object} details - 操作详情
   * @param {string} operatorOpenid - 操作人OpenID
   */
  static async logUserAction(userId, openid, action, details = {}, operatorOpenid = null) {
    try {
      const sql = `
        INSERT INTO wechat_user_logs (
          user_id, openid, action, details, operator_openid, created_at
        ) VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
      `;
      
      await query(sql, [
        userId, openid, action, JSON.stringify(details), operatorOpenid
      ]);
    } catch (error) {
      console.error('记录用户操作日志失败:', error);
      // 日志记录失败不应该影响主要操作
    }
  }
  
  /**
   * 获取用户统计信息
   * @returns {Promise<Object>} 统计信息
   */
  static async getStatistics() {
    try {
      const sql = `
        SELECT 
          COUNT(*) as total_users,
          COUNT(CASE WHEN status = 'active' THEN 1 END) as active_users,
          COUNT(CASE WHEN role = 'super_admin' THEN 1 END) as super_admins,
          COUNT(CASE WHEN role = 'admin' THEN 1 END) as admins,
          COUNT(CASE WHEN receive_notifications = 1 THEN 1 END) as notification_enabled
        FROM wechat_users
      `;
      
      const result = await query(sql);
      return result[0];
    } catch (error) {
      console.error('获取用户统计信息失败:', error);
      throw error;
    }
  }
}

module.exports = WechatUser;
