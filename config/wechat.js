/**
 * 微信公众号配置
 */

module.exports = {
  // 微信公众号基本配置
  appId: process.env.WECHAT_APP_ID || '',
  appSecret: process.env.WECHAT_APP_SECRET || '',
  token: process.env.WECHAT_TOKEN || 'your_wechat_token',
  encodingAESKey: process.env.WECHAT_ENCODING_AES_KEY || '',
  
  // 服务器配置
  serverUrl: process.env.WECHAT_SERVER_URL || 'http://localhost:3000/wechat',
  
  // 模板消息ID配置
  templates: {
    // 新反馈通知模板ID
    newFeedback: process.env.WECHAT_TEMPLATE_NEW_FEEDBACK || process.env.WECHAT_TEMPLATE_FEEDBACK || 'your_template_id',
    
    // 进度更新通知模板ID  
    progressUpdate: process.env.WECHAT_TEMPLATE_PROGRESS_UPDATE || 'your_template_id',
    
    // 完成通知模板ID
    completion: process.env.WECHAT_TEMPLATE_COMPLETION || 'your_template_id',
    
    // 权限申请通知模板ID
    permissionRequest: process.env.WECHAT_TEMPLATE_PERMISSION_REQUEST || 'your_template_id',
    
    // 权限审核结果通知模板ID
    permissionResult: process.env.WECHAT_TEMPLATE_PERMISSION_RESULT || 'your_template_id',
    
    // 向后兼容，保留原有模板配置
    feedbackNotice: process.env.WECHAT_TEMPLATE_FEEDBACK || 'your_template_id',
  },
  
  // 消息推送配置
  notification: {
    // 接收消息的超级管理员微信openid列表
    adminOpenIds: process.env.WECHAT_ADMIN_OPENIDS ? 
      process.env.WECHAT_ADMIN_OPENIDS.split(',') : [],
    
    // 是否启用推送
    enabled: process.env.WECHAT_NOTIFICATION_ENABLED === 'true' || false,
    
    // 权限管理配置
    permissions: {
      // 是否启用权限管理
      enabled: process.env.WECHAT_PERMISSION_ENABLED === 'true' || true,
      
      // 是否自动审核申请（仅用于测试环境）
      autoApprove: process.env.WECHAT_AUTO_APPROVE === 'true' || false,
    }
  },
  
  // API配置
  api: {
    timeout: 30000, // 超时时间
    retry: 3, // 重试次数
  },
  
  // 微信网页配置
  web: {
    // 网页授权域名
    authDomain: process.env.WECHAT_AUTH_DOMAIN || 'http://localhost:3000',
    
    // OAuth2.0相关配置
    oauth: {
      // 授权后跳转的地址
      redirectUri: process.env.WECHAT_OAUTH_REDIRECT_URI || 'http://localhost:3000/wechat/callback',
      
      // 授权作用域
      scope: 'snsapi_userinfo', // snsapi_base | snsapi_userinfo
    }
  }
}; 