const axios = require('axios');
const crypto = require('crypto');
const wechatConfig = require('../config/wechat');
const WechatPermission = require('../models/WechatPermission');

class WechatService {
  constructor() {
    this.accessToken = null;
    this.tokenExpireTime = 0;
  }

  /**
   * 获取微信Access Token
   */
  async getAccessToken() {
    try {
      // 检查token是否还有效
      if (this.accessToken && Date.now() < this.tokenExpireTime) {
        return this.accessToken;
      }

      const response = await axios.get('https://api.weixin.qq.com/cgi-bin/token', {
        params: {
          grant_type: 'client_credential',
          appid: wechatConfig.appId,
          secret: wechatConfig.appSecret
        },
        timeout: wechatConfig.api.timeout
      });

      if (response.data.errcode) {
        throw new Error(`获取Access Token失败: ${response.data.errmsg}`);
      }

      this.accessToken = response.data.access_token;
      // 提前5分钟过期，确保token有效性
      this.tokenExpireTime = Date.now() + (response.data.expires_in - 300) * 1000;
      
      return this.accessToken;
    } catch (error) {
      console.error('获取微信Access Token失败:', error.message);
      throw error;
    }
  }

  /**
   * 发送模板消息
   */
  async sendTemplateMessage(toUser, templateId, data, url = '') {
    try {
      const accessToken = await this.getAccessToken();
      
      const messageData = {
        touser: toUser,
        template_id: templateId,
        url: url,
        data: data
      };

      const response = await axios.post(
        `https://api.weixin.qq.com/cgi-bin/message/template/send?access_token=${accessToken}`,
        messageData,
        {
          timeout: wechatConfig.api.timeout,
          headers: {
            'Content-Type': 'application/json'
          }
        }
      );

      if (response.data.errcode && response.data.errcode !== 0) {
        throw new Error(`发送模板消息失败: ${response.data.errmsg}`);
      }

      return {
        success: true,
        msgid: response.data.msgid
      };
    } catch (error) {
      console.error('发送模板消息失败:', error.message);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * 发送新反馈通知（投诉建议通知）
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

      // 🔥 工单投诉通知 - 统一使用模板ID wBArlOcFWkvvdgYJVZworyFy4tylnLEyKfOBKjjNS1Q
      // 模板格式：工单号{{character_string1.DATA}} 投诉门店{{thing5.DATA}} 投诉原因{{thing2.DATA}} 负责人{{thing6.DATA}}
      const templateData = {
        character_string1: {
          value: feedbackData.contact || feedbackData.user_phone || `FB${feedbackData.id}`, // 工单号：优先使用电话号码
          color: '#173177'
        },
        thing5: {
          value: `${feedbackData.storeName || '珠海海印店'}-${feedbackData.roomNumber || '111'}`, // 投诉门店
          color: '#173177'
        },
        thing2: {
          value: this.truncateText(feedbackData.content || feedbackData.feedback_content, 20), // 投诉原因
          color: '#666666'
        },
        thing6: {
          value: '待接单', // 负责人：新工单默认为待接单
          color: '#FF8C00'
        }
      };

      const results = [];
      for (const openId of receivers) {
        // 跳转到反馈详情页面
        const jumpUrl = `${process.env.BASE_URL || 'http://8.138.197.23:3000'}/wechat/feedback-detail/${feedbackData.id}?openid=${encodeURIComponent(openId)}`;
        
        const result = await this.sendTemplateMessage(
          openId,
          wechatConfig.templates.newFeedback,
          templateData,
          jumpUrl
        );
        results.push({ openId, ...result });
      }

      return {
        success: true,
        results,
        receiverCount: receivers.length,
        messageType: 'new_feedback'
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
   * 发送进度更新通知（处理中通知）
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

      // 获取处理人姓名
      const handlerName = await this.getHandlerName(feedbackData.handlerId, feedbackData.handlerOpenId) || feedbackData.handlerName || '工作人员';
      
      // 🔄 工单进度通知 - 统一使用模板ID wBArlOcFWkvvdgYJVZworyFy4tylnLEyKfOBKjjNS1Q
      // 模板格式：工单号{{character_string1.DATA}} 投诉门店{{thing5.DATA}} 投诉原因{{thing2.DATA}} 负责人{{thing6.DATA}}
      const templateData = {
        character_string1: {
          value: feedbackData.contact || feedbackData.user_phone || `FB${feedbackData.id}`, // 工单号：优先使用电话号码
          color: '#173177'
        },
        thing5: {
          value: `${feedbackData.storeName || '门店'}-${feedbackData.roomNumber || '房间号'}`, // 投诉门店
          color: '#173177'
        },
        thing2: {
          value: this.truncateText(feedbackData.content || feedbackData.feedback_content, 20), // 投诉原因
          color: '#666666'
        },
        thing6: {
          value: `${handlerName}-处理中`, // 负责人：名字-处理中
          color: '#FF8C00'
        }
      };

      const results = [];
      for (const openId of receivers) {
        // 跳转到反馈详情页面
        const jumpUrl = `${process.env.BASE_URL || 'http://8.138.197.23:3000'}/wechat/feedback-detail/${feedbackData.id}?openid=${encodeURIComponent(openId)}`;
        
        const result = await this.sendTemplateMessage(
          openId,
          wechatConfig.templates.progressUpdate,
          templateData,
          jumpUrl
        );
        results.push({ openId, ...result });
      }

      return {
        success: true,
        results,
        receiverCount: receivers.length,
        messageType: 'progress_update'
      };
    } catch (error) {
      console.error('发送进度更新通知失败:', error);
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

      // 获取处理人姓名
      const handlerName = await this.getHandlerName(feedbackData.handlerId, feedbackData.handlerOpenId) || feedbackData.handlerName || '工作人员';
      
      // ✅ 工单完成通知 - 统一使用模板ID wBArlOcFWkvvdgYJVZworyFy4tylnLEyKfOBKjjNS1Q
      // 模板格式：工单号{{character_string1.DATA}} 投诉门店{{thing5.DATA}} 投诉原因{{thing2.DATA}} 负责人{{thing6.DATA}}
      const templateData = {
        character_string1: {
          value: feedbackData.contact || feedbackData.user_phone || `FB${feedbackData.id}`, // 工单号：优先使用电话号码
          color: '#173177'
        },
        thing5: {
          value: `${feedbackData.storeName || '门店'}-${feedbackData.roomNumber || '房间号'}`, // 投诉门店
          color: '#173177'
        },
        thing2: {
          value: this.truncateText(feedbackData.content || feedbackData.feedback_content, 20), // 投诉原因
          color: '#666666'
        },
        thing6: {
          value: `${handlerName}-已完成`, // 负责人：名字-已完成
          color: '#00AA00'
        }
      };

      const results = [];
      for (const openId of receivers) {
        // 跳转到反馈详情页面
        const jumpUrl = `${process.env.BASE_URL || 'http://8.138.197.23:3000'}/wechat/feedback-detail/${feedbackData.id}?openid=${encodeURIComponent(openId)}`;
        
        const result = await this.sendTemplateMessage(
          openId,
          wechatConfig.templates.completion,
          templateData,
          jumpUrl
        );
        results.push({ openId, ...result });
      }

      return {
        success: true,
        results,
        receiverCount: receivers.length,
        messageType: 'completion'
      };
    } catch (error) {
      console.error('发送完成通知失败:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }
