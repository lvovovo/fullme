const sqlite3 = require('sqlite3').verbose();
const path = require('path');

console.log('开始修复数据库表结构...');

// 连接数据库
const dbPath = path.join(__dirname, 'data', 'fumi.db');
const db = new sqlite3.Database(dbPath);

// 启用外键约束
db.run("PRAGMA foreign_keys = ON");

console.log(`数据库文件: ${dbPath}`);

// 序列化执行数据库操作
db.serialize(() => {
  console.log('检查并创建缺失的表...');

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
  `, function(err) {
    if (err) {
      console.error('创建qr_codes表失败:', err);
    } else {
      console.log('✅ qr_codes表创建成功');
    }
  });

  // 创建微信权限表
  db.run(`
    CREATE TABLE IF NOT EXISTS wechat_permissions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      openid TEXT NOT NULL,
      store_id INTEGER NOT NULL,
      status TEXT DEFAULT 'pending',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      approved_at DATETIME,
      approved_by TEXT,
      FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE,
      UNIQUE(openid, store_id)
    )
  `, function(err) {
    if (err) {
      console.error('创建wechat_permissions表失败:', err);
    } else {
      console.log('✅ wechat_permissions表创建成功');
    }
  });

  // 创建权限申请表
  db.run(`
    CREATE TABLE IF NOT EXISTS permission_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      openid TEXT NOT NULL,
      store_id INTEGER NOT NULL,
      status TEXT DEFAULT 'pending',
      request_reason TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      processed_at DATETIME,
      processed_by TEXT,
      FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE
    )
  `, function(err) {
    if (err) {
      console.error('创建permission_requests表失败:', err);
    } else {
      console.log('✅ permission_requests表创建成功');
    }
  });

  // 创建反馈日志表
  db.run(`
    CREATE TABLE IF NOT EXISTS feedback_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      feedback_id INTEGER NOT NULL,
      action TEXT NOT NULL,
      old_status TEXT,
      new_status TEXT,
      operator_openid TEXT,
      operator_name TEXT,
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (feedback_id) REFERENCES feedback(id) ON DELETE CASCADE
    )
  `, function(err) {
    if (err) {
      console.error('创建feedback_logs表失败:', err);
    } else {
      console.log('✅ feedback_logs表创建成功');
    }
  });

  // 创建索引
  console.log('创建索引...');
  
  // 二维码表索引
  db.run(`CREATE INDEX IF NOT EXISTS idx_qr_codes_room ON qr_codes(room_id)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_qr_codes_status ON qr_codes(status)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_qr_codes_store ON qr_codes(store_id)`);
  
  // 微信权限表索引
  db.run(`CREATE INDEX IF NOT EXISTS idx_wechat_permissions_openid ON wechat_permissions(openid)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_wechat_permissions_store ON wechat_permissions(store_id)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_wechat_permissions_status ON wechat_permissions(status)`);
  
  // 权限申请表索引
  db.run(`CREATE INDEX IF NOT EXISTS idx_permission_requests_openid ON permission_requests(openid)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_permission_requests_store ON permission_requests(store_id)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_permission_requests_status ON permission_requests(status)`);
  
  // 反馈日志表索引
  db.run(`CREATE INDEX IF NOT EXISTS idx_feedback_logs_feedback ON feedback_logs(feedback_id)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_feedback_logs_action ON feedback_logs(action)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_feedback_logs_created_at ON feedback_logs(created_at)`);

  console.log('✅ 索引创建完成');

  // 检查现有房间是否有二维码，如果没有则生成
  db.all("SELECT id, room_number, store_id FROM rooms", [], (err, rooms) => {
    if (err) {
      console.error('查询房间失败:', err);
      return;
    }

    console.log(`发现 ${rooms.length} 个房间，检查二维码状态...`);
    
    rooms.forEach(room => {
      // 检查是否已有二维码
      db.get("SELECT id FROM qr_codes WHERE room_id = ? AND status = 'active'", [room.id], (err, qrCode) => {
        if (err) {
          console.error(`检查房间 ${room.room_number} 二维码失败:`, err);
          return;
        }

        if (!qrCode) {
          // 生成二维码数据
          const { v4: uuidv4 } = require('uuid');
          const qrCodeData = uuidv4();
          
          // 插入二维码记录
          db.run(`
            INSERT INTO qr_codes (qr_code, room_id, store_id, status, created_at, updated_at) 
            VALUES (?, ?, ?, 'active', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
          `, [qrCodeData, room.id, room.store_id], function(err) {
            if (err) {
              console.error(`为房间 ${room.room_number} 创建二维码失败:`, err);
            } else {
              console.log(`✅ 为房间 ${room.room_number} 创建二维码: ${qrCodeData}`);
              
              // 更新房间表的二维码数据
              db.run(`
                UPDATE rooms 
                SET qr_code_data = ?, updated_at = CURRENT_TIMESTAMP 
                WHERE id = ?
              `, [qrCodeData, room.id]);
            }
          });
        }
      });
    });
  });
});

// 等待所有操作完成后关闭数据库
setTimeout(() => {
  db.close((err) => {
    if (err) {
      console.error('关闭数据库失败:', err);
    } else {
      console.log('✅ 数据库修复完成！');
      console.log('');
      console.log('修复内容:');
      console.log('- 创建 qr_codes 表');
      console.log('- 创建 wechat_permissions 表');
      console.log('- 创建 permission_requests 表');
      console.log('- 创建 feedback_logs 表');
      console.log('- 创建相关索引');
      console.log('- 为现有房间生成二维码');
      console.log('');
      console.log('现在可以正常使用反馈功能和二维码生成功能了！');
    }
  });
}, 3000); // 等待3秒确保所有异步操作完成
