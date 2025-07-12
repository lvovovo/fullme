const { query } = require('./config/database');

async function checkTableStructure() {
  console.log('🔍 检查数据库表结构...');
  
  try {
    // 检查qr_codes表结构
    console.log('\n1. qr_codes表结构:');
    try {
      const qrColumns = await query(`PRAGMA table_info(qr_codes)`);
      if (qrColumns.length === 0) {
        console.log('❌ qr_codes表不存在');
      } else {
        qrColumns.forEach(col => {
          console.log(`  - ${col.name} (${col.type}) ${col.notnull ? 'NOT NULL' : ''} ${col.dflt_value ? `DEFAULT ${col.dflt_value}` : ''}`);
        });
      }
    } catch (error) {
      console.log('❌ qr_codes表错误:', error.message);
    }
    
    // 检查rooms表结构
    console.log('\n2. rooms表结构:');
    try {
      const roomColumns = await query(`PRAGMA table_info(rooms)`);
      roomColumns.forEach(col => {
        console.log(`  - ${col.name} (${col.type}) ${col.notnull ? 'NOT NULL' : ''} ${col.dflt_value ? `DEFAULT ${col.dflt_value}` : ''}`);
      });
    } catch (error) {
      console.log('❌ rooms表错误:', error.message);
    }
    
    // 检查stores表结构
    console.log('\n3. stores表结构:');
    try {
      const storeColumns = await query(`PRAGMA table_info(stores)`);
      storeColumns.forEach(col => {
        console.log(`  - ${col.name} (${col.type}) ${col.notnull ? 'NOT NULL' : ''} ${col.dflt_value ? `DEFAULT ${col.dflt_value}` : ''}`);
      });
    } catch (error) {
      console.log('❌ stores表错误:', error.message);
    }
    
    // 检查feedback表结构
    console.log('\n4. feedback表结构:');
    try {
      // 检查表创建语句
      const createSql = await query("SELECT sql FROM sqlite_master WHERE type='table' AND name='feedback'");
      console.log('\n创建语句:');
      console.log(createSql[0]?.sql || '表不存在');
      
      // 检查表字段信息
      const columns = await query("PRAGMA table_info(feedback)");
      console.log('\n字段信息:');
      columns.forEach(col => {
        console.log(`  ${col.name}: ${col.type} ${col.notnull ? 'NOT NULL' : ''} ${col.pk ? 'PRIMARY KEY' : ''}`);
      });
      
      // 检查数据样例
      const sampleData = await query("SELECT * FROM feedback LIMIT 3");
      console.log('\n数据样例:');
      console.log(sampleData);
    } catch (error) {
      console.log('❌ feedback表错误:', error.message);
    }
    
    // 检查所有表
    console.log('\n5. 所有表列表:');
    const tables = await query("SELECT name FROM sqlite_master WHERE type='table'");
    tables.forEach(table => {
      console.log(`  - ${table.name}`);
    });
    
  } catch (error) {
    console.error('❌ 检查表结构时出错:', error);
  }
}

checkTableStructure(); 