-- 月度任务管理系统增强 - SQLite兼容版本
-- 执行时间: 2025-01-08

-- ========================================
-- 1. 增强现有 luopan_monthly_targets 表
-- ========================================

-- 新增字段到月度任务表
ALTER TABLE luopan_monthly_targets ADD COLUMN rp_value DECIMAL(10,2) DEFAULT 0;
ALTER TABLE luopan_monthly_targets ADD COLUMN confidence_score DECIMAL(5,2) DEFAULT 0;
ALTER TABLE luopan_monthly_targets ADD COLUMN calculation_method VARCHAR(50) DEFAULT 'manual';
ALTER TABLE luopan_monthly_targets ADD COLUMN base_month VARCHAR(7) NULL;
ALTER TABLE luopan_monthly_targets ADD COLUMN seasonal_factor DECIMAL(5,3) DEFAULT 1.000;
ALTER TABLE luopan_monthly_targets ADD COLUMN room_adjustment DECIMAL(5,3) DEFAULT 1.000;

-- ========================================
-- 2. 创建季节性系数配置表
-- ========================================

CREATE TABLE IF NOT EXISTS luopan_seasonal_factors (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  region VARCHAR(50) DEFAULT 'default',
  month INTEGER NOT NULL,
  factor DECIMAL(5,3) NOT NULL DEFAULT 1.000,
  description VARCHAR(200) NULL,
  is_active INTEGER DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 创建唯一索引
CREATE UNIQUE INDEX IF NOT EXISTS idx_seasonal_factors_region_month ON luopan_seasonal_factors(region, month);

-- 初始化默认季节性系数
INSERT OR REPLACE INTO luopan_seasonal_factors (region, month, factor, description) VALUES
('default', 1, 1.30, '春节旺季'),
('default', 2, 1.20, '春节延续'),
('default', 3, 0.70, '淡季'),
('default', 4, 0.80, '淡季'),
('default', 5, 0.90, '回暖期'),
('default', 6, 1.00, '平季'),
('default', 7, 1.10, '暑期旺季'),
('default', 8, 1.10, '暑期旺季'),
('default', 9, 1.00, '平季'),
('default', 10, 1.00, '平季'),
('default', 11, 1.10, '年末商务旺季'),
('default', 12, 1.20, '年末节庆');

-- ========================================
-- 3. 创建RP基准值管理表
-- ========================================

CREATE TABLE IF NOT EXISTS luopan_rp_benchmarks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  hotel_category VARCHAR(50) DEFAULT 'standard',
  min_rp DECIMAL(10,2) NOT NULL DEFAULT 100.00,
  max_rp DECIMAL(10,2) NOT NULL DEFAULT 400.00,
  optimal_rp_min DECIMAL(10,2) NOT NULL DEFAULT 200.00,
  optimal_rp_max DECIMAL(10,2) NOT NULL DEFAULT 300.00,
  description VARCHAR(200) NULL,
  is_active INTEGER DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 创建唯一索引
CREATE UNIQUE INDEX IF NOT EXISTS idx_rp_benchmarks_category ON luopan_rp_benchmarks(hotel_category);

-- 初始化默认RP基准值
INSERT OR REPLACE INTO luopan_rp_benchmarks (hotel_category, min_rp, max_rp, optimal_rp_min, optimal_rp_max, description) VALUES
('standard', 150.00, 350.00, 200.00, 300.00, '标准酒店RP基准'),
('premium', 200.00, 450.00, 275.00, 375.00, '高档酒店RP基准'),
('budget', 100.00, 250.00, 150.00, 200.00, '经济型酒店RP基准');

-- ========================================
-- 4. 创建批量操作记录表
-- ========================================

CREATE TABLE IF NOT EXISTS luopan_batch_operations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  operation_type VARCHAR(50) NOT NULL,
  operation_params TEXT NULL,
  base_month VARCHAR(7) NULL,
  target_months TEXT NULL,
  hotel_scope TEXT NULL,
  total_count INTEGER DEFAULT 0,
  success_count INTEGER DEFAULT 0,
  failed_count INTEGER DEFAULT 0,
  warning_count INTEGER DEFAULT 0,
  operation_status VARCHAR(20) DEFAULT 'pending',
  progress_percent DECIMAL(5,2) DEFAULT 0.00,
  error_details TEXT NULL,
  result_summary TEXT NULL,
  created_by VARCHAR(100) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  started_at TIMESTAMP NULL,
  completed_at TIMESTAMP NULL
);

-- ========================================
-- 5. 创建批量操作详细记录表
-- ========================================

CREATE TABLE IF NOT EXISTS luopan_batch_operation_details (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  batch_id INTEGER NOT NULL,
  hotel_id VARCHAR(20) NOT NULL,
  month VARCHAR(7) NOT NULL,
  operation_action VARCHAR(20) NOT NULL,
  old_target_amount DECIMAL(12,2) NULL,
  new_target_amount DECIMAL(12,2) NULL,
  old_rp_value DECIMAL(10,2) NULL,
  new_rp_value DECIMAL(10,2) NULL,
  seasonal_factor DECIMAL(5,3) NULL,
  room_adjustment DECIMAL(5,3) NULL,
  confidence_score DECIMAL(5,2) NULL,
  status VARCHAR(20) DEFAULT 'success',
  warning_message TEXT NULL,
  error_message TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (batch_id) REFERENCES luopan_batch_operations(id)
);

-- ========================================
-- 6. 创建系统配置表
-- ========================================

CREATE TABLE IF NOT EXISTS luopan_system_configs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  config_key VARCHAR(100) NOT NULL,
  config_value TEXT NOT NULL,
  config_type VARCHAR(20) DEFAULT 'string',
  description VARCHAR(500) NULL,
  category VARCHAR(50) DEFAULT 'general',
  is_active INTEGER DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 创建唯一索引
CREATE UNIQUE INDEX IF NOT EXISTS idx_system_configs_key ON luopan_system_configs(config_key);

-- 初始化系统配置
INSERT OR REPLACE INTO luopan_system_configs (config_key, config_value, config_type, description, category) VALUES
('rp_calculation.default_challenge_factor', '1.1', 'number', '默认挑战系数', 'batch_backfill'),
('rp_calculation.min_confidence_threshold', '60', 'number', '最低置信度阈值', 'batch_backfill'),
('rp_calculation.enable_historical_validation', 'true', 'boolean', '启用历史数据验证', 'batch_backfill'),
('rp_calculation.enable_room_adjustment', 'true', 'boolean', '启用房间量调整', 'batch_backfill'),
('rp_calculation.default_total_rooms', '100', 'number', '默认房间数', 'batch_backfill'),
('batch_operation.max_concurrent_operations', '3', 'number', '最大并发操作数', 'system'),
('batch_operation.progress_update_interval', '100', 'number', '进度更新间隔', 'system');

-- ========================================
-- 7. 添加索引优化查询性能
-- ========================================

-- 月度任务表索引
CREATE INDEX IF NOT EXISTS idx_monthly_targets_hotel_month ON luopan_monthly_targets(hotel_id, year, month);
CREATE INDEX IF NOT EXISTS idx_monthly_targets_rp_value ON luopan_monthly_targets(rp_value);
CREATE INDEX IF NOT EXISTS idx_monthly_targets_method ON luopan_monthly_targets(calculation_method);

-- 批量操作表索引
CREATE INDEX IF NOT EXISTS idx_batch_operations_status ON luopan_batch_operations(operation_status);
CREATE INDEX IF NOT EXISTS idx_batch_operations_type_date ON luopan_batch_operations(operation_type, created_at);

-- 批量操作详情表索引
CREATE INDEX IF NOT EXISTS idx_batch_details_batch_hotel ON luopan_batch_operation_details(batch_id, hotel_id);
CREATE INDEX IF NOT EXISTS idx_batch_details_hotel_month ON luopan_batch_operation_details(hotel_id, month);

-- 系统配置表索引
CREATE INDEX IF NOT EXISTS idx_system_configs_category ON luopan_system_configs(category, is_active);

-- ========================================
-- 8. 更新现有记录的默认值
-- ========================================

UPDATE luopan_monthly_targets 
SET 
  calculation_method = 'manual',
  seasonal_factor = 1.000,
  room_adjustment = 1.000,
  confidence_score = 50.0
WHERE calculation_method IS NULL OR calculation_method = '';