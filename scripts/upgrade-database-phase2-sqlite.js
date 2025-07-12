// Phase 2 数据库升级脚本 - 适配SQLite
const Database = require('sqlite3').Database;
const path = require('path');

async function upgradeDatabase() {
  console.log('🔧 Phase 2 数据库升级 (SQLite)');
  console.log('=====================================');
  console.log('添加：微信处理人相关字段到feedback表');
  console.log('');

  const dbPath = path.join(__dirname, '../data/fumi.db');
  console.log('📄 数据库路径:', dbPath);

  return new Promise((resolve, reject) => {
    const db = new Database(dbPath, (err) => {
      if (err) {
        console.error('❌ 数据库连接失败:', err.message);
        reject(err);
        return;
      }

      console.log('✅ 数据库连接成功');
      
      // 检查当前表结构
      console.log('');
      console.log('🔍 检查当前feedback表结构...');
      
      db.all("PRAGMA table_info(feedback)", (err, tableInfo) => {
        if (err) {
          console.error('❌ 获取表结构失败:', err.message);
          db.close();
          reject(err);
          return;
        }

        console.log('   现有字段:', tableInfo.map(col => col.name).join(', '));
        
        // 检查是否已经有handler_openid字段
        const hasHandlerOpenid = tableInfo.some(col => col.name === 'handler_openid');
        const hasHandlerName = tableInfo.some(col => col.name === 'handler_name');
        const hasHandledAt = tableInfo.some(col => col.name === 'handled_at');
        const hasCompletedAt = tableInfo.some(col => col.name === 'completed_at');
        
        console.log('');
        console.log('🔍 字段检查结果:');
        console.log('   handler_openid:', hasHandlerOpenid ? '✅ 已存在' : '❌ 缺失');
        console.log('   handler_name:', hasHandlerName ? '✅ 已存在' : '❌ 缺失');
        console.log('   handled_at:', hasHandledAt ? '✅ 已存在' : '❌ 缺失');
        console.log('   completed_at:', hasCompletedAt ? '✅ 已存在' : '❌ 缺失');
        
        let needsUpgrade = false;
        let operations = [];
        
        // 添加缺失的字段
        if (!hasHandlerOpenid) {
          operations.push({
            name: 'handler_openid',
            sql: 'ALTER TABLE feedback ADD COLUMN handler_openid TEXT NULL'
          });
          needsUpgrade = true;
        }
        
        if (!hasHandlerName) {
          operations.push({
            name: 'handler_name',
            sql: 'ALTER TABLE feedback ADD COLUMN handler_name TEXT NULL'
          });
          needsUpgrade = true;
        }
        
        if (!hasHandledAt) {
          operations.push({
            name: 'handled_at',
            sql: 'ALTER TABLE feedback ADD COLUMN handled_at DATETIME NULL'
          });
          needsUpgrade = true;
        }
        
        if (!hasCompletedAt) {
          operations.push({
            name: 'completed_at',
            sql: 'ALTER TABLE feedback ADD COLUMN completed_at DATETIME NULL'
          });
          needsUpgrade = true;
        }

        // 执行字段添加操作
        function executeOperations(ops, index = 0) {
          if (index >= ops.length) {
            // 创建feedback_logs表
            createLogsTable();
            return;
          }

          const op = ops[index];
          console.log('');
          console.log(`📝 添加${op.name}字段...`);
          
          db.run(op.sql, (err) => {
            if (err) {
              console.log(`   ❌ ${op.name}字段添加失败:`, err.message);
            } else {
              console.log(`   ✅ ${op.name}字段添加成功`);
            }
            executeOperations(ops, index + 1);
          });
        }

        function createLogsTable() {
          console.log('');
          console.log('📝 创建反馈日志表...');
          
          const createLogsSQL = `
            CREATE TABLE IF NOT EXISTS feedback_logs (
              id INTEGER PRIMARY KEY AUTOINCREMENT,
              feedback_id INTEGER NOT NULL,
              operator_openid TEXT NOT NULL,
              operator_name TEXT NOT NULL,
              action TEXT NOT NULL,
              old_status TEXT NULL,
              new_status TEXT NULL,
              remarks TEXT NULL,
              created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
              FOREIGN KEY (feedback_id) REFERENCES feedback(id) ON DELETE CASCADE
            )
          `;
          
          db.run(createLogsSQL, (err) => {
            if (err) {
              console.log('   ❌ feedback_logs表创建失败:', err.message);
            } else {
              console.log('   ✅ feedback_logs表创建成功');
            }
            
            // 检查升级后的表结构
            showFinalStructure();
          });
        }

        function showFinalStructure() {
          console.log('');
          console.log('🔍 升级后的feedback表结构:');
          
          db.all("PRAGMA table_info(feedback)", (err, newTableInfo) => {
            if (err) {
              console.log('   ❌ 获取表结构失败:', err.message);
            } else {
              newTableInfo.forEach(col => {
                console.log(`   ${col.name}: ${col.type} ${col.notnull ? 'NOT NULL' : 'NULL'} ${col.dflt_value ? `DEFAULT ${col.dflt_value}` : ''}`);
              });
            }
            
            db.close((err) => {
              if (err) {
                console.log('❌ 关闭数据库失败:', err.message);
              }
              
              if (needsUpgrade || operations.length > 0) {
                console.log('');
                console.log('🎉 数据库升级完成！');
                console.log('=====================================');
                console.log('✅ 成功添加Phase 2所需的数据库字段');
                console.log('📱 现在可以支持微信处理人功能');
                console.log('🔄 支持工单状态变更和处理日志');
                console.log('');
                console.log('🚀 Ready to test Phase 2 functionality!');
              } else {
                console.log('');
                console.log('ℹ️ 数据库已是最新版本，无需升级');
              }
              
              resolve();
            });
          });
        }

        // 开始执行升级操作
        if (operations.length > 0) {
          executeOperations(operations);
        } else {
          createLogsTable();
        }
      });
    });
  });
}

// 运行升级
console.log('🚀 启动 Phase 2 数据库升级 (SQLite)...');
console.log('时间:', new Date().toLocaleString('zh-CN'));
console.log('');

upgradeDatabase()
  .then(() => {
    console.log('✅ 升级完成');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ 升级失败:', error.message);
    console.log('');
    console.log('🔧 可能的解决方案:');
    console.log('   1. 确保数据库文件存在且可写入');
    console.log('   2. 检查数据库文件权限');
    console.log('   3. 确保数据库未被其他进程占用');
    console.log('   4. 检查Node.js sqlite3模块是否正确安装');
    process.exit(1);
  }); 