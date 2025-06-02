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
    this.oauthBaseURL = 'https://api.weixin.qq.com/sns';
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

  /**
   * 获取微信网页授权URL
   * @param {string} redirectUri - 授权后重定向的URI
   * @param {string} scope - 授权作用域 (snsapi_base | snsapi_userinfo)
   * @param {string} state - 用于保持请求和回调的状态，授权后原样返回
   * @returns {string} 授权URL
   */
  getOAuthURL(redirectUri, scope = 'snsapi_userinfo', state = 'state') {
    const encodedRedirectUri = encodeURIComponent(redirectUri);
    return `https://open.weixin.qq.com/connect/oauth2/authorize?appid=${wechatConfig.appId}&redirect_uri=${encodedRedirectUri}&response_type=code&scope=${scope}&state=${state}#wechat_redirect`;
  }

  /**
   * 通过授权码获取网页授权access_token
   * @param {string} code - 授权码
   * @returns {Promise<Object>} 包含access_token和openid等信息
   */
  async getOAuthAccessToken(code) {
    try {
      const response = await axios.get(`${this.oauthBaseURL}/oauth2/access_token`, {
        params: {
          appid: wechatConfig.appId,
          secret: wechatConfig.appSecret,
          code: code,
          grant_type: 'authorization_code'
        },
        timeout: wechatConfig.api.timeout
      });

      if (response.data.access_token) {
        return {
          success: true,
          data: response.data
        };
      } else {
        throw new Error(`获取网页授权access_token失败: ${response.data.errmsg}`);
      }
    } catch (error) {
      console.error('获取网页授权access_token失败:', error.message);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * 获取微信用户信息
   * @param {string} accessToken - 网页授权access_token
   * @param {string} openid - 用户openid
   * @returns {Promise<Object>} 用户信息
   */
  async getOAuthUserInfo(accessToken, openid) {
    try {
      const response = await axios.get(`${this.oauthBaseURL}/userinfo`, {
        params: {
          access_token: accessToken,
          openid: openid,
          lang: 'zh_CN'
        },
        timeout: wechatConfig.api.timeout
      });

      if (response.data.openid) {
        return {
          success: true,
          data: {
            openid: response.data.openid,
            nickname: response.data.nickname,
            avatar_url: response.data.headimgurl,
            gender: response.data.sex || 0,
            city: response.data.city || '',
            province: response.data.province || '',
            country: response.data.country || ''
          }
        };
      } else {
        throw new Error(`获取用户信息失败: ${response.data.errmsg}`);
      }
    } catch (error) {
      console.error('获取微信用户信息失败:', error.message);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * 检查网页授权access_token是否有效
   * @param {string} accessToken - 网页授权access_token
   * @param {string} openid - 用户openid
   * @returns {Promise<boolean>} 是否有效
   */
  async checkOAuthAccessToken(accessToken, openid) {
    try {
      const response = await axios.get(`${this.oauthBaseURL}/auth`, {
        params: {
          access_token: accessToken,
          openid: openid
        },
        timeout: wechatConfig.api.timeout
      });

      return response.data.errcode === 0;
    } catch (error) {
      console.error('检查网页授权access_token失败:', error.message);
      return false;
    }
  }

  /**
   * 通过openid获取用户基本信息（需要用户关注公众号）
   * @param {string} openid - 用户openid
   * @returns {Promise<Object>} 用户信息
   */
  async getUserBasicInfo(openid) {
    try {
      const accessToken = await this.getAccessToken();
      
      const response = await axios.get(`${this.baseURL}/user/info`, {
        params: {
          access_token: accessToken,
          openid: openid,
          lang: 'zh_CN'
        },
        timeout: wechatConfig.api.timeout
      });

      if (response.data.openid) {
        return {
          success: true,
          data: {
            openid: response.data.openid,
            nickname: response.data.nickname,
            avatar_url: response.data.headimgurl,
            gender: response.data.sex || 0,
            city: response.data.city || '',
            province: response.data.province || '',
            country: response.data.country || '',
            subscribe: response.data.subscribe === 1,
            subscribe_time: response.data.subscribe_time
          }
        };
      } else {
        throw new Error(`获取用户基本信息失败: ${response.data.errmsg}`);
      }
    } catch (error) {
      console.error('获取微信用户基本信息失败:', error.message);
      return {
        success: false,
        error: error.message
      };
    }
  }
}

module.exports = new WechatService(); 