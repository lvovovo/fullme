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

  console.log('数据表创建完成');

  // 创建索引
  console.log('创建索引...');
  db.run(`CREATE INDEX IF NOT EXISTS idx_rooms_store_status ON rooms(store_id, status)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_feedback_status ON feedback(status)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_feedback_store ON feedback(store_id)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_feedback_created_at ON feedback(created_at)`);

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
    console.log('示例数据已插入:');
    console.log('- 2个门店');
    console.log('- 30个房间 (总店)');
  }
}); 