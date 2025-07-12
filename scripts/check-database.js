const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, '../database/fumi_service.db');

console.log('🔍 检查数据库状态...');
console.log(`数据库路径: ${dbPath}`);

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('❌ 数据库连接失败:', err);
    return;
  }
  console.log('✅ 数据库连接成功');
  
  // 检查所有表
  db.all("SELECT name FROM sqlite_master WHERE type='table'", (err, tables) => {
    if (err) {
      console.error('❌ 查询表失败:', err);
      return;
    }
    
    console.log('\n📋 数据库表列表:');
    tables.forEach(table => {
      console.log(`  - ${table.name}`);
    });
    
    // 检查 stores 表
    db.all("SELECT COUNT(*) as count FROM stores", (err, result) => {
      if (err) {
        console.error('❌ stores表不存在或查询失败:', err);
      } else {
        console.log(`\n🏪 stores表记录数: ${result[0].count}`);
      }
      
      // 检查 wechat_permissions 表
      db.all("SELECT COUNT(*) as count FROM wechat_permissions", (err, result) => {
        if (err) {
          console.error('❌ wechat_permissions表不存在或查询失败:', err);
        } else {
          console.log(`🔐 wechat_permissions表记录数: ${result[0].count}`);
        }
        
        // 检查 permission_requests 表
        db.all("SELECT COUNT(*) as count FROM permission_requests", (err, result) => {
          if (err) {
            console.error('❌ permission_requests表不存在或查询失败:', err);
          } else {
            console.log(`📝 permission_requests表记录数: ${result[0].count}`);
          }
          
          // 关闭数据库
          db.close((err) => {
            if (err) {
              console.error('❌ 关闭数据库失败:', err);
            } else {
              console.log('\n✅ 数据库检查完成');
            }
          });
        });
      });
    });
  });
}); 