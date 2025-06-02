const WechatPermission = require('../models/WechatPermission');
const Store = require('../models/Store');

/**
 * 微信权限服务类
 */
class WechatPermissionService {

  /**
   * 验证用户权限并获取授权门店
   * @param {string} openid - 用户OpenID
   * @param {number} storeId - 门店ID (可选)
   * @returns {Promise<Object>} 权限验证结果
   */
  async validateUserPermission(openid, storeId = null) {
    try {
      // 检查是否为超级管理员
      const isSuperAdmin = WechatPermission.isSuperAdmin(openid);
      
      if (isSuperAdmin) {
        return {
          hasPermission: true,
          isSuperAdmin: true,
          stores: await Store.getAll(), // 超级管理员拥有所有门店权限
          message: '超级管理员权限'
        };
      }

      // 获取用户授权的门店列表
      const authorizedStores = await WechatPermission.getUserStores(openid);
      
      if (authorizedStores.length === 0) {
        return {
          hasPermission: false,
          isSuperAdmin: false,
          stores: [],
          message: '您暂无任何门店权限，请先申请权限'
        };
      }

      // 如果指定了门店ID，检查是否有该门店权限
      if (storeId) {
        const hasStorePermission = authorizedStores.some(store => store.store_id === storeId);
        return {
          hasPermission: hasStorePermission,
          isSuperAdmin: false,
          stores: authorizedStores,
          message: hasStorePermission ? '有权限访问该门店' : '无权限访问该门店'
        };
      }

      return {
        hasPermission: true,
        isSuperAdmin: false,
        stores: authorizedStores,
        message: `拥有 ${authorizedStores.length} 个门店权限`
      };
    } catch (error) {
      console.error('验证用户权限失败:', error);
      throw error;
    }
  }

  /**
   * 处理权限申请
   * @param {Object} applicationData - 申请数据
   * @param {string} applicationData.openid - 用户OpenID
   * @param {number} applicationData.storeId - 门店ID
   * @param {string} applicationData.realName - 真实姓名
   * @param {string} applicationData.phone - 联系电话
   * @param {string} applicationData.reason - 申请原因
   * @param {Object} applicationData.wechatUserInfo - 微信用户信息
   * @returns {Promise<Object>} 处理结果
   */
  async handlePermissionApplication(applicationData) {
    try {
      const { openid, storeId, realName, phone, reason, wechatUserInfo } = applicationData;

      // 检查是否已有该门店的权限
      const existingPermission = await WechatPermission.findByOpenidAndStore(openid, storeId);
      if (existingPermission) {
        if (existingPermission.status === 'approved') {
          return {
            success: false,
            message: '您已拥有该门店权限'
          };
        } else if (existingPermission.status === 'pending') {
          return {
            success: false,
            message: '您的申请正在审核中，请耐心等待'
          };
        }
      }

      // 检查是否有待处理的申请
      const pendingRequest = await WechatPermission.findPendingRequest(openid, storeId);
      if (pendingRequest) {
        return {
          success: false,
          message: '您已提交过申请，请等待审核结果'
        };
      }

      // 创建权限申请记录（包含微信用户信息）
      const applicationId = await WechatPermission.create({
        openid,
        nickname: wechatUserInfo?.nickname || null,
        avatar_url: wechatUserInfo?.avatar_url || null,
        gender: wechatUserInfo?.gender || 0,
        city: wechatUserInfo?.city || null,
        province: wechatUserInfo?.province || null,
        country: wechatUserInfo?.country || null,
        store_id: storeId,
        real_name: realName,
        phone,
        reason,
        status: 'pending'
      });

      // 同时创建申请记录到历史表
      await WechatPermission.createRequest({
        openid,
        nickname: wechatUserInfo?.nickname || null,
        avatar_url: wechatUserInfo?.avatar_url || null,
        store_id: storeId,
        real_name: realName,
        phone,
        reason,
        status: 'pending'
      });

      console.log(`权限申请已提交: OpenID=${openid}, Store=${storeId}, Name=${realName}`);

      // TODO: 发送通知给管理员
      // await this.notifyAdmins(applicationId, storeId);

      return {
        success: true,
        message: '申请提交成功，请等待管理员审核',
        applicationId
      };
    } catch (error) {
      console.error('处理权限申请失败:', error);
      throw error;
    }
  }

  /**
   * 审核权限申请
   * @param {number} requestId - 申请记录ID
   * @param {string} action - 审核动作 ('approve', 'reject')
   * @param {string} approverOpenid - 审核人OpenID
   * @param {string} remarks - 审核备注
   * @returns {Promise<Object>} 审核结果
   */
  async processPermissionRequest(requestId, action, approverOpenid, remarks = '') {
    try {
      // 验证审核人权限
      const approverPermission = await this.validateUserPermission(approverOpenid);
      if (!approverPermission.isSuperAdmin) {
        throw new Error('仅超级管理员可以审核权限申请');
      }

      const status = action === 'approve' ? 'approved' : 'rejected';
      const success = await WechatPermission.approveRequest(requestId, status, approverOpenid, remarks);

      if (success) {
        // 通知申请人审核结果
        await this.notifyPermissionResult(requestId, status, remarks);
        
        return {
          success: true,
          message: `权限申请已${action === 'approve' ? '批准' : '拒绝'}`
        };
      } else {
        throw new Error('审核处理失败');
      }
    } catch (error) {
      console.error('审核权限申请失败:', error);
      throw error;
    }
  }

  /**
   * 获取待审核申请列表
   * @param {string} adminOpenid - 管理员OpenID
   * @returns {Promise<Array>} 申请列表
   */
  async getPendingApplications(adminOpenid) {
    try {
      // 验证管理员权限
      const adminPermission = await this.validateUserPermission(adminOpenid);
      if (!adminPermission.isSuperAdmin) {
        throw new Error('仅超级管理员可以查看权限申请');
      }

      return await WechatPermission.getPendingRequests();
    } catch (error) {
      console.error('获取待审核申请失败:', error);
      throw error;
    }
  }

  /**
   * 撤销用户权限
   * @param {string} targetOpenid - 目标用户OpenID
   * @param {number} storeId - 门店ID
   * @param {string} revokerOpenid - 撤销人OpenID
   * @returns {Promise<Object>} 撤销结果
   */
  async revokeUserPermission(targetOpenid, storeId, revokerOpenid) {
    try {
      // 验证撤销人权限
      const revokerPermission = await this.validateUserPermission(revokerOpenid);
      if (!revokerPermission.isSuperAdmin) {
        throw new Error('仅超级管理员可以撤销用户权限');
      }

      const success = await WechatPermission.revokePermission(targetOpenid, storeId, revokerOpenid);
      
      if (success) {
        // 通知被撤销权限的用户
        await this.notifyPermissionRevoked(targetOpenid, storeId);
        
        return {
          success: true,
          message: '用户权限已撤销'
        };
      } else {
        throw new Error('撤销权限失败，用户可能没有该门店权限');
      }
    } catch (error) {
      console.error('撤销用户权限失败:', error);
      throw error;
    }
  }

  /**
   * 获取门店的授权用户列表
   * @param {number} storeId - 门店ID
   * @param {string} requesterOpenid - 请求人OpenID
   * @returns {Promise<Array>} 用户列表
   */
  async getStoreAuthorizedUsers(storeId, requesterOpenid) {
    try {
      // 验证请求人权限
      const requesterPermission = await this.validateUserPermission(requesterOpenid, storeId);
      if (!requesterPermission.hasPermission) {
        throw new Error('您没有权限查看该门店的用户列表');
      }

      return await WechatPermission.getStoreUsers(storeId, 'approved');
    } catch (error) {
      console.error('获取门店授权用户失败:', error);
      throw error;
    }
  }

  /**
   * 通知有新的权限申请（发送给超级管理员）
   * @param {number} requestId - 申请ID
   * @param {Object} requestInfo - 申请信息
   */
  async notifyNewPermissionRequest(requestId, requestInfo) {
    try {
      // 这里应该发送微信模板消息通知超级管理员
      // 暂时记录日志，后续在wechatService中实现
      console.log('新权限申请通知:', {
        requestId,
        applicant: requestInfo.applicantName,
        store: requestInfo.storeName,
        phone: requestInfo.phone
      });
    } catch (error) {
      console.error('发送权限申请通知失败:', error);
    }
  }

  /**
   * 通知权限审核结果
   * @param {number} requestId - 申请ID
   * @param {string} status - 审核状态
   * @param {string} remarks - 审核备注
   */
  async notifyPermissionResult(requestId, status, remarks) {
    try {
      // 这里应该发送微信模板消息通知申请人
      // 暂时记录日志，后续在wechatService中实现
      console.log('权限审核结果通知:', {
        requestId,
        status,
        remarks
      });
    } catch (error) {
      console.error('发送权限审核结果通知失败:', error);
    }
  }

  /**
   * 通知权限被撤销
   * @param {string} openid - 用户OpenID
   * @param {number} storeId - 门店ID
   */
  async notifyPermissionRevoked(openid, storeId) {
    try {
      // 这里应该发送微信模板消息通知用户
      // 暂时记录日志，后续在wechatService中实现
      console.log('权限撤销通知:', {
        openid,
        storeId
      });
    } catch (error) {
      console.error('发送权限撤销通知失败:', error);
    }
  }

  /**
   * 获取用户的权限状态摘要
   * @param {string} openid - 用户OpenID
   * @returns {Promise<Object>} 权限摘要
   */
  async getUserPermissionSummary(openid) {
    try {
      const isSuperAdmin = WechatPermission.isSuperAdmin(openid);
      
      if (isSuperAdmin) {
        const allStores = await Store.getAll();
        return {
          isSuperAdmin: true,
          storeCount: allStores.length,
          pendingRequests: 0,
          stores: allStores.map(store => ({
            id: store.id,
            name: store.name,
            hasPermission: true
          }))
        };
      }

      const authorizedStores = await WechatPermission.getUserStores(openid);
      const requestHistory = await WechatPermission.getUserRequestHistory(openid);
      const pendingRequests = requestHistory.filter(req => req.status === 'pending').length;

      return {
        isSuperAdmin: false,
        storeCount: authorizedStores.length,
        pendingRequests,
        stores: authorizedStores.map(store => ({
          id: store.store_id,
          name: store.store_name,
          hasPermission: true,
          approvedAt: store.approved_at
        }))
      };
    } catch (error) {
      console.error('获取用户权限摘要失败:', error);
      throw error;
    }
  }
}

module.exports = new WechatPermissionService(); 