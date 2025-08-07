#!/usr/bin/env node

const { query } = require('./config/database');
const fs = require('fs');
const path = require('path');

async function initDashboardTables() {
    try {
        console.log('🚀 开始初始化仪表板增强功能数据库表...');
        
        // 读取SQL文件
        const sqlFile = path.join(__dirname, 'sql', 'dashboard-enhancement-tables.sql');
        const sqlContent = fs.readFileSync(sqlFile, 'utf-8');
        
        // 更智能的SQL语句分割
        const sqlStatements = [];
        let currentStatement = '';
        const lines = sqlContent.split('\n');
        
        for (const line of lines) {
            const trimmedLine = line.trim();
            
            // 跳过注释行
            if (trimmedLine.startsWith('--') || trimmedLine.length === 0) {
                continue;
            }
            
            currentStatement += line + '\n';
            
            // 如果行以分号结尾，说明语句结束
            if (trimmedLine.endsWith(';')) {
                sqlStatements.push(currentStatement.trim());
                currentStatement = '';
            }
        }
        
        // 过滤空语句
        const validStatements = sqlStatements.filter(stmt => stmt.length > 0);
        
        console.log(`📝 发现 ${validStatements.length} 个SQL语句`);
        
        // 执行每个SQL语句
        for (let i = 0; i < validStatements.length; i++) {
            const sql = validStatements[i];
            
            if (sql.includes('CREATE TABLE')) {
                const tableName = sql.match(/CREATE TABLE.*?(\w+)/)?.[1];
                console.log(`📊 创建表: ${tableName}`);
            } else if (sql.includes('CREATE INDEX')) {
                const indexName = sql.match(/CREATE INDEX.*?(\w+)/)?.[1];
                console.log(`📇 创建索引: ${indexName}`);
            } else if (sql.includes('INSERT')) {
                console.log(`📥 插入示例数据...`);
            }
            
            try {
                await query(sql);
            } catch (error) {
                if (!error.message.includes('already exists')) {
                    console.warn(`⚠️ SQL执行警告: ${error.message}`);
                }
            }
        }
        
        // 验证表创建结果
        console.log('\n🔍 验证表创建结果:');
        
        const tables = await query(`
            SELECT name FROM sqlite_master 
            WHERE type='table' AND name IN ('monthly_targets', 'search_logs')
            ORDER BY name
        `);
        
        tables.forEach(table => {
            console.log(`✅ 表已创建: ${table.name}`);
        });
        
        // 检查月度目标示例数据
        const targetCount = await query('SELECT COUNT(*) as count FROM monthly_targets');
        console.log(`📈 月度目标记录数: ${targetCount[0].count}`);
        
        console.log('\n🎉 仪表板增强功能数据库表初始化完成！');
        
    } catch (error) {
        console.error('❌ 数据库初始化失败:', error);
        process.exit(1);
    }
}

// 执行初始化
initDashboardTables();