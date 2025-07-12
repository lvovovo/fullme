-- 微信公众号相关表结构

-- 微信用户权限表
CREATE TABLE IF NOT EXISTS wechat_permissions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  openid TEXT NOT NULL UNIQUE,
  
  -- 微信用户信息
  nickname TEXT,                    -- 微信昵称
  avatar_url TEXT,                  -- 微信头像URL
  gender INTEGER DEFAULT 0,         -- 性别 0-未知 1-男 2-女
  city TEXT,                        -- 城市
  province TEXT,                    -- 省份
  country TEXT,                     -- 国家
  
  -- 申请信息
  store_id INTEGER NOT NULL,
  real_name TEXT NOT NULL,          -- 真实姓名
  phone TEXT NOT NULL,              -- 联系电话
  reason TEXT,                      -- 申请原因
  
  -- 状态信息
  status TEXT DEFAULT 'pending',    -- pending, approved, rejected
  applied_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  approved_at DATETIME,
  approved_by TEXT,                 -- 审核人OpenID
  
  FOREIGN KEY (store_id) REFERENCES stores(id)
);

-- 权限申请记录表（保留历史记录）
CREATE TABLE IF NOT EXISTS permission_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  openid TEXT NOT NULL,
  
  -- 微信用户信息
  nickname TEXT,
  avatar_url TEXT,
  
  -- 申请信息
  store_id INTEGER NOT NULL,
  real_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  reason TEXT,
  
  -- 处理信息
  status TEXT DEFAULT 'pending',
  request_time DATETIME DEFAULT CURRENT_TIMESTAMP,
  process_time DATETIME,
  processor_openid TEXT,
  process_note TEXT,
  
  FOREIGN KEY (store_id) REFERENCES stores(id)
);

-- 反馈处理日志表（扩展支持微信用户信息）
CREATE TABLE IF NOT EXISTS feedback_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  feedback_id INTEGER NOT NULL,
  action TEXT NOT NULL,
  
  -- 操作人信息
  operator_openid TEXT,
  operator_name TEXT,              -- 操作人真实姓名
  operator_nickname TEXT,          -- 操作人微信昵称
  
  notes TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  
  FOREIGN KEY (feedback_id) REFERENCES feedback(id)
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_wechat_permissions_openid ON wechat_permissions(openid);
CREATE INDEX IF NOT EXISTS idx_wechat_permissions_store ON wechat_permissions(store_id);
CREATE INDEX IF NOT EXISTS idx_wechat_permissions_status ON wechat_permissions(status);
CREATE INDEX IF NOT EXISTS idx_permission_requests_openid ON permission_requests(openid);
CREATE INDEX IF NOT EXISTS idx_permission_requests_status ON permission_requests(status);
CREATE INDEX IF NOT EXISTS idx_feedback_logs_feedback ON feedback_logs(feedback_id);
CREATE INDEX IF NOT EXISTS idx_feedback_logs_operator ON feedback_logs(operator_openid); 