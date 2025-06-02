const { query } = require('../config/database');

/**
 * 微信权限管理模型
 */
class WechatPermission {
  
  /**
   * 检查用户是否有指定门店的权限
   * @param {string} openid - 用户OpenID
   * @param {number} storeId - 门店ID
   * @returns {Promise<boolean>} 是否有权限
   */
  static async hasPermission(openid, storeId) {
    try {
      const sql = `
        SELECT COUNT(*) as count 
        FROM wechat_permissions 
        WHERE openid = ? AND store_id = ? AND status = 'approved'
      `;
      const result = await query(sql, [openid, storeId]);
      return result[0].count > 0;
    } catch (error) {
      console.error('检查微信权限失败:', error);
      return false;
    }
  }

  /**
   * 获取用户有权限的门店列表
   * @param {string} openid - 用户OpenID
   * @returns {Promise<Array>} 门店列表
   */
  static async getUserStores(openid) {
    try {
      const sql = `
        SELECT wp.*, s.name as store_name, s.address as store_address
        FROM wechat_permissions wp
        INNER JOIN stores s ON wp.store_id = s.id
        WHERE wp.openid = ? AND wp.status = 'approved'
        ORDER BY wp.approved_at DESC
      `;
      return await query(sql, [openid]);
    } catch (error) {
      console.error('获取用户门店权限失败:', error);
      throw error;
    }
  }

  /**
   * 获取门店的授权用户列表
   * @param {number} storeId - 门店ID
   * @param {string} status - 权限状态 ('pending', 'approved', 'rejected')
   * @returns {Promise<Array>} 用户列表
   */
  static async getStoreUsers(storeId, status = 'approved') {
    try {
      const sql = `
        SELECT * FROM wechat_permissions 
        WHERE store_id = ? AND status = ?
        ORDER BY created_at DESC
      `;
      return await query(sql, [storeId, status]);
    } catch (error) {
      console.error('获取门店用户权限失败:', error);
      throw error;
    }
  }

  /**
   * 申请门店权限
   * @param {Object} requestData - 申请数据
   * @returns {Promise<number>} 申请记录ID
   */
  static async applyPermission(requestData) {
    try {
      const { openid, storeId, realName, phone, reason } = requestData;
      
      // 检查是否已存在申请
      const existingSql = `
        SELECT id, status FROM permission_requests 
        WHERE openid = ? AND store_id = ? AND status = 'pending'
      `;
      const existing = await query(existingSql, [openid, storeId]);
      
      if (existing.length > 0) {
        throw new Error('您已有待审核的申请，请耐心等待');
      }

      // 检查是否已有权限
      const hasPermission = await this.hasPermission(openid, storeId);
      if (hasPermission) {
        throw new Error('您已拥有该门店权限');
      }

      // 创建申请记录
      const insertSql = `
        INSERT INTO permission_requests (openid, store_id, real_name, phone, reason)
        VALUES (?, ?, ?, ?, ?)
      `;
      const result = await query(insertSql, [openid, storeId, realName, phone, reason]);
      return result.insertId;
    } catch (error) {
      console.error('申请权限失败:', error);
      throw error;
    }
  }

  /**
   * 审核权限申请
   * @param {number} requestId - 申请记录ID
   * @param {string} status - 审核结果 ('approved', 'rejected')
   * @param {string} approverOpenid - 审核人OpenID
   * @param {string} remarks - 审核备注
   * @returns {Promise<boolean>} 是否成功
   */
  static async approveRequest(requestId, status, approverOpenid, remarks = '') {
    try {
      // 开始事务
      await query('START TRANSACTION');
      
      // 更新申请状态
      const updateRequestSql = `
        UPDATE permission_requests 
        SET status = ?, processed_at = CURRENT_TIMESTAMP, processed_by = ?, remarks = ?
        WHERE id = ? AND status = 'pending'
      `;
      const updateResult = await query(updateRequestSql, [status, approverOpenid, remarks, requestId]);
      
      if (updateResult.affectedRows === 0) {
        await query('ROLLBACK');
        throw new Error('申请记录不存在或已被处理');
      }

      // 如果批准，创建权限记录
      if (status === 'approved') {
        // 获取申请信息
        const requestSql = `
          SELECT openid, store_id, real_name, phone 
          FROM permission_requests 
          WHERE id = ?
        `;
        const requestInfo = await query(requestSql, [requestId]);
        
        if (requestInfo.length > 0) {
          const { openid, store_id, real_name, phone } = requestInfo[0];
          
          // 创建或更新权限记录
          const permissionSql = `
            INSERT INTO wechat_permissions (openid, store_id, real_name, phone, status, approved_at, approved_by)
            VALUES (?, ?, ?, ?, 'approved', CURRENT_TIMESTAMP, ?)
            ON DUPLICATE KEY UPDATE 
            status = 'approved', approved_at = CURRENT_TIMESTAMP, approved_by = ?
          `;
          await query(permissionSql, [openid, store_id, real_name, phone, approverOpenid, approverOpenid]);
        }
      }

      await query('COMMIT');
      return true;
    } catch (error) {
      await query('ROLLBACK');
      console.error('审核权限申请失败:', error);
      throw error;
    }
  }

  /**
   * 获取待审核的申请列表
   * @param {number} storeId - 门店ID (可选)
   * @returns {Promise<Array>} 申请列表
   */
  static async getPendingRequests(storeId = null) {
    try {
      let sql = `
        SELECT pr.*, s.name as store_name
        FROM permission_requests pr
        INNER JOIN stores s ON pr.store_id = s.id
        WHERE pr.status = 'pending'
      `;
      const params = [];
      
      if (storeId) {
        sql += ' AND pr.store_id = ?';
        params.push(storeId);
      }
      
      sql += ' ORDER BY pr.created_at ASC';
      
      return await query(sql, params);
    } catch (error) {
      console.error('获取待审核申请失败:', error);
      throw error;
    }
  }

  /**
   * 撤销用户权限
   * @param {string} openid - 用户OpenID
   * @param {number} storeId - 门店ID
   * @param {string} revokerOpenid - 撤销人OpenID
   * @returns {Promise<boolean>} 是否成功
   */
  static async revokePermission(openid, storeId, revokerOpenid) {
    try {
      const sql = `
        UPDATE wechat_permissions 
        SET status = 'rejected', approved_at = CURRENT_TIMESTAMP, approved_by = ?
        WHERE openid = ? AND store_id = ? AND status = 'approved'
      `;
      const result = await query(sql, [revokerOpenid, openid, storeId]);
      return result.affectedRows > 0;
    } catch (error) {
      console.error('撤销用户权限失败:', error);
      throw error;
    }
  }

  /**
   * 获取用户的申请历史
   * @param {string} openid - 用户OpenID
   * @returns {Promise<Array>} 申请历史
   */
  static async getUserRequestHistory(openid) {
    try {
      const sql = `
        SELECT pr.*, s.name as store_name
        FROM permission_requests pr
        INNER JOIN stores s ON pr.store_id = s.id
        WHERE pr.openid = ?
        ORDER BY pr.created_at DESC
      `;
      return await query(sql, [openid]);
    } catch (error) {
      console.error('获取用户申请历史失败:', error);
      throw error;
    }
  }

  /**
   * 检查用户是否为超级管理员
   * @param {string} openid - 用户OpenID
   * @returns {boolean} 是否为超级管理员
   */
  static isSuperAdmin(openid) {
    const adminOpenIds = process.env.WECHAT_ADMIN_OPENIDS ? 
      process.env.WECHAT_ADMIN_OPENIDS.split(',') : [];
    return adminOpenIds.includes(openid);
  }

  /**
   * 获取有权限接收指定门店通知的用户列表
   * @param {number} storeId - 门店ID
   * @returns {Promise<Array>} OpenID列表
   */
  static async getNotificationReceivers(storeId) {
    try {
      // 获取有权限的用户
      const authorizedUsers = await this.getStoreUsers(storeId, 'approved');
      const openids = authorizedUsers.map(user => user.openid);
      
      // 添加超级管理员
      const adminOpenIds = process.env.WECHAT_ADMIN_OPENIDS ? 
        process.env.WECHAT_ADMIN_OPENIDS.split(',') : [];
      
      // 合并并去重
      const allReceivers = [...new Set([...openids, ...adminOpenIds])];
      
      return allReceivers;
    } catch (error) {
      console.error('获取通知接收者失败:', error);
      throw error;
    }
  }

  /**
   * 创建权限申请记录
   * @param {Object} data - 申请数据
   * @returns {Promise<number>} 创建的记录ID
   */
  static async create(data) {
    const {
      openid, nickname, avatar_url, gender, city, province, country,
      store_id, real_name, phone, reason, status
    } = data;

    const sql = `
      INSERT INTO wechat_permissions (
        openid, nickname, avatar_url, gender, city, province, country,
        store_id, real_name, phone, reason, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const result = await query(sql, [
      openid, nickname, avatar_url, gender, city, province, country,
      store_id, real_name, phone, reason, status
    ]);

    return result.insertId || result.lastInsertRowid;
  }

  /**
   * 创建权限申请历史记录
   * @param {Object} data - 申请数据
   * @returns {Promise<number>} 创建的记录ID
   */
  static async createRequest(data) {
    const {
      openid, nickname, avatar_url,
      store_id, real_name, phone, reason, status
    } = data;

    const sql = `
      INSERT INTO permission_requests (
        openid, nickname, avatar_url,
        store_id, real_name, phone, reason, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const result = await query(sql, [
      openid, nickname, avatar_url,
      store_id, real_name, phone, reason, status
    ]);

    return result.insertId || result.lastInsertRowid;
  }

  /**
   * 根据OpenID和门店ID查找权限记录
   * @param {string} openid - 用户OpenID
   * @param {number} storeId - 门店ID
   * @returns {Promise<Object|null>} 权限记录
   */
  static async findByOpenidAndStore(openid, storeId) {
    const sql = `
      SELECT * FROM wechat_permissions 
      WHERE openid = ? AND store_id = ?
    `;

    const results = await query(sql, [openid, storeId]);
    return results.length > 0 ? results[0] : null;
  }

  /**
   * 查找待处理的权限申请
   * @param {string} openid - 用户OpenID
   * @param {number} storeId - 门店ID
   * @returns {Promise<Object|null>} 申请记录
   */
  static async findPendingRequest(openid, storeId) {
    const sql = `
      SELECT * FROM permission_requests 
      WHERE openid = ? AND store_id = ? AND status = 'pending'
    `;

    const results = await query(sql, [openid, storeId]);
    return results.length > 0 ? results[0] : null;
  }
}

module.exports = WechatPermission; 