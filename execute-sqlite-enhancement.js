const sqlite3 = require('sqlite3').verbose();
const fs = require('fs');

const db = new sqlite3.Database('./data/fumi.db');
const sql = fs.readFileSync('./sql/enhance-monthly-targets-sqlite.sql', 'utf8');

// 将SQL脚本分割为单个语句执行
const statements = sql.split(';').filter(stmt => stmt.trim().length > 0);

console.log('开始执行SQLite兼容的数据库结构增强...');
console.log('共' + statements.length + '个SQL语句');

let completed = 0;
let errors = [];

function executeStatement(index) {
  if (index >= statements.length) {
    console.log('\n=== 数据库结构增强完成! ===');
    console.log('成功: ' + (statements.length - errors.length) + ', 错误: ' + errors.length);
    
    if (errors.length > 0) {
      console.log('\n错误详情:');
      errors.forEach(err => console.log('- ' + err));
    }
    
    // 验证结果
    console.log('\n=== 验证结果 ===');
    
    // 检查新增字段
    db.all("PRAGMA table_info(luopan_monthly_targets)", (err, columns) => {
      if (err) {
        console.error('检查表结构失败:', err.message);
      } else {
        const newFields = columns.filter(col => 
          ['rp_value', 'confidence_score', 'calculation_method', 'base_month', 'seasonal_factor', 'room_adjustment'].includes(col.name)
        );
        console.log('新增字段: ' + newFields.map(f => f.name).join(', '));
      }
      
      // 检查新表
      db.all("SELECT name FROM sqlite_master WHERE type='table' AND name LIKE 'luopan_%'", (err, tables) => {
        if (err) {
          console.error('检查表列表失败:', err.message);
        } else {
          console.log('罗盘系统表: ' + tables.map(t => t.name).join(', '));
        }
        
        // 检查配置数据
        db.get("SELECT COUNT(*) as count FROM luopan_seasonal_factors", (err, row) => {
          if (!err && row) {
            console.log('季节性系数配置: ' + row.count + ' 条');
          }
        });
        
        db.get("SELECT COUNT(*) as count FROM luopan_rp_benchmarks", (err, row) => {
          if (!err && row) {
            console.log('RP基准配置: ' + row.count + ' 条');
          }
        });
        
        db.get("SELECT COUNT(*) as count FROM luopan_system_configs", (err, row) => {
          if (!err && row) {
            console.log('系统配置: ' + row.count + ' 条');
          }
          
          db.close();
          console.log('\n数据库连接已关闭。');
        });
      });
    });
    
    return;
  }
  
  const statement = statements[index].trim();
  if (statement.length === 0) {
    executeStatement(index + 1);
    return;
  }
  
  db.run(statement, (err) => {
    if (err) {
      console.error('语句 ' + (index + 1) + ' 执行失败:', err.message);
      errors.push('Statement ' + (index + 1) + ': ' + err.message);
    } else {
      if ((index + 1) % 5 === 0) {
        console.log('已完成 ' + (index + 1) + '/' + statements.length + ' 个语句');
      }
    }
    
    executeStatement(index + 1);
  });
}

executeStatement(0);