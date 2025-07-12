const Database = require('better-sqlite3');
const path = require('path');

// 连接数据库
const dbPath = path.join(__dirname, 'data', 'fumi.db');
const db = new Database(dbPath);

console.log('=== 数据库表结构 ===\n');

try {
    // 获取所有表名
    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
    
    console.log('数据库中的表:');
    tables.forEach(table => {
        console.log(`- ${table.name}`);
    });
    
    console.log('\n=== 详细表结构 ===\n');
    
    // 获取每个表的结构
    tables.forEach(table => {
        console.log(`\n📋 表: ${table.name}`);
        console.log('=' .repeat(50));
        
        const schema = db.prepare(`PRAGMA table_info(${table.name})`).all();
        
        console.log('字段信息:');
        schema.forEach(column => {
            const nullable = column.notnull ? 'NOT NULL' : 'NULL';
            const defaultVal = column.dflt_value ? `DEFAULT ${column.dflt_value}` : '';
            const pk = column.pk ? '(主键)' : '';
            console.log(`  ${column.name}: ${column.type} ${nullable} ${defaultVal} ${pk}`);
        });
        
        // 获取表中的数据数量
        try {
            const count = db.prepare(`SELECT COUNT(*) as count FROM ${table.name}`).get();
            console.log(`数据行数: ${count.count}`);
        } catch (e) {
            console.log('数据行数: 无法获取');
        }
    });
    
    console.log('\n=== 示例数据 ===\n');
    
    // 显示一些示例数据
    const sampleTables = ['users', 'stores', 'rooms', 'feedback'];
    sampleTables.forEach(tableName => {
        if (tables.find(t => t.name === tableName)) {
            console.log(`\n📊 ${tableName} 表示例数据:`);
            try {
                const samples = db.prepare(`SELECT * FROM ${tableName} LIMIT 3`).all();
                if (samples.length > 0) {
                    console.log(JSON.stringify(samples, null, 2));
                } else {
                    console.log('  (无数据)');
                }
            } catch (e) {
                console.log(`  错误: ${e.message}`);
            }
        }
    });
    
} catch (error) {
    console.error('查询数据库时出错:', error.message);
} finally {
    db.close();
}
