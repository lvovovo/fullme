module.exports = {
  apps : [{
    name   : "app",
    script : "./app.js",
    watch: true,
    ignore_watch: ["node_modules", "logs", "public"],
    env: {
      "NODE_ENV": "development",
    },
    env_production: {
      "NODE_ENV": "production",
      "PORT": 3000,
      "DB_TYPE": "sqlite",
      "SESSION_SECRET": "your-production-session-secret-change-me",
      // ===============================================================
      // == 微信公众号配置
      // ===============================================================
      
      // --- 基础配置 ---
      WECHAT_APP_ID: "wx87977770524c8d03",
      WECHAT_APP_SECRET: "70d73693489452131628943278c02fa8",
      WECHAT_TOKEN: "zhhyzs582",
      WECHAT_ENCODING_AES_KEY: "C0IvbOaNK22lshQ1vOpxXnbeJZdCP00W1KEjDc4ziog",
      
      // --- 功能开关 ---
      WECHAT_NOTIFICATION_ENABLED: "true",

      // --- 模板ID ---
      WECHAT_TEMPLATE_NEW_FEEDBACK: "wBArlOcFWkvvdgYJVZworyFy4tylnLEyKfOBKjjNS1Q",
      
      // --- 通知接收者 ---
      WECHAT_ADMIN_OPENIDS: "opN8Q5wPFuAQeuqaPfykeMxhiGCo",
      
      // --- 服务器地址 ---
      BASE_URL: "http://8.138.197.23:3000"
    }
  }]
} 