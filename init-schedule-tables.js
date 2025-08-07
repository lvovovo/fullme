/**
 * 初始化定时任务相关数据表
 */

const fs = require('fs');
const path = require('path');
const { getDatabase } = require('./config/database');

async function initScheduleTables() {
    console.log('🗄️ 开始初始化定时任务数据表...');
    
    try {
        const db = await getDatabase();
        
        // 读取SQL脚本
        const sqlPath = path.join(__dirname, 'sql', 'init-schedule-tables.sql');
        const sqlContent = fs.readFileSync(sqlPath, 'utf8');
        
        // 按分号分割SQL语句，但保留完整的语句
        const sqlStatements = sqlContent
            .replace(/\r\n/g, '\n') // 标准化换行符
            .replace(/--[^\n]*/g, '') // 移除单行注释
            .replace(/\/\*[\s\S]*?\*\//g, '') // 移除多行注释
            .split(';')
            .map(sql => sql.trim())
            .filter(sql => sql.length > 0);
        
        console.log(`📋 找到 ${sqlStatements.length} 条SQL语句`);
        
        // 执行每条SQL语句
        for (let i = 0; i < sqlStatements.length; i++) {
            const sql = sqlStatements[i];
            console.log(`🔄 执行第 ${i + 1} 条语句...`);
            
            await new Promise((resolve, reject) => {
                db.run(sql, function(err) {
                    if (err) {
                        console.error(`❌ 语句 ${i + 1} 执行失败:`, err.message);
                        console.error(`SQL: ${sql.substring(0, 100)}...`);
                        reject(err);
                    } else {
                        console.log(`✅ 语句 ${i + 1} 执行成功`);
                        resolve(this);
                    }
                });
            });
        }
        
        // 验证表是否创建成功
        console.log('\n🔍 验证表结构...');
        
        const tables = ['schedule_logs', 'monthly_revenue_stats'];
        for (const tableName of tables) {
            await new Promise((resolve, reject) => {
                db.all(`PRAGMA table_info(${tableName})`, (err, rows) => {
                    if (err) {
                        console.error(`❌ 检查表 ${tableName} 失败:`, err.message);
                        reject(err);
                    } else if (rows.length === 0) {
                        console.error(`❌ 表 ${tableName} 不存在`);
                        reject(new Error(`表 ${tableName} 创建失败`));
                    } else {
                        console.log(`✅ 表 ${tableName} 创建成功，包含 ${rows.length} 个字段`);
                        console.log(`   字段: ${rows.map(r => r.name).join(', ')}`);
                        resolve(rows);
                    }
                });
            });
        }
        
        // 测试插入和查询
        console.log('\n🧪 测试数据库操作...');
        
        await new Promise((resolve, reject) => {
            const testSql = `
                INSERT INTO schedule_logs (task_name, status, details) 
                VALUES (?, ?, ?)
            `;
            db.run(testSql, [
                'init_test',
                'success', 
                JSON.stringify({
                    message: '定时任务表初始化测试',
                    timestamp: new Date().toISOString()
                })
            ], function(err) {
                if (err) {
                    console.error('❌ 测试插入失败:', err.message);
                    reject(err);
                } else {
                    console.log('✅ 测试插入成功，插入ID:', this.lastID);
                    resolve(this.lastID);
                }
            });
        });
        
        await new Promise((resolve, reject) => {
            db.all('SELECT * FROM schedule_logs ORDER BY id DESC LIMIT 3', (err, rows) => {
                if (err) {
                    console.error('❌ 测试查询失败:', err.message);
                    reject(err);
                } else {
                    console.log('✅ 测试查询成功，最近的记录:');
                    rows.forEach(row => {
                        console.log(`   ${row.id}: ${row.task_name} - ${row.status} (${row.executed_at})`);
                    });
                    resolve(rows);
                }
            });
        });
        
        console.log('\n🎉 定时任务数据表初始化完成!');
        console.log('📊 已创建表:');
        console.log('   - schedule_logs: 定时任务执行日志');
        console.log('   - monthly_revenue_stats: 月度营收统计');
        
    } catch (error) {
        console.error('❌ 初始化定时任务数据表失败:', error.message);
        process.exit(1);
    }
}

// 如果直接运行此脚本
if (require.main === module) {
    initScheduleTables()
        .then(() => {
            console.log('🏁 初始化完成，可以启动定时任务服务了');
            process.exit(0);
        })
        .catch(error => {
            console.error('❌ 初始化失败:', error.message);
            process.exit(1);
        });
}

module.exports = initScheduleTables;