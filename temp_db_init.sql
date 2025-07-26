
-- 微信用户管理系统数据库初始化脚本
-- 执行时间: 2025-07-08T11:07:59.553Z

-- 创建微信用户管理表
CREATE TABLE IF NOT EXISTS wechat_users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  openid TEXT NOT NULL UNIQUE,
  nickname TEXT,
  avatar_url TEXT,
  real_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  role TEXT DEFAULT 'user',
  status TEXT DEFAULT 'active',
  store_permissions TEXT DEFAULT '[]',
  receive_notifications BOOLEAN DEFAULT 1,
  notification_types TEXT DEFAULT '["feedback", "status_change"]',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  last_login_at DATETIME
);

-- 创建微信用户操作日志表
CREATE TABLE IF NOT EXISTS wechat_user_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  openid TEXT NOT NULL,
  action TEXT NOT NULL,
  details TEXT,
  operator_openid TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 创建消息发送记录表
CREATE TABLE IF NOT EXISTS wechat_message_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  template_id TEXT,
  recipient_openid TEXT NOT NULL,
  message_type TEXT NOT NULL,
  message_data TEXT,
  send_status TEXT DEFAULT 'pending',
  error_message TEXT,
  sent_at DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 插入默认超级管理员用户
INSERT OR IGNORE INTO wechat_users (
  openid, real_name, phone, role, status, store_permissions,
  notification_types, created_at
) VALUES 
(
  'opN8Q5wPFuAQeuqaPfykeMxhiGCo', 
  '许勋翔', 
  '13800138001', 
  'super_admin', 
  'active',
  '[{"store_id": 1, "role": "admin"}, {"store_id": 2, "role": "admin"}]',
  '["feedback", "status_change", "system"]',
  CURRENT_TIMESTAMP
),
(
  'opN8Q5_BzQt-7Muy-jtsUjpd-JSc', 
  '罗维', 
  '13800138002', 
  'admin', 
  'active',
  '[{"store_id": 1, "role": "admin"}]',
  '["feedback", "status_change"]',
  CURRENT_TIMESTAMP
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_wechat_users_openid ON wechat_users(openid);
CREATE INDEX IF NOT EXISTS idx_wechat_users_status ON wechat_users(status);
CREATE INDEX IF NOT EXISTS idx_wechat_users_role ON wechat_users(role);
CREATE INDEX IF NOT EXISTS idx_wechat_user_logs_openid ON wechat_user_logs(openid);
CREATE INDEX IF NOT EXISTS idx_wechat_message_logs_openid ON wechat_message_logs(recipient_openid);

-- 创建触发器：更新时间戳
CREATE TRIGGER IF NOT EXISTS update_wechat_users_timestamp 
AFTER UPDATE ON wechat_users
BEGIN
  UPDATE wechat_users SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;

SELECT 'Database initialization completed successfully' as result;
