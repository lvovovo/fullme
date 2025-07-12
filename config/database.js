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
    } else {
      console.log(`数据库配置: SQLite (${dbPath})`);
      // 启用外键约束
      db.run("PRAGMA foreign_keys = ON");
    }
  });
}

// 统一的查询接口
const query = async (sql, params = []) => {
  return new Promise((resolve, reject) => {
    if (DB_TYPE === 'mysql') {
      db.execute(sql, params)
        .then(([rows]) => resolve(rows))
        .catch(reject);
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

module.exports = {
  db,
  query,
  transaction,
  DB_TYPE
}; 