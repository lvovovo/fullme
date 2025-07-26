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
   * 发送新反馈通知（投诉建议通知）
   * @param {Object} feedbackData - 反馈数据
   * @returns {Promise<Object>} 发送结果
   */
  async sendNewFeedbackNotification(feedbackData) {
    try {
      // 强制启用微信推送（确保配置正确加载）
      const notificationEnabled = true; // 强制启用用于测试

      console.log('微信推送配置检查:', {
        env: process.env.WECHAT_NOTIFICATION_ENABLED,
        config: wechatConfig.notification.enabled,
        final: notificationEnabled
      });

      if (!notificationEnabled) {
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
          value: `FB${feedbackData.id || Date.now()}`, // 第一位：工单号
          color: '#173177'
        },
        thing5: {
          value: `${feedbackData.storeName || '珠海海印店'}-${feedbackData.roomNumber || '111'}`, // 第二位：投诉门店
          color: '#173177'
        },
        thing2: {
          value: this.truncateText(feedbackData.content || feedbackData.feedback_content, 20), // 第三位：投诉原因
          color: '#666666'
        },
        thing6: {
          value: this.getHandlerText(feedbackData), // 负责人：未分配/张三/系统
          color: '#FF6B6B'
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
          value: `FB${feedbackData.id || Date.now()}`, // 第一位：工单号
          color: '#173177'
        },
        thing5: {
          value: this.truncateText(feedbackData.content || feedbackData.feedback_content, 20), // 第二位：投诉原因
          color: '#666666'
        },
        thing2: {
          value: feedbackData.contact || feedbackData.user_phone || `FB${feedbackData.id}`, // 第三位：客户联系方式（原工单号位置）
          color: '#173177'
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
          value: `${feedbackData.storeName || '门店'}-${feedbackData.roomNumber || '房间号'}`, // 第一位：投诉门店
          color: '#173177'
        },
        thing5: {
          value: this.truncateText(feedbackData.content || feedbackData.feedback_content, 20), // 第二位：投诉原因
          color: '#666666'
        },
        thing2: {
          value: feedbackData.contact || feedbackData.user_phone || `FB${feedbackData.id}`, // 第三位：客户联系方式（原工单号位置）
          color: '#173177'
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

      // 权限申请通知模板数据 - 使用正确的参数格式
      const templateData = {
        thing1: {
          value: '🔑 权限申请通知',
          color: '#173177'
        },
        character_string2: {
          value: requestData.storeId || '门店ID',
          color: '#173177'
        },
        phone_number3: {
          value: requestData.phone || '未提供',
          color: '#173177'
        },
        thing4: {
          value: `${requestData.realName}申请${requestData.storeName}权限`,
          color: '#173177'
        },
        time35: {
          value: new Date().toLocaleString('zh-CN'),
          color: '#173177'
        },
        thing9: {
          value: requestData.storeName || '未知门店',
          color: '#173177'
        },
        thing5: {
          value: '待审核',
          color: '#856404'
        },
        thing6: {
          value: '权限申请',
          color: '#173177'
        },
        thing7: {
          value: '高优先级',
          color: '#dc3545'
        },
        thing8: {
          value: requestData.reason ? requestData.reason.substring(0, 20) + '...' : '无备注',
          color: '#666666'
        }
      };

      const url = `${process.env.BASE_URL}/wechat/admin/permissions?openid={{openid}}`;
      
      let successCount = 0;
      let notificationResults = [];

      // 向每位管理员发送通知
      for (const adminOpenid of adminOpenIds) {
        try {
          const actualUrl = url.replace('{{openid}}', encodeURIComponent(adminOpenid));
          
          const result = await this.sendTemplateMessage(
            adminOpenid,
            wechatConfig.templates.permissionRequest || wechatConfig.templates.feedback,
            templateData,
            actualUrl
          );

          if (result.success) {
            successCount++;
            notificationResults.push({
              openid: adminOpenid,
              success: true,
              messageId: result.messageId
            });
          } else {
            notificationResults.push({
              openid: adminOpenid,
              success: false,
              error: result.error
            });
          }
        } catch (error) {
          console.error(`发送权限申请通知给管理员 ${adminOpenid} 失败:`, error);
          notificationResults.push({
            openid: adminOpenid,
            success: false,
            error: error.message
          });
        }
      }

      console.log(`权限申请通知已发送给 ${successCount}/${adminOpenIds.length} 位管理员`);

      return {
        success: successCount > 0,
        message: successCount > 0 ? 
          `通知已发送给 ${successCount} 位管理员` : 
          '没有成功发送任何通知',
        receiverCount: successCount,
        totalAdmins: adminOpenIds.length,
        results: notificationResults
      };

    } catch (error) {
      console.error('发送权限申请通知失败:', error);
      return {
        success: false,
        message: '发送通知失败: ' + error.message
      };
    }
  }

  /**
   * 发送权限审核结果通知（给申请用户）
   * @param {Object} resultData - 审核结果数据
   * @returns {Promise<Object>} 发送结果
   */
  async sendPermissionResultNotification(resultData) {
    try {
      if (!wechatConfig.notification.enabled) {
        console.log('微信推送未启用');
        return { success: false, message: '微信推送未启用' };
      }

      const { openid, status, storeName, adminName, reason = '' } = resultData;
      
      if (!openid) {
        return { success: false, message: '用户OpenID不能为空' };
      }

      // 审核结果通知模板数据 - 使用正确的参数格式
      const isApproved = status === 'approved';
      const templateData = {
        thing1: {
          value: isApproved ? '✅ 权限审核通过' : '❌ 权限审核未通过',
          color: isApproved ? '#28a745' : '#dc3545'
        },
        character_string2: {
          value: storeName ? storeName.substring(0, 20) : '门店',
          color: '#173177'
        },
        phone_number3: {
          value: 'SYSTEM',
          color: '#173177'
        },
        thing4: {
          value: isApproved ? `您已获得${storeName}工单处理权限` : `${storeName}权限申请被拒绝`,
          color: isApproved ? '#28a745' : '#dc3545'
        },
        time35: {
          value: new Date().toLocaleString('zh-CN'),
          color: '#173177'
        },
        thing9: {
          value: storeName || '系统通知',
          color: '#173177'
        },
        thing5: {
          value: isApproved ? '已生效' : '已拒绝',
          color: isApproved ? '#28a745' : '#dc3545'
        },
        thing6: {
          value: '权限审核',
          color: '#173177'
        },
        thing7: {
          value: adminName || '系统管理员',
          color: '#173177'
        },
        thing8: {
          value: reason ? reason.substring(0, 20) + '...' : '无备注',
          color: '#666666'
        }
      };

      const url = isApproved ? 
        `${process.env.BASE_URL}/wechat/feedback?openid=${encodeURIComponent(openid)}` :
        `${process.env.BASE_URL}/wechat/apply?openid=${encodeURIComponent(openid)}`;
      
      const result = await this.sendTemplateMessage(
        openid,
        wechatConfig.templates.permissionResult || wechatConfig.templates.feedback,
        templateData,
        url
      );

      if (result.success) {
        console.log(`权限审核结果通知已发送给用户 ${openid}`);
      }

      return result;

    } catch (error) {
      console.error('发送权限审核结果通知失败:', error);
      return {
        success: false,
        message: '发送通知失败: ' + error.message
      };
    }
  }

  /**
   * 处理微信消息
   * @param {Object} messageData - 微信消息数据
   */
  async handleMessage(messageData) {
    try {
      const { ToUserName, FromUserName, CreateTime, MsgType, Content, Event } = messageData;

      console.log('收到微信消息:', { FromUserName, MsgType, Content, Event });

      // 处理不同类型的消息
      switch (MsgType) {
        case 'text':
          return await this.handleTextMessage(FromUserName, ToUserName, Content);
        case 'event':
          return await this.handleEventMessage(FromUserName, ToUserName, Event);
        default:
          return this.createTextResponse(FromUserName, ToUserName, '感谢您的消息，我们已收到。如需反馈问题，请扫描房间内的二维码。');
      }
    } catch (error) {
      console.error('处理微信消息失败:', error);
      return this.createTextResponse(messageData.FromUserName, messageData.ToUserName, '系统繁忙，请稍后再试。');
    }
  }

  /**
   * 处理文本消息
   */
  async handleTextMessage(fromUser, toUser, content) {
    try {
      // 加载自动回复配置
      const autoReplyConfig = require('../config/wechat-auto-reply');
      const lowerContent = content.toLowerCase().trim();

      // 按优先级排序规则
      const sortedRules = autoReplyConfig.textRules.sort((a, b) => a.priority - b.priority);

      // 遍历规则查找匹配
      for (const rule of sortedRules) {
        let matched = false;

        for (const keyword of rule.keywords) {
          if (rule.matchType === 'exact') {
            // 完全匹配
            if (lowerContent === keyword.toLowerCase()) {
              matched = true;
              break;
            }
          } else {
            // 包含匹配（默认）
            if (lowerContent.includes(keyword.toLowerCase())) {
              matched = true;
              break;
            }
          }
        }

        if (matched) {
          console.log(`匹配到自动回复规则: ${rule.name}`);
          return this.createTextResponse(fromUser, toUser, rule.reply);
        }
      }

      // 没有匹配到任何规则，使用默认回复
      console.log('使用默认回复');
      return this.createTextResponse(fromUser, toUser, autoReplyConfig.defaultReply);

    } catch (error) {
      console.error('处理文本消息失败:', error);
      // 加载配置失败时的备用回复
      return this.createTextResponse(fromUser, toUser,
        '您好！欢迎使用富米内部系统。\n\n如需反馈房间问题，请扫描房间内的二维码。\n\n回复"帮助"查看更多功能。');
    }
  }

  /**
   * 处理事件消息
   */
  async handleEventMessage(fromUser, toUser, event) {
    try {
      // 加载自动回复配置
      const autoReplyConfig = require('../config/wechat-auto-reply');

      switch (event) {
        case 'subscribe':
          console.log(`用户 ${fromUser} 关注公众号`);
          return this.createTextResponse(fromUser, toUser, autoReplyConfig.eventReplies.subscribe);
        case 'unsubscribe':
          console.log(`用户 ${fromUser} 取消关注`);
          return autoReplyConfig.eventReplies.unsubscribe;
        default:
          console.log(`收到未知事件: ${event}`);
          return this.createTextResponse(fromUser, toUser, autoReplyConfig.eventReplies.default);
      }
    } catch (error) {
      console.error('处理事件消息失败:', error);
      // 配置加载失败时的备用回复
      return this.createTextResponse(fromUser, toUser,
        '感谢您的关注！如需反馈问题，请扫描房间内的二维码。');
    }
  }

  /**
   * 创建文本回复消息
   */
  createTextResponse(toUser, fromUser, content) {
    const timestamp = Math.floor(Date.now() / 1000);
    return `<xml>
<ToUserName><![CDATA[${toUser}]]></ToUserName>
<FromUserName><![CDATA[${fromUser}]]></FromUserName>
<CreateTime>${timestamp}</CreateTime>
<MsgType><![CDATA[text]]></MsgType>
<Content><![CDATA[${content}]]></Content>
</xml>`;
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
   * 获取处理人姓名
   * @param {number} handlerId - 处理人ID
   * @param {string} handlerOpenId - 处理人OpenID
   * @returns {Promise<string>} 处理人姓名
   */
  async getHandlerName(handlerId, handlerOpenId) {
    try {
      const { query } = require('../config/database');
      
      // 优先通过handlerId查询用户表
      if (handlerId) {
        const users = await query('SELECT username FROM users WHERE id = ?', [handlerId]);
        if (users.length > 0) {
          return users[0].username;
        }
      }
      
      // 通过OpenID查询微信权限表获取真实姓名
      if (handlerOpenId) {
        const permissions = await query('SELECT real_name FROM wechat_permissions WHERE openid = ?', [handlerOpenId]);
        if (permissions.length > 0 && permissions[0].real_name) {
          return permissions[0].real_name;
        }
      }
      
      return null; // 返回null，调用方会使用默认值"未接单"
    } catch (error) {
      console.error('获取处理人姓名失败:', error);
      return null;
    }
  }

  /**
   * 获取工单状态显示文本
   * @param {string} status - 工单状态
   * @returns {string} 状态显示文本
   */
  getWorkOrderStatus(status) {
    switch (status) {
      case 'pending':
      case 'new':
      case 'submitted':
        return '待接单';
      case 'processing':
      case 'in_progress':
      case 'handling':
        return '处理中';
      case 'completed':
      case 'finished':
      case 'done':
        return '已完成';
      default:
        return '待接单'; // 默认状态
    }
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
      timeZone: 'Asia/Shanghai',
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

  /**
   * 获取负责人文本
   * @param {Object} feedbackData - 反馈数据
   * @returns {string} 负责人文本
   */
  getHandlerText(feedbackData) {
    if (!feedbackData) return '未分配';

    if (feedbackData.handler_name) {
      return feedbackData.handler_name;
    } else if (feedbackData.handler_openid) {
      return this.getHandlerNameSync(feedbackData.handler_openid) || '工作人员';
    }
    
    // 根据状态返回默认值
    switch (feedbackData.status) {
      case 'received':
      case 'pending':
        return '未分配';
      case 'processing':
        return '处理中';
      case 'completed':
        return '已完成';
      default:
        return '系统';
    }
  }

  /**
   * 获取订单状态文本
   * @param {Object} feedbackData - 反馈数据
   * @returns {string} 状态文本
   */
  getOrderStatusText(feedbackData) {
    if (!feedbackData) return '未接单';

    switch (feedbackData.status) {
      case 'received':
        return '未接单';
      case 'processing':
        // 如果有处理人信息，显示处理人姓名
        if (feedbackData.handler_name) {
          return `${feedbackData.handler_name}已接单`;
        } else if (feedbackData.handler_openid) {
          // 通过OpenID获取姓名
          return this.getHandlerNameSync(feedbackData.handler_openid) + '已接单';
        }
        return '处理中';
      case 'completed':
        if (feedbackData.handler_name) {
          return `${feedbackData.handler_name}已完结`;
        } else if (feedbackData.handler_openid) {
          return this.getHandlerNameSync(feedbackData.handler_openid) + '已完结';
        }
        return '已完结';
      default:
        return '未接单';
    }
  }

  /**
   * 同步获取处理人姓名（用于模板消息）
   * @param {string} handlerOpenId - 处理人OpenID
   * @returns {string} 处理人姓名
   */
  getHandlerNameSync(handlerOpenId) {
    // 简单的OpenID到姓名映射
    const nameMap = {
      'opN8Q5wPFuAQeuqaPfykeMxhiGCo': '许勋翔',
      'opN8Q5_BzQt-7Muy-jtsUjpd-JSc': '罗维'
    };
    return nameMap[handlerOpenId] || '管理员';
  }

  /**
   * 格式化联系方式信息
   * @param {Object} feedbackData - 反馈数据
   * @returns {string} 格式化后的联系方式
   */
  formatContactInfo(feedbackData) {
    // 优先使用contact字段，然后是user_phone，最后是默认值
    let contact = feedbackData.contact || feedbackData.user_phone || feedbackData.phone;

    // 如果还是没有，使用默认格式
    if (!contact || contact.trim() === '') {
      contact = '未提供联系方式';
    }

    // 确保联系方式不超过20个字符（微信模板限制）
    if (contact.length > 20) {
      contact = contact.substring(0, 17) + '...';
    }

    // 确保返回值不为空且为字符串
    return String(contact).trim() || '未提供联系方式';
  }
}

module.exports = new WechatService();