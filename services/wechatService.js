const axios = require('axios');
const crypto = require('crypto');
const wechatConfig = require('../config/wechat');
const WechatPermission = require('../models/WechatPermission');

/**
 * 微信公众号服务类
 */
class WechatService {
  constructor() {
    this.accessToken = null;
    this.tokenExpireTime = 0;
    this.baseURL = 'https://api.weixin.qq.com/cgi-bin';
  }

  /**
   * 获取Access Token
   */
  async getAccessToken() {
    try {
      // 如果token还未过期，直接返回
      if (this.accessToken && Date.now() < this.tokenExpireTime) {
        return this.accessToken;
      }

      const response = await axios.get(`${this.baseURL}/token`, {
        params: {
          grant_type: 'client_credential',
          appid: wechatConfig.appId,
          secret: wechatConfig.appSecret
        },
        timeout: wechatConfig.api.timeout
      });

      if (response.data.access_token) {
        this.accessToken = response.data.access_token;
        // 提前5分钟过期
        this.tokenExpireTime = Date.now() + (response.data.expires_in - 300) * 1000;
        
        console.log('微信Access Token获取成功');
        return this.accessToken;
      } else {
        throw new Error(`获取Access Token失败: ${response.data.errmsg}`);
      }
    } catch (error) {
      console.error('获取微信Access Token失败:', error.message);
      throw error;
    }
  }

  /**
   * 发送模板消息
   * @param {string} touser - 接收用户的openid
   * @param {string} templateId - 模板ID
   * @param {Object} data - 模板数据
   * @param {string} url - 点击模板消息跳转的URL
   */
  async sendTemplateMessage(touser, templateId, data, url = '') {
    try {
      const accessToken = await this.getAccessToken();
      
      const messageData = {
        touser,
        template_id: templateId,
        url,
        data
      };

      const response = await axios.post(
        `${this.baseURL}/message/template/send?access_token=${accessToken}`,
        messageData,
        {
          timeout: wechatConfig.api.timeout,
          headers: {
            'Content-Type': 'application/json'
          }
        }
      );

      if (response.data.errcode === 0) {
        console.log(`模板消息发送成功: ${response.data.msgid}`);
        return {
          success: true,
          msgid: response.data.msgid
        };
      } else {
        throw new Error(`发送模板消息失败: ${response.data.errmsg}`);
      }
    } catch (error) {
      console.error('发送模板消息失败:', error.message);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * 发送新反馈通知消息
   * @param {Object} feedbackData - 反馈数据
   * @returns {Promise<Object>} 发送结果
   */
  async sendNewFeedbackNotification(feedbackData) {
    try {
      if (!wechatConfig.notification.enabled) {
        console.log('微信推送未启用');
        return { success: false, message: '微信推送未启用' };
      }

      // 获取有权限接收该门店通知的用户
      const receivers = await WechatPermission.getNotificationReceivers(feedbackData.storeId);
      
      if (receivers.length === 0) {
        console.log('没有用户有权限接收该门店的通知');
        return { success: false, message: '没有授权用户' };
      }

      // 准备模板数据
      const templateData = {
        thing1: {
          value: '客房反馈通知',
          color: '#173177'
        },
        character_string2: {
          value: `${feedbackData.storeName}-${feedbackData.roomNumber}`,
          color: '#173177'
        },
        phone_number3: {
          value: feedbackData.contact || '未留联系方式',
          color: '#173177'
        },
        time4: {
          value: this.formatDate(new Date()),
          color: '#173177'
        },
        thing5: {
          value: this.truncateText(feedbackData.content, 20),
          color: '#173177'
        }
      };

      const results = [];
      for (const openId of receivers) {
        const result = await this.sendTemplateMessage(
          openId,
          wechatConfig.templates.newFeedback,
          templateData,
          `${process.env.BASE_URL || 'http://localhost:3000'}/wechat/feedback/${feedbackData.id}`
        );
        results.push({ openId, ...result });
      }

      return {
        success: true,
        results,
        receiverCount: receivers.length
      };
    } catch (error) {
      console.error('发送新反馈通知失败:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * 发送进度更新通知
   * @param {Object} feedbackData - 反馈数据
   * @returns {Promise<Object>} 发送结果
   */
  async sendProgressNotification(feedbackData) {
    try {
      if (!wechatConfig.notification.enabled) {
        console.log('微信推送未启用');
        return { success: false, message: '微信推送未启用' };
      }

      // 获取有权限接收该门店通知的用户
      const receivers = await WechatPermission.getNotificationReceivers(feedbackData.storeId);
      
      if (receivers.length === 0) {
        console.log('没有用户有权限接收该门店的通知');
        return { success: false, message: '没有授权用户' };
      }

      const templateData = {
        thing1: {
          value: '服务进度通知',
          color: '#173177'
        },
        character_string2: {
          value: `${feedbackData.storeName}-${feedbackData.roomNumber}`,
          color: '#173177'
        },
        phone_number3: {
          value: feedbackData.contact || '未留联系方式',
          color: '#173177'
        },
        thing4: {
          value: `${feedbackData.handlerName}已接单`,
          color: '#173177'
        },
        time5: {
          value: this.formatDate(new Date()),
          color: '#173177'
        }
      };

      const results = [];
      for (const openId of receivers) {
        const result = await this.sendTemplateMessage(
          openId,
          wechatConfig.templates.progressUpdate,
          templateData,
          `${process.env.BASE_URL || 'http://localhost:3000'}/wechat/feedback/${feedbackData.id}`
        );
        results.push({ openId, ...result });
      }

      return {
        success: true,
        results,
        receiverCount: receivers.length
      };
    } catch (error) {
      console.error('发送进度通知失败:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * 发送完成通知
   * @param {Object} feedbackData - 反馈数据
   * @returns {Promise<Object>} 发送结果
   */
  async sendCompletionNotification(feedbackData) {
    try {
      if (!wechatConfig.notification.enabled) {
        console.log('微信推送未启用');
        return { success: false, message: '微信推送未启用' };
      }

      // 获取有权限接收该门店通知的用户
      const receivers = await WechatPermission.getNotificationReceivers(feedbackData.storeId);
      
      if (receivers.length === 0) {
        console.log('没有用户有权限接收该门店的通知');
        return { success: false, message: '没有授权用户' };
      }

      const templateData = {
        thing1: {
          value: '服务完成通知',
          color: '#173177'
        },
        character_string2: {
          value: `${feedbackData.storeName}-${feedbackData.roomNumber}`,
          color: '#173177'
        },
        phone_number3: {
          value: feedbackData.contact || '未留联系方式',
          color: '#173177'
        },
        thing4: {
          value: '已完成处理',
          color: '#173177'
        },
        time5: {
          value: this.formatDate(new Date()),
          color: '#173177'
        }
      };

      const results = [];
      for (const openId of receivers) {
        const result = await this.sendTemplateMessage(
          openId,
          wechatConfig.templates.completion,
          templateData,
          `${process.env.BASE_URL || 'http://localhost:3000'}/wechat/feedback/${feedbackData.id}`
        );
        results.push({ openId, ...result });
      }

      return {
        success: true,
        results,
        receiverCount: receivers.length
      };
    } catch (error) {
      console.error('发送完成通知失败:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * 发送权限申请通知（给超级管理员）
   * @param {Object} requestData - 申请数据
   * @returns {Promise<Object>} 发送结果
   */
  async sendPermissionRequestNotification(requestData) {
    try {
      if (!wechatConfig.notification.enabled) {
        console.log('微信推送未启用');
        return { success: false, message: '微信推送未启用' };
      }

      // 获取超级管理员OpenID列表
      const adminOpenIds = wechatConfig.notification.adminOpenIds;
      
      if (adminOpenIds.length === 0) {
        console.log('未配置超级管理员');
        return { success: false, message: '未配置超级管理员' };
      }

      const templateData = {
        thing1: {
          value: '权限申请通知',
          color: '#173177'
        },
        name2: {
          value: requestData.realName,
          color: '#173177'
        },
        thing3: {
          value: requestData.storeName,
          color: '#173177'
        },
        phone_number4: {
          value: requestData.phone,
          color: '#173177'
        },
        time5: {
          value: this.formatDate(new Date()),
          color: '#173177'
        }
      };

      const results = [];
      for (const openId of adminOpenIds) {
        const result = await this.sendTemplateMessage(
          openId,
          wechatConfig.templates.permissionRequest,
          templateData,
          `${process.env.BASE_URL || 'http://localhost:3000'}/wechat/admin/permissions`
        );
        results.push({ openId, ...result });
      }

      return {
        success: true,
        results,
        receiverCount: adminOpenIds.length
      };
    } catch (error) {
      console.error('发送权限申请通知失败:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * 发送反馈通知消息（保持向后兼容）
   * @param {Object} feedbackData - 反馈数据
   * @deprecated 使用 sendNewFeedbackNotification 替代
   */
  async sendFeedbackNotification(feedbackData) {
    // 为了向后兼容，调用新的方法
    return await this.sendNewFeedbackNotification(feedbackData);
  }

  /**
   * 截断文本到指定长度
   * @param {string} text - 原文本
   * @param {number} maxLength - 最大长度
   * @returns {string} 截断后的文本
   */
  truncateText(text, maxLength) {
    if (!text) return '';
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength - 3) + '...';
  }

  /**
   * 验证微信服务器签名
   * @param {string} signature - 微信签名
   * @param {string} timestamp - 时间戳
   * @param {string} nonce - 随机数
   */
  checkSignature(signature, timestamp, nonce) {
    const token = wechatConfig.token;
    const tmpArr = [token, timestamp, nonce].sort();
    const tmpStr = tmpArr.join('');
    const sha1 = crypto.createHash('sha1');
    sha1.update(tmpStr);
    const encrypted = sha1.digest('hex');
    
    return encrypted === signature;
  }

  /**
   * 格式化日期
   * @param {Date} date 
   */
  formatDate(date) {
    return date.toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  }
}

module.exports = new WechatService(); 