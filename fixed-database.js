const path = require('path');
const Database = require('better-sqlite3');

// 数据库配置
const config = {
  development: {
    client: 'sqlite3',
    connection: {
      filename: path.join(__dirname, '../data/fumi_service.db')
    },
    useNullAsDefault: true,
    pool: {
      min: 1,
      max: 1
    }
  },
  production: {
    client: 'sqlite3',
    connection: {
      filename: path.join(__dirname, '../data/fumi_service.db')
    },
    useNullAsDefault: true,
    pool: {
      min: 1,
      max: 1
    }
  }
};

// 数据库实例
const dbPath = path.join(__dirname, '../data/fumi_service.db');
console.log('数据库配置: SQLite (' + dbPath + ')');

const db = new Database(dbPath);

// 设置数据库配置
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// 数据库查询方法
const query = async (sql, params = []) => {
  return new Promise((resolve, reject) => {
    try {
      console.log('执行SQL:', sql.replace(/\s+/g, ' ').trim(), params);
      
      if (sql.trim().toLowerCase().startsWith('select')) {
        const result = db.prepare(sql).all(params);
        resolve(result);
      } else if (sql.trim().toLowerCase().startsWith('insert')) {
        const result = db.prepare(sql).run(params);
        resolve({ insertId: result.lastInsertRowid, changes: result.changes });
      } else {
        const result = db.prepare(sql).run(params);
        resolve({ changes: result.changes });
      }
    } catch (error) {
      console.error('数据库查询错误:', error);
      reject(error);
    }
  });
};

module.exports = {
  config,
  db,
  query
}; 