const path = require('path');

// 数据库类型配置（环境变量控制）
const DB_TYPE = process.env.DB_TYPE || 'sqlite';

let db;

if (DB_TYPE === 'mysql') {
  // MySQL配置
  const mysql = require('mysql2/promise');
  
  const mysqlConfig = {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'root',
    database: process.env.DB_NAME || 'fumi-db',
    charset: 'utf8mb4'
  };

  // 创建MySQL连接池
  db = mysql.createPool({
    ...mysqlConfig,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
  });

  console.log(`数据库配置: MySQL (${mysqlConfig.host}:${mysqlConfig.port})`);
} else {
  // SQLite配置
  try {
    const sqlite3 = require('sqlite3').verbose();
    
    const dbPath = path.join(__dirname, '../data/fumi.db');
    
    // 确保data目录存在
    const fs = require('fs');
    const dataDir = path.dirname(dbPath);
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }

    db = new sqlite3.Database(dbPath, (err) => {
      if (err) {
        console.error('SQLite 连接失败:', err);
        // 使用备用的JSON文件存储
        setupJsonFallback();
      } else {
        console.log(`数据库配置: SQLite (${dbPath})`);
        // 启用外键约束
        db.run("PRAGMA foreign_keys = ON");
      }
    });
  } catch (error) {
    console.error('SQLite模块加载失败，使用JSON文件存储:', error.message);
    setupJsonFallback();
  }
}

// JSON文件存储备用方案
function setupJsonFallback() {
  const fs = require('fs');
  const fallbackDbPath = path.join(__dirname, '../data/fallback_db.json');
  
  // 初始化JSON数据库文件
  if (!fs.existsSync(fallbackDbPath)) {
    const initialData = {
      stores: [],
      rooms: [],
      feedback_logs: [],
      users: [{
        id: 1,
        username: 'admin',
        password: '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', // password
        email: 'admin@fumi.com',
        created_at: new Date().toISOString()
      }],
      wechat_permissions: []
    };
    fs.writeFileSync(fallbackDbPath, JSON.stringify(initialData, null, 2));
  }
  
  console.log(`数据库配置: JSON文件存储 (${fallbackDbPath})`);
  
  // 重新定义db对象为JSON操作
  db = {
    isJsonFallback: true,
    dataPath: fallbackDbPath,
    loadData: () => {
      try {
        return JSON.parse(fs.readFileSync(fallbackDbPath, 'utf8'));
      } catch (error) {
        console.error('读取JSON数据库失败:', error);
        return { stores: [], rooms: [], feedback_logs: [], users: [], wechat_permissions: [] };
      }
    },
    saveData: (data) => {
      try {
        fs.writeFileSync(fallbackDbPath, JSON.stringify(data, null, 2));
        return true;
      } catch (error) {
        console.error('保存JSON数据库失败:', error);
        return false;
      }
    }
  };
}

// 统一的查询接口
const query = async (sql, params = []) => {
  return new Promise((resolve, reject) => {
    if (DB_TYPE === 'mysql') {
      db.execute(sql, params)
        .then(([rows]) => resolve(rows))
        .catch(reject);
    } else if (db && db.isJsonFallback) {
      // JSON文件存储的查询处理
      try {
        const data = db.loadData();
        const result = processJsonQuery(sql, params, data);
        resolve(result);
      } catch (error) {
        reject(error);
      }
    } else {
      // SQLite
      if (sql.trim().toUpperCase().startsWith('SELECT')) {
        db.all(sql, params, (err, rows) => {
          if (err) reject(err);
          else resolve(rows);
        });
      } else {
        db.run(sql, params, function(err) {
          if (err) reject(err);
          else resolve({ insertId: this.lastID, affectedRows: this.changes });
        });
      }
    }
  });
};

// 处理JSON查询的简化实现
function processJsonQuery(sql, params, data) {
  const sqlUpper = sql.trim().toUpperCase();
  
  if (sqlUpper.startsWith('SELECT')) {
    // 简单的SELECT查询处理
    if (sqlUpper.includes('FROM STORES')) {
      return data.stores || [];
    } else if (sqlUpper.includes('FROM ROOMS')) {
      return data.rooms || [];
    } else if (sqlUpper.includes('FROM FEEDBACK_LOGS')) {
      return data.feedback_logs || [];
    } else if (sqlUpper.includes('FROM USERS')) {
      return data.users || [];
    } else if (sqlUpper.includes('FROM WECHAT_PERMISSIONS')) {
      return data.wechat_permissions || [];
    }
    return [];
  } else if (sqlUpper.startsWith('INSERT')) {
    // 简单的INSERT处理
    let table = '';
    if (sqlUpper.includes('INTO STORES')) table = 'stores';
    else if (sqlUpper.includes('INTO ROOMS')) table = 'rooms';
    else if (sqlUpper.includes('INTO FEEDBACK_LOGS')) table = 'feedback_logs';
    else if (sqlUpper.includes('INTO USERS')) table = 'users';
    else if (sqlUpper.includes('INTO WECHAT_PERMISSIONS')) table = 'wechat_permissions';
    
    if (table && data[table]) {
      const newId = (data[table].length > 0 ? Math.max(...data[table].map(item => item.id || 0)) : 0) + 1;
      const newItem = { id: newId, created_at: new Date().toISOString() };
      
      // 基本的参数映射（需要根据实际SQL进行调整）
      if (table === 'rooms' && params.length >= 2) {
        newItem.room_number = params[0];
        newItem.store_id = params[1];
        newItem.status = 'available';
      }
      
      data[table].push(newItem);
      db.saveData(data);
      return { insertId: newId, affectedRows: 1 };
    }
  } else if (sqlUpper.startsWith('UPDATE')) {
    // 基本的UPDATE处理
    return { affectedRows: 1 };
  } else if (sqlUpper.startsWith('DELETE')) {
    // 基本的DELETE处理
    return { affectedRows: 1 };
  }
  
  return [];
}

// 事务支持
const transaction = async (callback) => {
  if (DB_TYPE === 'mysql') {
    const connection = await db.getConnection();
    await connection.beginTransaction();
    try {
      const result = await callback(connection);
      await connection.commit();
      connection.release();
      return result;
    } catch (error) {
      await connection.rollback();
      connection.release();
      throw error;
    }
  } else {
    return new Promise((resolve, reject) => {
      db.serialize(() => {
        db.run("BEGIN TRANSACTION");
        try {
          const result = callback();
          db.run("COMMIT", (err) => {
            if (err) reject(err);
            else resolve(result);
          });
        } catch (error) {
          db.run("ROLLBACK");
          reject(error);
        }
      });
    });
  }
};

// 获取数据库连接的函数
const getDatabase = () => {
  return new Promise((resolve, reject) => {
    if (DB_TYPE === 'mysql') {
      resolve(db);
    } else if (db && db.isJsonFallback) {
      resolve(db);
    } else {
      // SQLite
      if (db) {
        resolve(db);
      } else {
        reject(new Error('数据库连接未初始化'));
      }
    }
  });
};

module.exports = {
  db,
  query,
  transaction,
  getDatabase,
  DB_TYPE
}; 