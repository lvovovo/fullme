-- 创建定时任务日志表
CREATE TABLE IF NOT EXISTS schedule_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    task_name VARCHAR(50) NOT NULL,
    status VARCHAR(20) NOT NULL, -- success, error, running
    details TEXT, -- JSON格式的详细信息
    executed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 创建月营收统计表 (如果不存在)
CREATE TABLE IF NOT EXISTS monthly_revenue_stats (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    hotel_id VARCHAR(50) NOT NULL,
    year INTEGER NOT NULL,
    month INTEGER NOT NULL,
    total_revenue DECIMAL(15,2) DEFAULT 0,
    day_count INTEGER DEFAULT 0,
    average_daily_revenue DECIMAL(10,2) DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(hotel_id, year, month)
);

-- 创建索引以优化查询性能
CREATE INDEX IF NOT EXISTS idx_schedule_logs_task_name ON schedule_logs(task_name);
CREATE INDEX IF NOT EXISTS idx_schedule_logs_executed_at ON schedule_logs(executed_at);
CREATE INDEX IF NOT EXISTS idx_monthly_revenue_stats_hotel_year_month ON monthly_revenue_stats(hotel_id, year, month);

-- 插入测试数据
INSERT OR IGNORE INTO schedule_logs (task_name, status, details, executed_at) 
VALUES ('test_init', 'success', '{"message": "定时任务表初始化成功"}', datetime('now'));

-- 显示创建结果
SELECT 'schedule_logs表创建完成' as message;
SELECT 'monthly_revenue_stats表创建完成' as message;