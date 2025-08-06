const sqlite3 = require('sqlite3').verbose();

function checkDB(dbPath, name) {
  const db = new sqlite3.Database(dbPath);
  console.log(`=== ${name} ===`);
  
  db.all("SELECT name FROM sqlite_master WHERE type='table'", (err, tables) => {
    if (err) {
      console.error(err);
      db.close();
      return;
    }
    
    console.log(`${name} 表列表:`, tables.map(t => t.name));
    
    let completed = 0;
    if (tables.length === 0) {
      db.close();
      return;
    }
    
    tables.forEach(table => {
      db.all(`PRAGMA table_info(${table.name})`, (err, columns) => {
        console.log(`\n表: ${table.name}`);
        columns.forEach(col => {
          console.log(`  ${col.name} ${col.type}`);
        });
        
        db.all(`SELECT COUNT(*) as count FROM ${table.name}`, (err, result) => {
          console.log(`数据行数: ${result[0].count}`);
          console.log('---');
          
          completed++;
          if (completed === tables.length) {
            db.close();
          }
        });
      });
    });
  });
}

// 检查luopan.db
setTimeout(() => checkDB('data/luopan.db', 'luopan.db'), 0);
setTimeout(() => checkDB('data/fumi.db', 'fumi.db'), 2000);