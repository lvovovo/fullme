-- 月度任务管理系统增强 - 数据库结构调整脚本
-- 执行时间: 2025-01-08
-- 功能: 增加RP计算、批量操作支持、季节性配置等功能

-- ========================================
-- 1. 增强现有 luopan_monthly_targets 表
-- ========================================

-- 新增字段到月度任务表
ALTER TABLE luopan_monthly_targets ADD COLUMN rp_value DECIMAL(10,2) DEFAULT 0 COMMENT 'RP值(任务额/天数/房间量)';
ALTER TABLE luopan_monthly_targets ADD COLUMN confidence_score DECIMAL(5,2) DEFAULT 0 COMMENT '置信度评分(0-100)';
ALTER TABLE luopan_monthly_targets ADD COLUMN calculation_method VARCHAR(50) DEFAULT 'manual' COMMENT '计算方法(manual/seasonal/historical/mixed)';
ALTER TABLE luopan_monthly_targets ADD COLUMN base_month VARCHAR(7) NULL COMMENT '基准月份(YYYY-MM)';
ALTER TABLE luopan_monthly_targets ADD COLUMN seasonal_factor DECIMAL(5,3) DEFAULT 1.000 COMMENT '季节性系数';
ALTER TABLE luopan_monthly_targets ADD COLUMN room_adjustment DECIMAL(5,3) DEFAULT 1.000 COMMENT '房间量调整系数';

-- ========================================
-- 2. 创建季节性系数配置表
-- ========================================

CREATE TABLE IF NOT EXISTS luopan_seasonal_factors (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  region VARCHAR(50) DEFAULT 'default' COMMENT '地区标识',
  month INTEGER NOT NULL COMMENT '月份(1-12)',
  factor DECIMAL(5,3) NOT NULL DEFAULT 1.000 COMMENT '季节性系数',
  description VARCHAR(200) NULL COMMENT '描述',
  is_active INTEGER DEFAULT 1 COMMENT '是否启用(0/1)',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(region, month)
);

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
  hotel_category VARCHAR(50) DEFAULT 'standard' COMMENT '酒店类别',
  min_rp DECIMAL(10,2) NOT NULL DEFAULT 100.00 COMMENT 'RP最小值',
  max_rp DECIMAL(10,2) NOT NULL DEFAULT 400.00 COMMENT 'RP最大值',
  optimal_rp_min DECIMAL(10,2) NOT NULL DEFAULT 200.00 COMMENT 'RP最优范围最小值',
  optimal_rp_max DECIMAL(10,2) NOT NULL DEFAULT 300.00 COMMENT 'RP最优范围最大值',
  description VARCHAR(200) NULL COMMENT '描述',
  is_active INTEGER DEFAULT 1 COMMENT '是否启用',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(hotel_category)
);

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
  operation_type VARCHAR(50) NOT NULL COMMENT '操作类型(batch_backfill/batch_update/batch_delete)',
  operation_params TEXT NULL COMMENT '操作参数JSON',
  base_month VARCHAR(7) NULL COMMENT '基准月份',
  target_months TEXT NULL COMMENT '目标月份列表JSON',
  hotel_scope TEXT NULL COMMENT '酒店范围JSON',
  total_count INTEGER DEFAULT 0 COMMENT '总数量',
  success_count INTEGER DEFAULT 0 COMMENT '成功数量',
  failed_count INTEGER DEFAULT 0 COMMENT '失败数量',
  warning_count INTEGER DEFAULT 0 COMMENT '警告数量',
  operation_status VARCHAR(20) DEFAULT 'pending' COMMENT '状态(pending/processing/completed/failed/cancelled)',
  progress_percent DECIMAL(5,2) DEFAULT 0.00 COMMENT '进度百分比',
  error_details TEXT NULL COMMENT '错误详情JSON',
  result_summary TEXT NULL COMMENT '结果摘要JSON',
  created_by VARCHAR(100) NULL COMMENT '操作人',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  started_at TIMESTAMP NULL COMMENT '开始时间',
  completed_at TIMESTAMP NULL COMMENT '完成时间'
);

-- ========================================
-- 5. 创建批量操作详细记录表
-- ========================================

CREATE TABLE IF NOT EXISTS luopan_batch_operation_details (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  batch_id INTEGER NOT NULL COMMENT '批量操作ID',
  hotel_id VARCHAR(20) NOT NULL COMMENT '酒店ID',
  month VARCHAR(7) NOT NULL COMMENT '月份YYYY-MM',
  operation_action VARCHAR(20) NOT NULL COMMENT '动作(create/update/skip)',
  old_target_amount DECIMAL(12,2) NULL COMMENT '原任务额',
  new_target_amount DECIMAL(12,2) NULL COMMENT '新任务额',
  old_rp_value DECIMAL(10,2) NULL COMMENT '原RP值',
  new_rp_value DECIMAL(10,2) NULL COMMENT '新RP值',
  seasonal_factor DECIMAL(5,3) NULL COMMENT '使用的季节系数',
  room_adjustment DECIMAL(5,3) NULL COMMENT '房间调整系数',
  confidence_score DECIMAL(5,2) NULL COMMENT '置信度',
  status VARCHAR(20) DEFAULT 'success' COMMENT '状态(success/failed/warning)',
  warning_message TEXT NULL COMMENT '警告信息',
  error_message TEXT NULL COMMENT '错误信息',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (batch_id) REFERENCES luopan_batch_operations(id)
);

-- ========================================
-- 6. 创建系统配置表(用于存储算法参数)
-- ========================================

CREATE TABLE IF NOT EXISTS luopan_system_configs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  config_key VARCHAR(100) NOT NULL COMMENT '配置键',
  config_value TEXT NOT NULL COMMENT '配置值',
  config_type VARCHAR(20) DEFAULT 'string' COMMENT '数据类型(string/number/json/boolean)',
  description VARCHAR(500) NULL COMMENT '描述',
  category VARCHAR(50) DEFAULT 'general' COMMENT '分类',
  is_active INTEGER DEFAULT 1 COMMENT '是否启用',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(config_key)
);

-- 初始化系统配置
INSERT OR REPLACE INTO luopan_system_configs (config_key, config_value, config_type, description, category) VALUES
('rp_calculation.default_challenge_factor', '1.1', 'number', '默认挑战系数', 'batch_backfill'),
('rp_calculation.min_confidence_threshold', '60', 'number', '最低置信度阈值', 'batch_backfill'),
('rp_calculation.enable_historical_validation', 'true', 'boolean', '启用历史数据验证', 'batch_backfill'),
('rp_calculation.enable_room_adjustment', 'true', 'boolean', '启用房间量调整', 'batch_backfill'),
('rp_calculation.default_total_rooms', '100', 'number', '默认房间数(当无法获取实际数据时)', 'batch_backfill'),
('batch_operation.max_concurrent_operations', '3', 'number', '最大并发操作数', 'system'),
('batch_operation.progress_update_interval', '100', 'number', '进度更新间隔(毫秒)', 'system');

-- ========================================
-- 7. 添加索引优化查询性能
-- ========================================

-- 月度任务表索引
CREATE INDEX IF NOT EXISTS idx_monthly_targets_hotel_month ON luopan_monthly_targets(hotel_id, year, month);
CREATE INDEX IF NOT EXISTS idx_monthly_targets_rp_value ON luopan_monthly_targets(rp_value);
CREATE INDEX IF NOT EXISTS idx_monthly_targets_method ON luopan_monthly_targets(calculation_method);

-- 季节因子表索引
CREATE INDEX IF NOT EXISTS idx_seasonal_factors_region_month ON luopan_seasonal_factors(region, month);

-- 批量操作表索引
CREATE INDEX IF NOT EXISTS idx_batch_operations_status ON luopan_batch_operations(operation_status);
CREATE INDEX IF NOT EXISTS idx_batch_operations_type_date ON luopan_batch_operations(operation_type, created_at);

-- 批量操作详情表索引
CREATE INDEX IF NOT EXISTS idx_batch_details_batch_hotel ON luopan_batch_operation_details(batch_id, hotel_id);
CREATE INDEX IF NOT EXISTS idx_batch_details_hotel_month ON luopan_batch_operation_details(hotel_id, month);

-- 系统配置表索引
CREATE INDEX IF NOT EXISTS idx_system_configs_category ON luopan_system_configs(category, is_active);

-- ========================================
-- 8. 创建视图简化常用查询
-- ========================================

-- 月度任务完整信息视图
CREATE VIEW IF NOT EXISTS v_monthly_targets_complete AS
SELECT 
  mt.id,
  mt.hotel_id,
  h.hotel_name,
  mt.year,
  mt.month,
  printf('%04d-%02d', mt.year, mt.month) as month_str,
  mt.target_amount,
  mt.rp_value,
  mt.confidence_score,
  mt.calculation_method,
  mt.base_month,
  mt.seasonal_factor,
  mt.room_adjustment,
  mt.description as notes,
  h.total_rooms,
  h.hotel_status,
  rb.min_rp,
  rb.max_rp,
  rb.optimal_rp_min,
  rb.optimal_rp_max,
  CASE 
    WHEN mt.rp_value = 0 THEN 'not_calculated'
    WHEN mt.rp_value < rb.min_rp THEN 'too_low'
    WHEN mt.rp_value > rb.max_rp THEN 'too_high'
    WHEN mt.rp_value >= rb.optimal_rp_min AND mt.rp_value <= rb.optimal_rp_max THEN 'optimal'
    ELSE 'good'
  END as rp_status,
  mt.created_at,
  mt.updated_at
FROM luopan_monthly_targets mt
LEFT JOIN luopan_hotels h ON mt.hotel_id = h.hotel_id
LEFT JOIN luopan_rp_benchmarks rb ON rb.hotel_category = COALESCE(h.hotel_category, 'standard')
WHERE rb.is_active = 1;

-- RP分析汇总视图
CREATE VIEW IF NOT EXISTS v_rp_analysis_summary AS
SELECT 
  printf('%04d-%02d', mt.year, mt.month) as month_str,
  COUNT(*) as total_hotels,
  COUNT(CASE WHEN mt.rp_value > 0 THEN 1 END) as calculated_count,
  AVG(CASE WHEN mt.rp_value > 0 THEN mt.rp_value END) as avg_rp,
  MIN(CASE WHEN mt.rp_value > 0 THEN mt.rp_value END) as min_rp,
  MAX(mt.rp_value) as max_rp,
  COUNT(CASE WHEN mt.rp_value >= rb.optimal_rp_min AND mt.rp_value <= rb.optimal_rp_max THEN 1 END) as optimal_count,
  COUNT(CASE WHEN mt.rp_value > 0 AND (mt.rp_value < rb.min_rp OR mt.rp_value > rb.max_rp) THEN 1 END) as warning_count,
  SUM(mt.target_amount) as total_target_amount
FROM luopan_monthly_targets mt
LEFT JOIN luopan_hotels h ON mt.hotel_id = h.hotel_id
LEFT JOIN luopan_rp_benchmarks rb ON rb.hotel_category = COALESCE(h.hotel_category, 'standard')
WHERE rb.is_active = 1
GROUP BY mt.year, mt.month;

-- ========================================
-- 9. 数据完整性检查和清理
-- ========================================

-- 清理可能的重复数据
DELETE FROM luopan_monthly_targets 
WHERE id NOT IN (
  SELECT MIN(id) 
  FROM luopan_monthly_targets 
  GROUP BY hotel_id, year, month
);

-- 更新现有记录的默认值
UPDATE luopan_monthly_targets 
SET 
  calculation_method = 'manual',
  seasonal_factor = 1.000,
  room_adjustment = 1.000,
  confidence_score = 50.0
WHERE calculation_method IS NULL OR calculation_method = '';

-- ========================================
-- 10. 验证脚本执行结果
-- ========================================

-- 检查新增字段
SELECT 
  'luopan_monthly_targets' as table_name,
  COUNT(*) as record_count,
  COUNT(CASE WHEN rp_value IS NOT NULL THEN 1 END) as with_rp_count
FROM luopan_monthly_targets;

-- 检查新表创建情况
SELECT 
  name as table_name,
  'created' as status
FROM sqlite_master 
WHERE type = 'table' 
  AND name IN (
    'luopan_seasonal_factors',
    'luopan_rp_benchmarks', 
    'luopan_batch_operations',
    'luopan_batch_operation_details',
    'luopan_system_configs'
  );

-- 检查配置数据
SELECT 
  'luopan_seasonal_factors' as table_name,
  COUNT(*) as record_count
FROM luopan_seasonal_factors
UNION ALL
SELECT 
  'luopan_rp_benchmarks' as table_name,
  COUNT(*) as record_count  
FROM luopan_rp_benchmarks
UNION ALL
SELECT 
  'luopan_system_configs' as table_name,
  COUNT(*) as record_count
FROM luopan_system_configs;

-- 完成提示
SELECT 'Database enhancement completed successfully!' as message;