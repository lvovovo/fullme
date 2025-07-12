const { query } = require('./config/database');

async function checkTable() {
  try {
    const result = await query('PRAGMA table_info(wechat_permissions)');
    console.log('wechat_permissions表结构:');
    if (Array.isArray(result)) {
      result.forEach(col => {
        console.log(`${col.name}: ${col.type}`);
      });
    } else {
      console.log('结果:', result);
    }
  } catch (error) {
    console.error('错误:', error.message);
  }
}

checkTable();
