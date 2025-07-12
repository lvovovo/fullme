const fs = require('fs');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();

// 数据库文件路径
const DB_PATH = path.join(__dirname, '..', 'data', 'fumi.db');

// 确保数据目录存在
const dataDir = path.dirname(DB_PATH);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// 创建数据库连接
let db;
try {
  db = new sqlite3.Database(DB_PATH, (err) => {
    if (err) {
      console.error('数据库连接错误:', err.message);
      process.exit(1);
    }
    console.log('数据库连接成功');
    
    // 启用外键约束
    db.run('PRAGMA foreign_keys = ON');
  });
} catch (err) {
  console.error('数据库连接错误:', err.message);
  process.exit(1);
}

// 确保数据库已初始化
function ensureDbInitialized() {
  db.get("SELECT name FROM sqlite_master WHERE type='table' AND name='users'", (err, row) => {
    if (err || !row) {
      console.log('初始化数据库表...');
      initDb();
    }
  });
}

// 初始化数据库
function initDb() {
  // 用户表
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // 门店表
  db.run(`
    CREATE TABLE IF NOT EXISTS stores (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      address TEXT,
      phone TEXT,
      manager TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // 房间表
  db.run(`
    CREATE TABLE IF NOT EXISTS rooms (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      room_number TEXT NOT NULL,
      store_id INTEGER NOT NULL,
      floor TEXT,
      type TEXT,
      status TEXT DEFAULT 'available',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE
    )
  `);

  // 反馈表
  db.run(`
    CREATE TABLE IF NOT EXISTS feedback (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      room_id INTEGER NOT NULL,
      rating INTEGER NOT NULL,
      comment TEXT,
      customer_name TEXT,
      customer_phone TEXT,
      status TEXT DEFAULT 'pending',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE
    )
  `, function(err) {
    if (err) {
      console.error('创建反馈表失败:', err.message);
      return;
    }

    // 添加默认管理员账户
    db.get('SELECT * FROM users WHERE username = ?', ['fumi'], (err, row) => {
      if (err) {
        console.error('查询用户失败:', err.message);
        return;
      }

      if (!row) {
        const bcrypt = require('bcryptjs');
        const hashedPassword = bcrypt.hashSync('luowei', 10);
        
        db.run(`
          INSERT INTO users (username, password, name, role)
          VALUES (?, ?, ?, ?)
        `, ['fumi', hashedPassword, '系统管理员', 'admin'], function(err) {
          if (err) {
            console.error('创建管理员账户失败:', err.message);
            return;
          }
          console.log('创建默认管理员账户已完成');
        });
      }
    });

    // 添加示例数据
    db.get('SELECT COUNT(*) as count FROM stores', (err, row) => {
      if (err) {
        console.error('查询门店数据失败:', err.message);
        return;
      }

      if (row && row.count === 0) {
        // 添加示例门店
        db.run('INSERT INTO stores (name, address, phone, manager) VALUES (?, ?, ?, ?)',
          ['富米酒店-西湖店', '杭州市西湖区文一西路', '0571-88888888', '张经理'],
          function(err) {
            if (err) {
              console.error('添加门店数据失败:', err.message);
              return;
            }
            const store1Id = this.lastID;
            
            // 为第一个门店添加房间
            for (let i = 1; i <= 5; i++) {
              db.run('INSERT INTO rooms (room_number, store_id, floor, type) VALUES (?, ?, ?, ?)',
                [`${i}01`, store1Id, '1', i % 2 === 0 ? '标准间' : '大床房'],
                (err) => {
                  if (err) console.error('添加房间数据失败:', err.message);
                }
              );
            }
          }
        );
        
        db.run('INSERT INTO stores (name, address, phone, manager) VALUES (?, ?, ?, ?)',
          ['富米酒店-滨江店', '杭州市滨江区江南大道', '0571-87654321', '李经理'],
          function(err) {
            if (err) {
              console.error('添加门店数据失败:', err.message);
              return;
            }
            const store2Id = this.lastID;
            
            // 为第二个门店添加房间
            for (let i = 1; i <= 5; i++) {
              db.run('INSERT INTO rooms (room_number, store_id, floor, type) VALUES (?, ?, ?, ?)',
                [`${i}01`, store2Id, '1', i % 2 === 0 ? '标准间' : '豪华套房'],
                (err) => {
                  if (err) console.error('添加房间数据失败:', err.message);
                }
              );
            }
          }
        );
        
        console.log('添加示例数据完成');
      }
    });
  });
}

// 导出数据库和函数
module.exports = {
  db,
  ensureDbInitialized,
  initDb
}; 