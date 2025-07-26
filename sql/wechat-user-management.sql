-- 微信用户管理系统数据库表
-- 创建时间: 2025-07-08
-- 说明: 管理可接收微信公众号消息的用户

-- 微信用户管理表
CREATE TABLE IF NOT EXISTS wechat_users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,

  -- 微信基础信息
  openid TEXT NOT NULL UNIQUE,
  nickname TEXT,
  avatar_url TEXT,

  -- 用户基本信息
  real_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,

  -- 权限和状态
  role TEXT DEFAULT 'user',  -- user, admin, super_admin
  status TEXT DEFAULT 'active',  -- active, inactive, banned

  -- 门店权限 (JSON格式存储多门店权限)
  store_permissions TEXT DEFAULT '[]',

  -- 消息接收设置
  receive_notifications BOOLEAN DEFAULT 1,
  notification_types TEXT DEFAULT '["feedback", "status_change"]',

  -- 时间戳
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  last_login_at DATETIME
);

-- 微信用户操作日志表
CREATE TABLE IF NOT EXISTS wechat_user_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  openid TEXT NOT NULL,
  action TEXT NOT NULL,  -- create, update, delete, login, permission_change
  details TEXT,  -- JSON格式存储操作详情
  operator_openid TEXT,  -- 操作人OpenID
  ip_address TEXT,
  user_agent TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_user_id (user_id),
  INDEX idx_openid (openid),
  INDEX idx_action (action),
  INDEX idx_created_at (created_at),
  
  FOREIGN KEY (user_id) REFERENCES wechat_users(id) ON DELETE CASCADE
);

-- 门店信息表 (如果不存在则创建)
CREATE TABLE IF NOT EXISTS stores (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  address TEXT,
  phone TEXT,
  manager_name TEXT,
  status TEXT DEFAULT 'active',  -- active, inactive
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_status (status),
  INDEX idx_name (name)
);

-- 消息模板表
CREATE TABLE IF NOT EXISTS wechat_message_templates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  template_id TEXT NOT NULL UNIQUE,  -- 微信模板ID
  name TEXT NOT NULL,
  description TEXT,
  template_content TEXT NOT NULL,  -- 模板内容
  message_type TEXT NOT NULL,  -- feedback, status_change, notification
  status TEXT DEFAULT 'active',  -- active, inactive
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_template_id (template_id),
  INDEX idx_message_type (message_type),
  INDEX idx_status (status)
);

-- 消息发送记录表
CREATE TABLE IF NOT EXISTS wechat_message_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  template_id TEXT NOT NULL,
  recipient_openid TEXT NOT NULL,
  message_type TEXT NOT NULL,
  message_data TEXT,  -- JSON格式存储消息数据
  send_status TEXT DEFAULT 'pending',  -- pending, sent, failed
  error_message TEXT,
  sent_at DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_recipient_openid (recipient_openid),
  INDEX idx_message_type (message_type),
  INDEX idx_send_status (send_status),
  INDEX idx_created_at (created_at)
);

-- 初始化默认数据

-- 插入默认门店数据 (如果不存在)
INSERT OR IGNORE INTO stores (id, name, address, status) VALUES 
(1, '鹏瑞店', '珠海市鹏瑞大厦', 'active'),
(2, '商都店', '珠海市商都大厦', 'active');

-- 插入默认超级管理员用户
INSERT OR IGNORE INTO wechat_users (
  openid, 
  real_name, 
  phone, 
  role, 
  status, 
  store_permissions,
  notification_types,
  created_at
) VALUES 
(
  'opN8Q5wPFuAQeuqaPfykeMxhiGCo', 
  '许勋翔', 
  '13800138001', 
  'super_admin', 
  'active',
  '[{"store_id": 1, "role": "admin", "approved_at": "2025-07-08"}, {"store_id": 2, "role": "admin", "approved_at": "2025-07-08"}]',
  '["feedback", "status_change", "system"]',
  CURRENT_TIMESTAMP
),
(
  'opN8Q5_BzQt-7Muy-jtsUjpd-JSc', 
  '罗维', 
  '13800138002', 
  'admin', 
  'active',
  '[{"store_id": 1, "role": "admin", "approved_at": "2025-07-08"}]',
  '["feedback", "status_change"]',
  CURRENT_TIMESTAMP
);

-- 插入默认消息模板
INSERT OR IGNORE INTO wechat_message_templates (
  template_id,
  name,
  description,
  template_content,
  message_type,
  status
) VALUES 
(
  'wBArlOcFWkvvdgYJVZworyFy4tylnLEyKfOBKjjNS1Q',
  '工单状态通知',
  '用于通知工单状态变更',
  '{{first.DATA}}\n工单号：{{keyword1.DATA}}\n状态：{{keyword2.DATA}}\n处理人：{{keyword3.DATA}}\n时间：{{keyword4.DATA}}\n{{remark.DATA}}',
  'status_change',
  'active'
);

-- 创建视图：用户权限概览
CREATE VIEW IF NOT EXISTS v_wechat_user_permissions AS
SELECT 
  u.id,
  u.openid,
  u.real_name,
  u.phone,
  u.role,
  u.status,
  u.receive_notifications,
  u.store_permissions,
  u.created_at,
  u.last_login_at,
  COUNT(CASE WHEN json_extract(sp.value, '$.role') = 'admin' THEN 1 END) as admin_stores_count,
  GROUP_CONCAT(s.name) as store_names
FROM wechat_users u
LEFT JOIN json_each(u.store_permissions) sp ON 1=1
LEFT JOIN stores s ON s.id = CAST(json_extract(sp.value, '$.store_id') AS INTEGER)
WHERE u.status = 'active'
GROUP BY u.id, u.openid, u.real_name, u.phone, u.role, u.status, u.receive_notifications, u.store_permissions, u.created_at, u.last_login_at;

-- 创建触发器：更新时间戳
CREATE TRIGGER IF NOT EXISTS update_wechat_users_timestamp 
AFTER UPDATE ON wechat_users
BEGIN
  UPDATE wechat_users SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;

-- 创建触发器：记录用户操作日志
CREATE TRIGGER IF NOT EXISTS log_wechat_user_changes 
AFTER UPDATE ON wechat_users
BEGIN
  INSERT INTO wechat_user_logs (
    user_id, 
    openid, 
    action, 
    details, 
    created_at
  ) VALUES (
    NEW.id,
    NEW.openid,
    'update',
    json_object(
      'old_status', OLD.status,
      'new_status', NEW.status,
      'old_role', OLD.role,
      'new_role', NEW.role,
      'old_store_permissions', OLD.store_permissions,
      'new_store_permissions', NEW.store_permissions
    ),
    CURRENT_TIMESTAMP
  );
END;
