const WechatUser = require('../models/WechatUser');

/**
 * 微信用户服务
 * 用于集成微信用户管理到现有的微信消息处理流程中
 */
class WechatUserService {
  
  /**
   * 检查用户是否有权限接收指定门店的消息
   * @param {string} openid - 用户OpenID
   * @param {number} storeId - 门店ID
   * @param {string} messageType - 消息类型
   * @returns {Promise<boolean>} 是否有权限
   */
  static async hasPermissionToReceive(openid, storeId, messageType = 'feedback') {
    try {
      const user = await WechatUser.findByOpenId(openid);
      
      if (!user) {
        console.log(`用户不存在: ${openid}`);
        return false;
      }
      
      // 检查用户状态
      if (user.status !== 'active') {
        console.log(`用户状态不活跃: ${openid}, 状态: ${user.status}`);
        return false;
      }
      
      // 检查是否启用通知
      if (!user.receive_notifications) {
        console.log(`用户已禁用通知: ${openid}`);
        return false;
      }
      
      // 检查消息类型权限
      if (!user.notification_types.includes(messageType)) {
        console.log(`用户未订阅消息类型: ${openid}, 类型: ${messageType}`);
        return false;
      }
      
      // 检查门店权限
      const hasStorePermission = user.store_permissions.some(perm => 
        perm.store_id === storeId || perm.store_id === parseInt(storeId)
      );
      
      if (!hasStorePermission) {
        console.log(`用户无门店权限: ${openid}, 门店: ${storeId}`);
        return false;
      }
      
      return true;
    } catch (error) {
      console.error('检查用户权限失败:', error);
      return false;
    }
  }
  
  /**
   * 获取有权限接收指定门店消息的用户列表
   * @param {number} storeId - 门店ID
   * @param {string} messageType - 消息类型
   * @returns {Promise<Array>} 用户列表
   */
  static async getAuthorizedReceivers(storeId, messageType = 'feedback') {
    try {
      return await WechatUser.getNotificationReceivers(storeId, messageType);
    } catch (error) {
      console.error('获取授权接收者失败:', error);
      return [];
    }
  }
  
  /**
   * 检查用户是否为管理员
   * @param {string} openid - 用户OpenID
   * @returns {Promise<boolean>} 是否为管理员
   */
  static async isAdmin(openid) {
    try {
      const user = await WechatUser.findByOpenId(openid);
      return user && (user.role === 'admin' || user.role === 'super_admin');
    } catch (error) {
      console.error('检查管理员权限失败:', error);
      return false;
    }
  }
  
  /**
   * 检查用户是否为超级管理员
   * @param {string} openid - 用户OpenID
   * @returns {Promise<boolean>} 是否为超级管理员
   */
  static async isSuperAdmin(openid) {
    try {
      return await WechatUser.isSuperAdmin(openid);
    } catch (error) {
      console.error('检查超级管理员权限失败:', error);
      return false;
    }
  }
  
  /**
   * 获取用户信息
   * @param {string} openid - 用户OpenID
   * @returns {Promise<Object|null>} 用户信息
   */
  static async getUserInfo(openid) {
    try {
      return await WechatUser.findByOpenId(openid);
    } catch (error) {
      console.error('获取用户信息失败:', error);
      return null;
    }
  }
  
  /**
   * 更新用户最后登录时间
   * @param {string} openid - 用户OpenID
   * @returns {Promise<boolean>} 是否更新成功
   */
  static async updateLastLogin(openid) {
    try {
      const user = await WechatUser.findByOpenId(openid);
      if (!user) {
        return false;
      }
      
      return await WechatUser.update(user.id, {
        last_login_at: new Date().toISOString()
      });
    } catch (error) {
      console.error('更新最后登录时间失败:', error);
      return false;
    }
  }
  
  /**
   * 根据门店ID和消息类型过滤接收者
   * @param {Array} openids - OpenID列表
   * @param {number} storeId - 门店ID
   * @param {string} messageType - 消息类型
   * @returns {Promise<Array>} 过滤后的OpenID列表
   */
  static async filterAuthorizedOpenIds(openids, storeId, messageType = 'feedback') {
    try {
      const authorizedOpenIds = [];
      
      for (const openid of openids) {
        const hasPermission = await this.hasPermissionToReceive(openid, storeId, messageType);
        if (hasPermission) {
          authorizedOpenIds.push(openid);
        }
      }
      
      return authorizedOpenIds;
    } catch (error) {
      console.error('过滤授权OpenID失败:', error);
      return [];
    }
  }
  
  /**
   * 记录消息发送日志
   * @param {string} templateId - 模板ID
   * @param {string} recipientOpenid - 接收者OpenID
   * @param {string} messageType - 消息类型
   * @param {Object} messageData - 消息数据
   * @param {string} sendStatus - 发送状态
   * @param {string} errorMessage - 错误信息
   * @returns {Promise<boolean>} 是否记录成功
   */
  static async logMessage(templateId, recipientOpenid, messageType, messageData, sendStatus = 'pending', errorMessage = null) {
    try {
      const { query } = require('../config/database');
      
      const sql = `
        INSERT INTO wechat_message_logs (
          template_id, recipient_openid, message_type, message_data,
          send_status, error_message, sent_at, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
      `;
      
      const sentAt = sendStatus === 'sent' ? new Date().toISOString() : null;
      
      await query(sql, [
        templateId,
        recipientOpenid,
        messageType,
        JSON.stringify(messageData),
        sendStatus,
        errorMessage,
        sentAt
      ]);
      
      return true;
    } catch (error) {
      console.error('记录消息日志失败:', error);
      return false;
    }
  }
  
  /**
   * 获取默认的消息接收者（兼容旧系统）
   * @returns {Array} 默认接收者OpenID列表
   */
  static getDefaultReceivers() {
    return [
      'opN8Q5wPFuAQeuqaPfykeMxhiGCo', // 许勋翔
      'opN8Q5_BzQt-7Muy-jtsUjpd-JSc'   // 罗维
    ];
  }
  
  /**
   * 获取用户姓名映射（兼容旧系统）
   * @param {string} openid - 用户OpenID
   * @returns {Promise<string>} 用户姓名
   */
  static async getUserName(openid) {
    try {
      const user = await WechatUser.findByOpenId(openid);
      if (user) {
        return user.real_name;
      }
      
      // 兼容旧系统的硬编码映射
      const nameMap = {
        'opN8Q5wPFuAQeuqaPfykeMxhiGCo': '许勋翔',
        'opN8Q5_BzQt-7Muy-jtsUjpd-JSc': '罗维'
      };
      
      return nameMap[openid] || '未知用户';
    } catch (error) {
      console.error('获取用户姓名失败:', error);
      return '未知用户';
    }
  }
  
  /**
   * 初始化默认用户（如果不存在）
   * @returns {Promise<boolean>} 是否初始化成功
   */
  static async initializeDefaultUsers() {
    try {
      const defaultUsers = [
        {
          openid: 'opN8Q5wPFuAQeuqaPfykeMxhiGCo',
          real_name: '许勋翔',
          phone: '13800138001',
          role: 'super_admin',
          status: 'active',
          store_permissions: [
            { store_id: 1, role: 'admin' },
            { store_id: 2, role: 'admin' }
          ],
          notification_types: ['feedback', 'status_change', 'system']
        },
        {
          openid: 'opN8Q5_BzQt-7Muy-jtsUjpd-JSc',
          real_name: '罗维',
          phone: '13800138002',
          role: 'admin',
          status: 'active',
          store_permissions: [
            { store_id: 1, role: 'admin' }
          ],
          notification_types: ['feedback', 'status_change']
        }
      ];
      
      for (const userData of defaultUsers) {
        const existingUser = await WechatUser.findByOpenId(userData.openid);
        if (!existingUser) {
          await WechatUser.create(userData);
          console.log(`创建默认用户: ${userData.real_name}`);
        }
      }
      
      return true;
    } catch (error) {
      console.error('初始化默认用户失败:', error);
      return false;
    }
  }
}

module.exports = WechatUserService;
