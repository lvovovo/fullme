const axios = require('axios');

/**
 * 企业微信推送服务
 * 可以直接推送消息到个人微信
 */
class EnterpriseWechatService {
  constructor() {
    this.accessToken = null;
    this.tokenExpireTime = 0;
    this.baseURL = 'https://qyapi.weixin.qq.com/cgi-bin';
  }

  /**
   * 获取企业微信Access Token
   */
  async getAccessToken() {
    try {
      if (this.accessToken && Date.now() < this.tokenExpireTime) {
        return this.accessToken;
      }

      const response = await axios.get(`${this.baseURL}/gettoken`, {
        params: {
          corpid: process.env.ENTERPRISE_WECHAT_CORP_ID,
          corpsecret: process.env.ENTERPRISE_WECHAT_SECRET
        },
        timeout: 30000
      });

      if (response.data.access_token) {
        this.accessToken = response.data.access_token;
        this.tokenExpireTime = Date.now() + (response.data.expires_in - 300) * 1000;
        console.log('企业微信Access Token获取成功');
        return this.accessToken;
      } else {
        throw new Error(`获取企业微信Access Token失败: ${response.data.errmsg}`);
      }
    } catch (error) {
      console.error('获取企业微信Access Token失败:', error.message);
      throw error;
    }
  }

  /**
   * 发送文本消息到企业微信
   * @param {string} content - 消息内容
   * @param {string} touser - 接收用户，默认@all（全部成员）
   */
  async sendTextMessage(content, touser = '@all') {
    try {
      const accessToken = await this.getAccessToken();
      
      const messageData = {
        touser,
        msgtype: 'text',
        agentid: process.env.ENTERPRISE_WECHAT_AGENT_ID,
        text: {
          content
        }
      };

      const response = await axios.post(
        `${this.baseURL}/message/send?access_token=${accessToken}`,
        messageData,
        {
          timeout: 30000,
          headers: {
            'Content-Type': 'application/json'
          }
        }
      );

      if (response.data.errcode === 0) {
        console.log('企业微信消息发送成功');
        return {
          success: true,
          msgid: response.data.msgid
        };
      } else {
        throw new Error(`发送企业微信消息失败: ${response.data.errmsg}`);
      }
    } catch (error) {
      console.error('发送企业微信消息失败:', error.message);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * 发送卡片消息
   * @param {Object} feedbackData - 反馈数据
   */
  async sendCardMessage(feedbackData) {
    try {
      const accessToken = await this.getAccessToken();
      
      const cardData = {
        touser: process.env.ENTERPRISE_WECHAT_USERS || '@all',
        msgtype: 'textcard',
        agentid: process.env.ENTERPRISE_WECHAT_AGENT_ID,
        textcard: {
          title: '🏨 新的客房反馈',
          description: `<div class="gray">房间号：${feedbackData.roomNumber}</div>
<div class="gray">反馈内容：${feedbackData.content}</div>
<div class="gray">联系方式：${feedbackData.contact || '未留联系方式'}</div>
<div class="gray">门店：${feedbackData.storeName}</div>
<div class="gray">时间：${new Date().toLocaleString('zh-CN')}</div>`,
          url: `${process.env.BASE_URL || 'http://localhost:3000'}/guest-service/feedback`,
          btntxt: '查看详情'
        }
      };

      const response = await axios.post(
        `${this.baseURL}/message/send?access_token=${accessToken}`,
        cardData,
        {
          timeout: 30000,
          headers: {
            'Content-Type': 'application/json'
          }
        }
      );

      if (response.data.errcode === 0) {
        console.log('企业微信卡片消息发送成功');
        return {
          success: true,
          msgid: response.data.msgid
        };
      } else {
        throw new Error(`发送企业微信卡片消息失败: ${response.data.errmsg}`);
      }
    } catch (error) {
      console.error('发送企业微信卡片消息失败:', error.message);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * 发送反馈通知（整合方法）
   * @param {Object} feedbackData - 反馈数据
   */
  async sendFeedbackNotification(feedbackData) {
    try {
      if (!process.env.ENTERPRISE_WECHAT_ENABLED || process.env.ENTERPRISE_WECHAT_ENABLED !== 'true') {
        console.log('企业微信推送未启用');
        return { success: false, message: '企业微信推送未启用' };
      }

      // 发送卡片消息（更美观）
      const result = await this.sendCardMessage(feedbackData);
      
      return result;
    } catch (error) {
      console.error('发送企业微信反馈通知失败:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }
}

module.exports = new EnterpriseWechatService(); 