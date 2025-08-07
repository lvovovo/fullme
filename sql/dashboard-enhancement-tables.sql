-- 首页仪表板增强功能数据库表结构
-- 创建日期: 2025-08-07

-- 月度目标表
CREATE TABLE IF NOT EXISTS monthly_targets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  hotel_id VARCHAR(50) NOT NULL,
  target_month VARCHAR(7) NOT NULL, -- YYYY-MM格式
  target_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(hotel_id, target_month)
);

-- 创建索引提高查询性能
CREATE INDEX IF NOT EXISTS idx_monthly_targets_hotel_month 
ON monthly_targets(hotel_id, target_month);

CREATE INDEX IF NOT EXISTS idx_monthly_targets_month 
ON monthly_targets(target_month);

-- 搜索记录表（用于搜索行为分析和优化）
CREATE TABLE IF NOT EXISTS search_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  search_query VARCHAR(255) NOT NULL,
  search_type VARCHAR(50), -- 搜索类型：companies, feedback, stores, hotels等
  result_count INTEGER DEFAULT 0,
  search_time DATETIME DEFAULT CURRENT_TIMESTAMP,
  user_ip VARCHAR(45),
  execution_time_ms INTEGER DEFAULT 0 -- 搜索执行时间（毫秒）
);

-- 创建搜索日志索引
CREATE INDEX IF NOT EXISTS idx_search_logs_query 
ON search_logs(search_query);

CREATE INDEX IF NOT EXISTS idx_search_logs_time 
ON search_logs(search_time);

CREATE INDEX IF NOT EXISTS idx_search_logs_type 
ON search_logs(search_type);

-- 插入一些示例月度目标数据
INSERT OR IGNORE INTO monthly_targets (hotel_id, target_month, target_amount) VALUES
('cngdzhfmjw', '2025-08', 180000.00),
('cngdfsfmgj', '2025-08', 150000.00),
('cngdzhfmay', '2025-08', 170000.00),
('cngdzqfmxh', '2025-08', 200000.00),
('cngdzhashz', '2025-08', 160000.00),
('cngdzhbthf', '2025-08', 140000.00),
('cngdzhhywb', '2025-08', 120000.00),
('cngdzhfmwk', '2025-08', 100000.00);

-- 插入7月份的目标数据用于历史对比
INSERT OR IGNORE INTO monthly_targets (hotel_id, target_month, target_amount) VALUES
('cngdzhfmjw', '2025-07', 175000.00),
('cngdfsfmgj', '2025-07', 145000.00),
('cngdzhfmay', '2025-07', 165000.00),
('cngdzqfmxh', '2025-07', 195000.00),
('cngdzhashz', '2025-07', 155000.00),
('cngdzhbthf', '2025-07', 135000.00),
('cngdzhhywb', '2025-07', 115000.00),
('cngdzhfmwk', '2025-07', 95000.00);