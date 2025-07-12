-- 微信权限管理相关表结构
-- 创建时间: 2025-01-28
-- 说明: 支持分门店的微信公众号权限管理

-- 微信用户权限表
CREATE TABLE IF NOT EXISTS wechat_permissions (
  id INT PRIMARY KEY AUTO_INCREMENT,
  openid VARCHAR(100) NOT NULL COMMENT '微信用户OpenID',
  store_id INT NOT NULL COMMENT '门店ID',
  real_name VARCHAR(50) NOT NULL COMMENT '真实姓名',
  phone VARCHAR(20) NOT NULL COMMENT '联系电话',
  status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending' COMMENT '权限状态',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '申请时间',
  approved_at TIMESTAMP NULL COMMENT '审核时间',
  approved_by VARCHAR(100) NULL COMMENT '审核人OpenID',
  
  INDEX idx_openid (openid),
  INDEX idx_store_id (store_id),
  INDEX idx_status (status),
  UNIQUE KEY unique_openid_store (openid, store_id),
  
  FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='微信用户权限表';

-- 权限申请记录表
CREATE TABLE IF NOT EXISTS permission_requests (
  id INT PRIMARY KEY AUTO_INCREMENT,
  openid VARCHAR(100) NOT NULL COMMENT '申请人OpenID',
  store_id INT NOT NULL COMMENT '申请的门店ID',
  real_name VARCHAR(50) NOT NULL COMMENT '申请人真实姓名',
  phone VARCHAR(20) NOT NULL COMMENT '申请人联系电话',
  reason TEXT COMMENT '申请理由',
  status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending' COMMENT '申请状态',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '申请时间',
  processed_at TIMESTAMP NULL COMMENT '处理时间',
  processed_by VARCHAR(100) NULL COMMENT '处理人OpenID',
  remarks TEXT COMMENT '处理备注',
  
  INDEX idx_openid (openid),
  INDEX idx_store_id (store_id),
  INDEX idx_status (status),
  INDEX idx_created_at (created_at),
  
  FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='权限申请记录表';

-- 扩展反馈表，添加处理人相关字段
ALTER TABLE feedback 
ADD COLUMN handler_openid VARCHAR(100) NULL COMMENT '处理人OpenID' AFTER contact,
ADD COLUMN handler_name VARCHAR(50) NULL COMMENT '处理人姓名' AFTER handler_openid,
ADD COLUMN handled_at TIMESTAMP NULL COMMENT '接单时间' AFTER handler_name,
ADD COLUMN completed_at TIMESTAMP NULL COMMENT '完成时间' AFTER handled_at;

-- 修改反馈表状态字段，增加更多状态选项
ALTER TABLE feedback 
MODIFY COLUMN status ENUM('received', 'processing', 'completed', 'closed') DEFAULT 'received' COMMENT '反馈状态';

-- 新增反馈处理日志表
CREATE TABLE IF NOT EXISTS feedback_logs (
  id INT PRIMARY KEY AUTO_INCREMENT,
  feedback_id INT NOT NULL COMMENT '反馈ID',
  openid VARCHAR(100) NOT NULL COMMENT '操作人OpenID',
  operator_name VARCHAR(50) NULL COMMENT '操作人姓名',
  action VARCHAR(50) NOT NULL COMMENT '操作类型',
  old_status VARCHAR(20) NULL COMMENT '原状态',
  new_status VARCHAR(20) NULL COMMENT '新状态',
  remarks TEXT COMMENT '操作备注',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '操作时间',
  
  INDEX idx_feedback_id (feedback_id),
  INDEX idx_openid (openid),
  INDEX idx_action (action),
  INDEX idx_created_at (created_at),
  
  FOREIGN KEY (feedback_id) REFERENCES feedback(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='反馈处理日志表';

-- 插入默认的超级管理员权限（基于环境变量中的OpenID）
-- 这部分将在初始化脚本中处理 