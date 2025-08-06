/**
 * 罗盘酒店管理系统 - 数据表初始化脚本
 * 基于主项目统一数据库配置
 */

const { query } = require('../config/database');

console.log('开始初始化罗盘系统数据表...');

async function initLuopanTables() {
  try {
    console.log('创建罗盘酒店数据表...');

    // 1. 罗盘酒店基础信息表
    await query(`
      CREATE TABLE IF NOT EXISTS luopan_hotels (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        hotel_id TEXT NOT NULL UNIQUE,
        hotel_name TEXT NOT NULL,
        total_rooms INTEGER NOT NULL,
        status TEXT DEFAULT 'active',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 2. 罗盘房间出租统计数据表
    await query(`
      CREATE TABLE IF NOT EXISTS luopan_room_stats (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        hotel_id TEXT NOT NULL,
        date DATE NOT NULL,
        total_rooms INTEGER NOT NULL,
        rent_rooms INTEGER NOT NULL,
        occupancy_rate REAL NOT NULL,
        raw_api_data TEXT,
        sync_time DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (hotel_id) REFERENCES luopan_hotels(hotel_id),
        UNIQUE(hotel_id, date)
      )
    `);

    // 3. 罗盘收入统计数据表
    await query(`
      CREATE TABLE IF NOT EXISTS luopan_revenue_stats (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        hotel_id TEXT NOT NULL,
        date DATE NOT NULL,
        total_revenue REAL NOT NULL,
        raw_api_data TEXT,
        sync_time DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (hotel_id) REFERENCES luopan_hotels(hotel_id),
        UNIQUE(hotel_id, date)
      )
    `);

    // 4. 罗盘数据同步日志表
    await query(`
      CREATE TABLE IF NOT EXISTS luopan_sync_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        sync_id TEXT,
        sync_date DATE NOT NULL,
        sync_type TEXT NOT NULL,
        hotel_id TEXT,
        status TEXT NOT NULL,
        total_hotels INTEGER,
        success_count INTEGER,
        error_count INTEGER,
        error_details TEXT,
        start_time DATETIME,
        end_time DATETIME,
        duration_ms INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 5. 罗盘月营收统计表
    await query(`
      CREATE TABLE IF NOT EXISTS luopan_monthly_revenue_stats (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        hotel_id TEXT NOT NULL,
        year INTEGER NOT NULL,
        month INTEGER NOT NULL,
        total_revenue REAL NOT NULL DEFAULT 0,
        day_count INTEGER NOT NULL DEFAULT 0,
        average_daily_revenue REAL NOT NULL DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (hotel_id) REFERENCES luopan_hotels(hotel_id),
        UNIQUE(hotel_id, year, month)
      )
    `);

    // 6. 罗盘定时任务执行日志表
    await query(`
      CREATE TABLE IF NOT EXISTS luopan_schedule_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        task_name TEXT NOT NULL,
        status TEXT NOT NULL,
        details TEXT,
        executed_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 7. 罗盘月任务额设定表
    await query(`
      CREATE TABLE IF NOT EXISTS luopan_monthly_targets (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        hotel_id TEXT NOT NULL,
        month TEXT NOT NULL,
        target_amount REAL NOT NULL,
        created_by TEXT DEFAULT 'system',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        notes TEXT,
        FOREIGN KEY (hotel_id) REFERENCES luopan_hotels(hotel_id),
        UNIQUE(hotel_id, month)
      )
    `);

    // 8. 罗盘月任务额历史记录表
    await query(`
      CREATE TABLE IF NOT EXISTS luopan_monthly_targets_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        hotel_id TEXT NOT NULL,
        month TEXT NOT NULL,
        old_target_amount REAL,
        new_target_amount REAL NOT NULL,
        changed_by TEXT DEFAULT 'system',
        changed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        change_reason TEXT,
        FOREIGN KEY (hotel_id) REFERENCES luopan_hotels(hotel_id)
      )
    `);

    // 9. 罗盘系统配置表
    await query(`
      CREATE TABLE IF NOT EXISTS luopan_system_config (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        config_key TEXT NOT NULL UNIQUE,
        config_value TEXT,
        description TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    console.log('创建罗盘系统索引...');

    // 创建索引
    await query(`CREATE INDEX IF NOT EXISTS idx_luopan_hotels_hotel_id ON luopan_hotels(hotel_id)`);
    await query(`CREATE INDEX IF NOT EXISTS idx_luopan_hotels_status ON luopan_hotels(status)`);
    await query(`CREATE INDEX IF NOT EXISTS idx_luopan_room_stats_hotel_date ON luopan_room_stats(hotel_id, date)`);
    await query(`CREATE INDEX IF NOT EXISTS idx_luopan_revenue_stats_hotel_date ON luopan_revenue_stats(hotel_id, date)`);
    await query(`CREATE INDEX IF NOT EXISTS idx_luopan_sync_logs_date ON luopan_sync_logs(sync_date)`);
    await query(`CREATE INDEX IF NOT EXISTS idx_luopan_sync_logs_status ON luopan_sync_logs(status)`);
    await query(`CREATE INDEX IF NOT EXISTS idx_luopan_monthly_targets_hotel_month ON luopan_monthly_targets(hotel_id, month)`);
    await query(`CREATE INDEX IF NOT EXISTS idx_luopan_monthly_targets_month ON luopan_monthly_targets(month)`);
    await query(`CREATE INDEX IF NOT EXISTS idx_luopan_monthly_revenue_stats_hotel_year_month ON luopan_monthly_revenue_stats(hotel_id, year, month)`);

    console.log('插入罗盘酒店基础数据...');

    // 插入正确的罗盘酒店数据（使用实际的hotel_id）
    const luopanHotels = [
      ['cngdzhhywb', '珠海拱北海印店', 40],
      ['cngdfsfmgj', '港珠澳未来城', 88],
      ['cngdzhfmjw', '鹏瑞.珠澳湾', 86],
      ['cngdzhbthf', '华发商都店', 111],
      ['cngdzhashz', '中山.悦珑湾店', 51],
      ['cngdzhfmwk', '鹏瑞.高层店', 41],
      ['cngdzhfmay', '肇庆星岛湖景酒店', 27],
      ['cngdzqfmxh', '肇庆星湖一方店', 88]
    ];

    for (const hotel of luopanHotels) {
      try {
        await query(
          `INSERT OR REPLACE INTO luopan_hotels (hotel_id, hotel_name, total_rooms) VALUES (?, ?, ?)`,
          hotel
        );
        console.log(`✓ 罗盘酒店 ${hotel[1]} 数据插入成功`);
      } catch (err) {
        console.error(`✗ 插入罗盘酒店 ${hotel[1]} 失败:`, err.message);
      }
    }

    console.log('插入罗盘系统配置...');

    // 插入罗盘系统配置
    const luopanConfigs = [
      ['sync_interval', '3600', '数据同步间隔(秒)'],
      ['last_sync_time', '', '最后同步时间'],
      ['api_timeout', '30000', 'API请求超时时间(毫秒)'],
      ['max_retry_count', '3', '最大重试次数'],
      ['data_retention_days', '365', '数据保留天数']
    ];

    for (const config of luopanConfigs) {
      try {
        await query(
          `INSERT OR REPLACE INTO luopan_system_config (config_key, config_value, description) VALUES (?, ?, ?)`,
          config
        );
        console.log(`✓ 罗盘系统配置 ${config[0]} 插入成功`);
      } catch (err) {
        console.error(`✗ 插入罗盘系统配置 ${config[0]} 失败:`, err.message);
      }
    }

    console.log('✅ 罗盘酒店管理系统数据表初始化完成！');
    console.log('');
    console.log('已创建的罗盘系统表:');
    console.log('- luopan_hotels (8家酒店)');
    console.log('- luopan_room_stats (房间统计)');
    console.log('- luopan_revenue_stats (收入统计)');
    console.log('- luopan_sync_logs (同步日志)');
    console.log('- luopan_monthly_revenue_stats (月度统计)');
    console.log('- luopan_schedule_logs (定时任务日志)');
    console.log('- luopan_monthly_targets (月任务额)');
    console.log('- luopan_monthly_targets_history (任务额历史)');
    console.log('- luopan_system_config (系统配置)');

    return true;

  } catch (error) {
    console.error('❌ 罗盘系统数据表初始化失败:', error.message);
    throw error;
  }
}

// 如果直接运行此脚本
if (require.main === module) {
  initLuopanTables()
    .then(() => {
      console.log('✅ 罗盘系统初始化成功完成');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ 罗盘系统初始化失败:', error.message);
      process.exit(1);
    });
}

module.exports = { initLuopanTables };