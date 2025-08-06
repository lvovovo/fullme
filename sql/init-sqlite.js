const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');
const path = require('path');
const fs = require('fs');

console.log('开始初始化SQLite数据库...');

// 确保data目录存在
const dataDir = path.join(__dirname, '../data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
  console.log('创建data目录');
}

// 创建数据库
const dbPath = path.join(dataDir, 'fumi.db');
const db = new sqlite3.Database(dbPath);

console.log(`数据库文件: ${dbPath}`);

// 启用外键约束
db.run("PRAGMA foreign_keys = ON");

console.log('创建数据表...');

// 序列化执行数据库操作
db.serialize(() => {
  // 创建用户表
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      email TEXT,
      role TEXT DEFAULT 'staff',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // 创建门店表
  db.run(`
    CREATE TABLE IF NOT EXISTS stores (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      address TEXT,
      contact TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // 创建房间表
  db.run(`
    CREATE TABLE IF NOT EXISTS rooms (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      store_id INTEGER NOT NULL,
      room_number TEXT NOT NULL,
      qr_code_data TEXT,
      status TEXT DEFAULT 'available',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE,
      UNIQUE(store_id, room_number)
    )
  `);

  // 创建反馈表
  db.run(`
    CREATE TABLE IF NOT EXISTS feedback (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      room_id INTEGER NOT NULL,
      store_id INTEGER NOT NULL,
      content TEXT NOT NULL,
      contact TEXT,
      image_path TEXT,
      status TEXT DEFAULT 'received',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE,
      FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE
    )
  `);

  // 创建二维码表
  db.run(`
    CREATE TABLE IF NOT EXISTS qr_codes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      qr_code TEXT UNIQUE NOT NULL,
      room_id INTEGER NOT NULL,
      store_id INTEGER NOT NULL,
      status TEXT DEFAULT 'active',
      expires_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE,
      FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE
    )
  `);

  // 创建公司表 (财务模块)
  db.run(`
    CREATE TABLE IF NOT EXISTS companies (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      registered_capital DECIMAL(15,2) DEFAULT 0.00,
      balance DECIMAL(15,2) DEFAULT 0.00,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // 创建股东表 (财务模块)
  db.run(`
    CREATE TABLE IF NOT EXISTS shareholders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      company_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      percentage DECIMAL(5,2) NOT NULL,
      paid_capital DECIMAL(15,2) DEFAULT 0.00,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
    )
  `);

  // 创建交易表 (财务模块)
  db.run(`
    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      transaction_type TEXT NOT NULL CHECK (transaction_type IN ('intercompany', 'payable', 'capital')),
      from_id INTEGER,
      to_id INTEGER,
      shareholder_id INTEGER,
      amount DECIMAL(15,2) NOT NULL,
      description TEXT,
      transaction_date DATE NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (from_id) REFERENCES companies(id) ON DELETE SET NULL,
      FOREIGN KEY (to_id) REFERENCES companies(id) ON DELETE SET NULL,
      FOREIGN KEY (shareholder_id) REFERENCES shareholders(id) ON DELETE SET NULL
    )
  `);

  // ========================================
  // 罗盘酒店管理系统数据表
  // ========================================
  
  // 罗盘酒店基础信息表
  db.run(`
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

  // 罗盘房间出租统计数据表
  db.run(`
    CREATE TABLE IF NOT EXISTS luopan_room_stats (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      hotel_id TEXT NOT NULL,
      date DATE NOT NULL,
      total_rooms INTEGER NOT NULL,
      rent_rooms INTEGER NOT NULL,
      occupancy_rate REAL NOT NULL,
      raw_api_data TEXT, -- 存储原始API返回的JSON数据
      sync_time DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (hotel_id) REFERENCES luopan_hotels(hotel_id),
      UNIQUE(hotel_id, date)
    )
  `);

  // 罗盘收入统计数据表
  db.run(`
    CREATE TABLE IF NOT EXISTS luopan_revenue_stats (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      hotel_id TEXT NOT NULL,
      date DATE NOT NULL,
      total_revenue REAL NOT NULL,
      raw_api_data TEXT, -- 存储原始API返回的JSON数据
      sync_time DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (hotel_id) REFERENCES luopan_hotels(hotel_id),
      UNIQUE(hotel_id, date)
    )
  `);

  // 罗盘数据同步日志表
  db.run(`
    CREATE TABLE IF NOT EXISTS luopan_sync_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sync_id TEXT,
      sync_date DATE NOT NULL,
      sync_type TEXT NOT NULL, -- 'room_stats', 'revenue_stats', 'full'
      hotel_id TEXT,
      status TEXT NOT NULL, -- 'success', 'error', 'partial'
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

  // 罗盘月营收统计表
  db.run(`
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

  // 罗盘定时任务执行日志表
  db.run(`
    CREATE TABLE IF NOT EXISTS luopan_schedule_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      task_name TEXT NOT NULL,
      status TEXT NOT NULL,
      details TEXT,
      executed_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // 罗盘月任务额设定表
  db.run(`
    CREATE TABLE IF NOT EXISTS luopan_monthly_targets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      hotel_id TEXT NOT NULL,
      month TEXT NOT NULL, -- 格式: YYYY-MM
      target_amount REAL NOT NULL, -- 月任务额
      created_by TEXT DEFAULT 'system', -- 创建人
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      notes TEXT, -- 备注
      FOREIGN KEY (hotel_id) REFERENCES luopan_hotels(hotel_id),
      UNIQUE(hotel_id, month)
    )
  `);

  // 罗盘月任务额历史记录表
  db.run(`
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

  // 罗盘系统配置表
  db.run(`
    CREATE TABLE IF NOT EXISTS luopan_system_config (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      config_key TEXT NOT NULL UNIQUE,
      config_value TEXT,
      description TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // 数据库版本信息表
  db.run(`
    CREATE TABLE IF NOT EXISTS db_version (
      version TEXT PRIMARY KEY,
      description TEXT,
      applied_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  console.log('数据表创建完成');

  // 创建索引
  console.log('创建索引...');
  // 客房服务模块索引
  db.run(`CREATE INDEX IF NOT EXISTS idx_rooms_store_status ON rooms(store_id, status)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_feedback_status ON feedback(status)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_feedback_store ON feedback(store_id)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_feedback_created_at ON feedback(created_at)`);

  // 二维码表索引
  db.run(`CREATE INDEX IF NOT EXISTS idx_qr_codes_room ON qr_codes(room_id)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_qr_codes_status ON qr_codes(status)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_qr_codes_store ON qr_codes(store_id)`);
  
  // 财务模块索引
  db.run(`CREATE INDEX IF NOT EXISTS idx_companies_name ON companies(name)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_shareholders_company ON shareholders(company_id)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_transactions_type ON transactions(transaction_type)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(transaction_date)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_transactions_from ON transactions(from_id)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_transactions_to ON transactions(to_id)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_transactions_shareholder ON transactions(shareholder_id)`);

  // 罗盘系统索引
  db.run(`CREATE INDEX IF NOT EXISTS idx_luopan_hotels_hotel_id ON luopan_hotels(hotel_id)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_luopan_hotels_status ON luopan_hotels(status)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_luopan_room_stats_hotel_date ON luopan_room_stats(hotel_id, date)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_luopan_revenue_stats_hotel_date ON luopan_revenue_stats(hotel_id, date)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_luopan_sync_logs_date ON luopan_sync_logs(sync_date)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_luopan_sync_logs_status ON luopan_sync_logs(status)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_luopan_monthly_targets_hotel_month ON luopan_monthly_targets(hotel_id, month)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_luopan_monthly_targets_month ON luopan_monthly_targets(month)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_luopan_monthly_revenue_stats_hotel_year_month ON luopan_monthly_revenue_stats(hotel_id, year, month)`);

  // 插入管理员用户
  console.log('创建管理员用户...');
  const adminPassword = bcrypt.hashSync('123456', 10);
  
  db.run(
    `INSERT OR IGNORE INTO users (username, password, email, role) VALUES (?, ?, ?, ?)`,
    ['admin', adminPassword, 'admin@fumi.com', 'admin'],
    function(err) {
      if (err) {
        console.error('创建管理员用户失败:', err);
      } else {
        console.log('管理员用户创建成功');
      }
    }
  );

  // 插入示例数据
  console.log('插入示例数据...');
  
  db.run(
    `INSERT OR IGNORE INTO stores (name, address, contact) VALUES (?, ?, ?)`,
    ['富米酒店总店', '北京市朝阳区三里屯街道', '010-12345678'],
    function(err) {
      if (err) {
        console.error('插入门店数据失败:', err);
      } else if (this.lastID) {
        console.log('门店数据插入成功, ID:', this.lastID);
        
        // 插入示例房间
        const storeId = this.lastID;
        for (let floor = 1; floor <= 3; floor++) {
          for (let room = 1; room <= 10; room++) {
            const roomNumber = `${floor}0${room.toString().padStart(2, '0')}`;
            db.run(
              `INSERT OR IGNORE INTO rooms (store_id, room_number, status) VALUES (?, ?, ?)`,
              [storeId, roomNumber, 'available'],
              function(err) {
                if (err) {
                  console.error(`插入房间 ${roomNumber} 失败:`, err);
                }
              }
            );
          }
        }
      }
    }
  );

  db.run(
    `INSERT OR IGNORE INTO stores (name, address, contact) VALUES (?, ?, ?)`,
    ['富米酒店分店', '北京市海淀区中关村大街', '010-87654321'],
    function(err) {
      if (err) {
        console.error('插入门店数据失败:', err);
      }
    }
  );

  // 插入财务模块示例数据
  console.log('插入财务模块示例数据...');
  
  // 插入示例公司
  const companies = [
    { name: '富米科技有限公司', registered_capital: 1000000, balance: 500000 },
    { name: '富米酒店管理有限公司', registered_capital: 2000000, balance: 800000 },
    { name: '富米投资有限公司', registered_capital: 5000000, balance: 3000000 }
  ];
  
  companies.forEach((company, index) => {
    db.run(
      `INSERT OR IGNORE INTO companies (name, registered_capital, balance) VALUES (?, ?, ?)`,
      [company.name, company.registered_capital, company.balance],
      function(err) {
        if (err) {
          console.error(`插入公司 ${company.name} 失败:`, err);
        } else if (this.lastID) {
          console.log(`公司 ${company.name} 插入成功, ID:`, this.lastID);
          
          // 为第一个公司添加股东
          if (index === 0) {
            const companyId = this.lastID;
            const shareholders = [
              { name: '张三', percentage: 60, paid_capital: 600000 },
              { name: '李四', percentage: 40, paid_capital: 400000 }
            ];
            
            shareholders.forEach(shareholder => {
              db.run(
                `INSERT OR IGNORE INTO shareholders (company_id, name, percentage, paid_capital) VALUES (?, ?, ?, ?)`,
                [companyId, shareholder.name, shareholder.percentage, shareholder.paid_capital],
                function(err) {
                  if (err) {
                    console.error(`插入股东 ${shareholder.name} 失败:`, err);
                  } else {
                    console.log(`股东 ${shareholder.name} 插入成功`);
                  }
                }
              );
            });
          }
          
          // 为第二个公司添加股东
          if (index === 1) {
            const companyId = this.lastID;
            const shareholders = [
              { name: '王五', percentage: 51, paid_capital: 1020000 },
              { name: '赵六', percentage: 49, paid_capital: 980000 }
            ];
            
            shareholders.forEach(shareholder => {
              db.run(
                `INSERT OR IGNORE INTO shareholders (company_id, name, percentage, paid_capital) VALUES (?, ?, ?, ?)`,
                [companyId, shareholder.name, shareholder.percentage, shareholder.paid_capital],
                function(err) {
                  if (err) {
                    console.error(`插入股东 ${shareholder.name} 失败:`, err);
                  }
                }
              );
            });
          }
        }
      }
    );
  });

  // 插入罗盘酒店数据
  console.log('插入罗盘酒店数据...');
  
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

  luopanHotels.forEach(hotel => {
    db.run(
      `INSERT OR REPLACE INTO luopan_hotels (hotel_id, hotel_name, total_rooms) VALUES (?, ?, ?)`,
      hotel,
      function(err) {
        if (err) {
          console.error(`插入罗盘酒店 ${hotel[1]} 失败:`, err);
        } else {
          console.log(`罗盘酒店 ${hotel[1]} 数据插入成功`);
        }
      }
    );
  });

  // 插入罗盘系统配置
  console.log('插入罗盘系统配置...');
  
  const luopanConfigs = [
    ['sync_interval', '3600', '数据同步间隔(秒)'],
    ['last_sync_time', '', '最后同步时间'],
    ['api_timeout', '30000', 'API请求超时时间(毫秒)'],
    ['max_retry_count', '3', '最大重试次数'],
    ['data_retention_days', '365', '数据保留天数']
  ];

  luopanConfigs.forEach(config => {
    db.run(
      `INSERT OR REPLACE INTO luopan_system_config (config_key, config_value, description) VALUES (?, ?, ?)`,
      config,
      function(err) {
        if (err) {
          console.error(`插入罗盘系统配置 ${config[0]} 失败:`, err);
        } else {
          console.log(`罗盘系统配置 ${config[0]} 插入成功`);
        }
      }
    );
  });

  // 插入数据库版本信息
  db.run(
    `INSERT OR REPLACE INTO db_version (version, description) VALUES (?, ?)`,
    ['2.0.0', '统一数据库 - 集成罗盘酒店管理系统'],
    function(err) {
      if (err) {
        console.error('插入数据库版本信息失败:', err);
      } else {
        console.log('数据库版本信息插入成功');
      }
    }
  );

  // 创建罗盘月任务额历史记录触发器
  db.run(`
    CREATE TRIGGER IF NOT EXISTS luopan_monthly_targets_update_trigger
    AFTER UPDATE ON luopan_monthly_targets
    FOR EACH ROW
    BEGIN
      INSERT INTO luopan_monthly_targets_history (
        hotel_id, 
        month, 
        old_target_amount, 
        new_target_amount, 
        changed_by, 
        change_reason
      ) VALUES (
        NEW.hotel_id,
        NEW.month,
        OLD.target_amount,
        NEW.target_amount,
        'system',
        '任务额更新'
      );
      
      UPDATE luopan_monthly_targets 
      SET updated_at = CURRENT_TIMESTAMP 
      WHERE id = NEW.id;
    END;
  `, function(err) {
    if (err) {
      console.error('创建罗盘月任务额更新触发器失败:', err);
    } else {
      console.log('罗盘月任务额更新触发器创建成功');
    }
  });
});

// 等待所有操作完成后关闭数据库
setTimeout(() => {
  db.close((err) => {
    if (err) {
      console.error('关闭数据库失败:', err);
    } else {
      console.log('统一数据库初始化完成！');
      console.log('默认管理员账户:');
      console.log('用户名: admin');
      console.log('密码: 123456');
      console.log('');
      console.log('客房服务模块示例数据:');
      console.log('- 2个门店');
      console.log('- 30个房间 (总店)');
      console.log('');
      console.log('财务模块示例数据:');
      console.log('- 3家公司');
      console.log('- 4个股东');
      console.log('- 完整的股权结构');
      console.log('');
      console.log('罗盘酒店管理系统数据:');
      console.log('- 8家罗盘酒店');
      console.log('- 完整的数据同步架构');
      console.log('- 月任务额管理系统');
      console.log('- 统计数据分析功能');
    }
  });
}, 2000); // 等待2秒确保所有异步操作完成 