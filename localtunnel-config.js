// 长期解决方案: 更新微信配置使用 Localtunnel
// 在 config/wechat.js 中将 serverUrl 更改为:
// serverUrl: 'https://fumi-service-2025.loca.lt/wechat'

module.exports = {
  // 其他配置...
  serverUrl: 'https://fumi-service-2025.loca.lt/wechat',
  
  // 使用固定的公网域名，不再受IP变化影响
  web: {
    authDomain: 'https://fumi-service-2025.loca.lt',
  }
};