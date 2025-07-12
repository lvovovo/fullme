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
});

// 等待所有操作完成后关闭数据库
db.close((err) => {
  if (err) {
    console.error('关闭数据库失败:', err);
  } else {
    console.log('数据库初始化完成！');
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
  }
}); 