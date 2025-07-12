/**
 * 微信权限管理数据库初始化脚本
 * 用于创建微信权限相关的数据库表结构
 */

const sqlite3 = require('sqlite3').verbose();
const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');

// 数据库配置
const DB_TYPE = process.env.DB_TYPE || 'sqlite';
const dbPath = path.join(__dirname, '../data/fumi.db');

const dbConfig = {
  type: DB_TYPE,
  sqlite: {
    path: dbPath
  },
  mysql: {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'fumi_service'
  }
};

// SQL语句
const createTablesSQL = {
  // 微信用户权限表
  wechat_permissions: `
    CREATE TABLE IF NOT EXISTS wechat_permissions (
      id INTEGER PRIMARY KEY AUTO_INCREMENT,
      openid VARCHAR(100) NOT NULL,
      store_id INTEGER NOT NULL,
      status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      approved_at TIMESTAMP NULL,
      approved_by VARCHAR(100) NULL,
      INDEX idx_openid (openid),
      INDEX idx_store_id (store_id),
      INDEX idx_status (status),
      UNIQUE KEY unique_openid_store (openid, store_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='微信用户权限表';
  `,

  // 权限申请记录表
  permission_requests: `
    CREATE TABLE IF NOT EXISTS permission_requests (
      id INTEGER PRIMARY KEY AUTO_INCREMENT,
      openid VARCHAR(100) NOT NULL,
      store_id INTEGER NOT NULL,
      real_name VARCHAR(50) NOT NULL,
      phone VARCHAR(20) NOT NULL,
      reason TEXT,
      status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      processed_at TIMESTAMP NULL,
      processed_by VARCHAR(100) NULL,
      remarks TEXT NULL,
      INDEX idx_openid (openid),
      INDEX idx_store_id (store_id),
      INDEX idx_status (status),
      INDEX idx_created_at (created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='权限申请记录表';
  `,

  // 反馈操作日志表
  feedback_logs: `
    CREATE TABLE IF NOT EXISTS feedback_logs (
      id INTEGER PRIMARY KEY AUTO_INCREMENT,
      feedback_id INTEGER NOT NULL,
      operator_openid VARCHAR(100) NOT NULL,
      operator_name VARCHAR(50) NOT NULL,
      action VARCHAR(50) NOT NULL,
      from_status VARCHAR(20) NULL,
      to_status VARCHAR(20) NULL,
      remarks TEXT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_feedback_id (feedback_id),
      INDEX idx_operator_openid (operator_openid),
      INDEX idx_action (action),
      INDEX idx_created_at (created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='反馈操作日志表';
  `
};

// SQLite版本的SQL（去掉MySQL特有语法）
const createTablesSQLite = {
  wechat_permissions: `
    CREATE TABLE IF NOT EXISTS wechat_permissions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      openid TEXT NOT NULL,
      store_id INTEGER NOT NULL,
      status TEXT DEFAULT 'pending' CHECK(status IN ('pending', 'approved', 'rejected')),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      approved_at DATETIME NULL,
      approved_by TEXT NULL,
      UNIQUE(openid, store_id)
    );
  `,

  permission_requests: `
    CREATE TABLE IF NOT EXISTS permission_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      openid TEXT NOT NULL,
      store_id INTEGER NOT NULL,
      real_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      reason TEXT,
      status TEXT DEFAULT 'pending' CHECK(status IN ('pending', 'approved', 'rejected')),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      processed_at DATETIME NULL,
      processed_by TEXT NULL,
      remarks TEXT NULL
    );
  `,

  feedback_logs: `
    CREATE TABLE IF NOT EXISTS feedback_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      feedback_id INTEGER NOT NULL,
      operator_openid TEXT NOT NULL,
      operator_name TEXT NOT NULL,
      action TEXT NOT NULL,
      from_status TEXT NULL,
      to_status TEXT NULL,
      remarks TEXT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `
};

// 扩展现有表的SQL
const alterTablesSQL = {
  // 给feedback表添加新字段
  feedback_handler: `
    ALTER TABLE feedback 
    ADD COLUMN handler_openid TEXT NULL,
    ADD COLUMN handler_name TEXT NULL,
    ADD COLUMN handled_at DATETIME NULL;
  `,

  // 修改feedback表的status字段（SQLite需要重建表）
  feedback_status_update: `
    -- 这个在SQLite中需要特殊处理，暂时跳过
    -- ALTER TABLE feedback MODIFY COLUMN status ENUM('received', 'processing', 'completed', 'closed');
  `
};

/**
 * SQLite数据库初始化
 */
async function initSQLite() {
  return new Promise((resolve, reject) => {
    console.log('初始化SQLite数据库...');
    
    // 确保数据库目录存在
    const dbDir = path.dirname(dbConfig.sqlite.path);
    if (!fs.existsSync(dbDir)) {
      fs.mkdirSync(dbDir, { recursive: true });
    }

    const db = new sqlite3.Database(dbConfig.sqlite.path, (err) => {
      if (err) {
        console.error('连接SQLite数据库失败:', err);
        reject(err);
        return;
      }
      console.log('✓ 已连接到SQLite数据库');
    });

    // 执行建表语句
    const tables = Object.keys(createTablesSQLite);
    let completedCount = 0;

    tables.forEach((tableName, index) => {
      const sql = createTablesSQLite[tableName];
      db.run(sql, (err) => {
        if (err) {
          console.error(`创建表 ${tableName} 失败:`, err);
          reject(err);
          return;
        }
        console.log(`✓ 表 ${tableName} 创建/更新成功`);
        
        completedCount++;
        if (completedCount === tables.length) {
          // 尝试添加新字段（可能会失败，忽略错误）
          db.run(alterTablesSQL.feedback_handler, (err) => {
            if (err && !err.message.includes('duplicate column')) {
              console.log('注意: 扩展feedback表字段失败，可能字段已存在');
            } else {
              console.log('✓ feedback表字段扩展成功');
            }
            
            db.close((err) => {
              if (err) {
                console.error('关闭数据库连接失败:', err);
                reject(err);
              } else {
                console.log('✓ SQLite数据库初始化完成');
                resolve();
              }
            });
          });
        }
      });
    });
  });
}

/**
 * MySQL数据库初始化
 */
async function initMySQL() {
  console.log('初始化MySQL数据库...');
  
  try {
    const connection = await mysql.createConnection(dbConfig.mysql);
    console.log('✓ 已连接到MySQL数据库');

    // 执行建表语句
    const tables = Object.keys(createTablesSQL);
    
    for (const tableName of tables) {
      const sql = createTablesSQL[tableName];
      try {
        await connection.execute(sql);
        console.log(`✓ 表 ${tableName} 创建/更新成功`);
      } catch (err) {
        console.error(`创建表 ${tableName} 失败:`, err);
        throw err;
      }
    }

    // 尝试扩展现有表
    try {
      await connection.execute(alterTablesSQL.feedback_handler);
      console.log('✓ feedback表字段扩展成功');
    } catch (err) {
      if (!err.message.includes('Duplicate column')) {
        console.log('注意: 扩展feedback表字段失败，可能字段已存在');
      }
    }

    await connection.end();
    console.log('✓ MySQL数据库初始化完成');
  } catch (err) {
    console.error('MySQL数据库初始化失败:', err);
    throw err;
  }
}

/**
 * 创建索引（提升查询性能）
 */
async function createIndexes() {
  console.log('创建数据库索引...');
  
  const indexes = {
    sqlite: [
      'CREATE INDEX IF NOT EXISTS idx_wp_openid ON wechat_permissions(openid);',
      'CREATE INDEX IF NOT EXISTS idx_wp_store_id ON wechat_permissions(store_id);',
      'CREATE INDEX IF NOT EXISTS idx_pr_openid ON permission_requests(openid);',
      'CREATE INDEX IF NOT EXISTS idx_pr_status ON permission_requests(status);',
      'CREATE INDEX IF NOT EXISTS idx_fl_feedback_id ON feedback_logs(feedback_id);',
      'CREATE INDEX IF NOT EXISTS idx_fl_operator ON feedback_logs(operator_openid);'
    ],
    mysql: [
      // MySQL的索引在建表时已经定义
    ]
  };

  if (dbConfig.type === 'sqlite') {
    return new Promise((resolve, reject) => {
      const db = new sqlite3.Database(dbConfig.sqlite.path);
      let completedCount = 0;
      const totalIndexes = indexes.sqlite.length;

      if (totalIndexes === 0) {
        resolve();
        return;
      }

      indexes.sqlite.forEach(sql => {
        db.run(sql, (err) => {
          if (err) {
            console.error('创建索引失败:', err);
          }
          completedCount++;
          if (completedCount === totalIndexes) {
            db.close();
            console.log('✓ SQLite索引创建完成');
            resolve();
          }
        });
      });
    });
  }
  
  console.log('✓ 索引创建完成');
}

/**
 * 验证数据库结构
 */
async function validateDatabase() {
  console.log('验证数据库结构...');
  
  if (dbConfig.type === 'sqlite') {
    return new Promise((resolve, reject) => {
      const db = new sqlite3.Database(dbConfig.sqlite.path);
      
      db.get("SELECT name FROM sqlite_master WHERE type='table' AND name='wechat_permissions'", (err, row) => {
        if (err) {
          reject(err);
          return;
        }
        
        if (row) {
          console.log('✓ 微信权限表验证成功');
          resolve();
        } else {
          reject(new Error('微信权限表不存在'));
        }
        
        db.close();
      });
    });
  } else {
    const connection = await mysql.createConnection(dbConfig.mysql);
    const [rows] = await connection.execute("SHOW TABLES LIKE 'wechat_permissions'");
    
    if (rows.length > 0) {
      console.log('✓ 微信权限表验证成功');
    } else {
      throw new Error('微信权限表不存在');
    }
    
    await connection.end();
  }
}

/**
 * 主初始化函数
 */
async function initDatabase() {
  try {
    console.log('='.repeat(50));
    console.log('开始初始化微信权限管理数据库');
    console.log('='.repeat(50));
    console.log(`数据库类型: ${dbConfig.type}`);
    
    if (dbConfig.type === 'sqlite') {
      console.log(`数据库路径: ${dbConfig.sqlite.path}`);
      await initSQLite();
    } else if (dbConfig.type === 'mysql') {
      console.log(`数据库地址: ${dbConfig.mysql.host}:${dbConfig.mysql.port}`);
      await initMySQL();
    } else {
      throw new Error(`不支持的数据库类型: ${dbConfig.type}`);
    }

    await createIndexes();
    await validateDatabase();
    
    console.log('='.repeat(50));
    console.log('✅ 微信权限管理数据库初始化完成！');
    console.log('='.repeat(50));
    console.log('可用的表:');
    console.log('- wechat_permissions (微信用户权限表)');
    console.log('- permission_requests (权限申请记录表)');
    console.log('- feedback_logs (反馈操作日志表)');
    console.log('='.repeat(50));
    
  } catch (error) {
    console.error('='.repeat(50));
    console.error('❌ 数据库初始化失败!');
    console.error('='.repeat(50));
    console.error('错误信息:', error.message);
    console.error('='.repeat(50));
    process.exit(1);
  }
}

// 如果直接运行此脚本
if (require.main === module) {
  // 加载环境变量
  require('dotenv').config();
  initDatabase();
}

module.exports = {
  initDatabase,
  initSQLite,
  initMySQL,
  createIndexes,
  validateDatabase
}; 