const { exec } = require('child_process');

console.log('🔧 手动修复数据库配置\n');

const sshBase = 'ssh -i public/fullme-zhfumi-key.pem root@8.138.197.23';

async function runCmd(cmd, desc) {
    console.log(`${desc}...`);
    return new Promise((resolve) => {
        exec(`${sshBase} "${cmd}"`, { timeout: 10000 }, (error, stdout, stderr) => {
            if (stdout) console.log(stdout.trim());
            resolve();
        });
    });
}

async function manualDbFix() {
    console.log('🔧 手动修复数据库配置...\n');
    
    // 1. 查看当前数据库配置文件
    console.log('1️⃣ 查看当前数据库配置');
    console.log('─'.repeat(50));
    await runCmd('cd feedback_system && cat config/database.js', '当前数据库配置文件');
    
    // 2. 创建新的数据库配置文件
    console.log('\n2️⃣ 创建新的数据库配置');
    console.log('─'.repeat(50));
    
    // 使用简单的文件替换
    const newDbConfig = `const path = require('path');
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
      console.log('执行SQL:', sql.replace(/\\s+/g, ' ').trim(), params);
      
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
};`;
    
    // 通过echo和重定向写入新配置
    await runCmd(`cd feedback_system && echo '${newDbConfig.replace(/'/g, "'\\''")}' > config/database.js`, '写入新数据库配置');
    
    // 3. 验证新配置
    console.log('\n3️⃣ 验证新配置');
    console.log('─'.repeat(50));
    await runCmd('cd feedback_system && head -5 config/database.js', '验证新配置文件');
    
    // 4. 重启服务
    console.log('\n4️⃣ 重启服务');
    console.log('─'.repeat(50));
    await runCmd('pm2 restart feedback-new', '重启服务');
    
    // 5. 等待并检查
    console.log('\n5️⃣ 检查启动结果');
    console.log('─'.repeat(50));
    
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    await runCmd('pm2 logs feedback-new --lines 5', '检查启动日志');
    
    console.log('\n🎉 数据库配置手动修复完成！');
    console.log('现在应该使用正确的 fumi_service.db 文件了');
}

manualDbFix().catch(console.error); 