const { query } = require('./config/database');

async function checkTable() {
  try {
    console.log('检查wechat_permissions表结构...');
    
    // 检查表是否存在
    const tables = await query("SELECT name FROM sqlite_master WHERE type='table' AND name='wechat_permissions'");
    console.log('表存在:', tables.length > 0);
    
    if (tables.length > 0) {
      // 获取表结构
      const columns = await query("PRAGMA table_info(wechat_permissions)");
      console.log('表结构:');
      columns.forEach(col => {
        console.log(`  ${col.name}: ${col.type} ${col.notnull ? 'NOT NULL' : ''} ${col.dflt_value ? `DEFAULT ${col.dflt_value}` : ''}`);
      });
      
      // 检查数据
      const count = await query("SELECT COUNT(*) as count FROM wechat_permissions");
      console.log('数据行数:', count[0].count);
    }
    
  } catch (error) {
    console.error('检查失败:', error);
  }
}

checkTable();
