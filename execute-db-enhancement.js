const sqlite3 = require('sqlite3').verbose();
const fs = require('fs');

const db = new sqlite3.Database('./data/fumi.db');
const sql = fs.readFileSync('./sql/enhance-monthly-targets-structure.sql', 'utf8');

// 将SQL脚本分割为单个语句执行
const statements = sql.split(';').filter(stmt => stmt.trim().length > 0);

console.log('开始执行数据库结构增强...');
console.log('共' + statements.length + '个SQL语句');

let completed = 0;
let errors = [];

function executeStatement(index) {
  if (index >= statements.length) {
    console.log('数据库结构增强完成!');
    console.log('成功: ' + (statements.length - errors.length) + ', 错误: ' + errors.length);
    if (errors.length > 0) {
      console.log('错误详情:');
      errors.forEach(err => console.log('- ' + err));
    }
    db.close();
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
      if ((index + 1) % 10 === 0) {
        console.log('已完成 ' + (index + 1) + '/' + statements.length + ' 个语句');
      }
    }
    
    executeStatement(index + 1);
  });
}

executeStatement(0);