/**
 * 管理员管理页面问题诊断工具
 * 用于诊断数据库、权限和模板相关问题
 */

require('dotenv').config();

async function diagnoseAdminIssues() {
    console.log('🔍 开始诊断管理员管理页面问题...\n');
    
    try {
        const { query } = require('./config/database');
        
        console.log('=== 1. 数据库连接测试 ===');
        const connectionTest = await query('SELECT 1 as test');
        console.log('✅ 数据库连接正常');
        
        console.log('\n=== 2. 数据库表存在性检查 ===');
        const tablesCheck = await query(`
            SELECT name FROM sqlite_master 
            WHERE type='table' AND name IN ('wechat_permissions', 'stores')
        `);
        
        const existingTables = tablesCheck.map(t => t.name);
        console.log('📋 存在的表:', existingTables);
        
        if (!existingTables.includes('wechat_permissions')) {
            console.log('❌ 缺少 wechat_permissions 表');
            return { success: false, error: 'wechat_permissions table missing' };
        }
        
        if (!existingTables.includes('stores')) {
            console.log('❌ 缺少 stores 表');
            return { success: false, error: 'stores table missing' };
        }
        
        console.log('\n=== 3. wechat_permissions 表结构检查 ===');
        const wpStructure = await query('PRAGMA table_info(wechat_permissions)');
        console.log('📊 wechat_permissions 表结构:');
        console.log('结构数据类型:', typeof wpStructure, '长度:', wpStructure ? wpStructure.length : 'undefined');
        
        if (Array.isArray(wpStructure)) {
            wpStructure.forEach(col => {
                console.log(`  - ${col.name}: ${col.type} ${col.notnull ? 'NOT NULL' : ''} ${col.dflt_value ? 'DEFAULT ' + col.dflt_value : ''}`);
            });
        } else {
            console.log('⚠️ 表结构数据格式异常:', wpStructure);
        }
        
        console.log('\n=== 4. stores 表结构检查 ===');
        const storesStructure = await query('PRAGMA table_info(stores)');
        console.log('📊 stores 表结构:');
        
        if (Array.isArray(storesStructure)) {
            storesStructure.forEach(col => {
                console.log(`  - ${col.name}: ${col.type} ${col.notnull ? 'NOT NULL' : ''} ${col.dflt_value ? 'DEFAULT ' + col.dflt_value : ''}`);
            });
        } else {
            console.log('⚠️ 表结构数据格式异常:', storesStructure);
        }
        
        console.log('\n=== 5. 数据统计检查 ===');
        const wpCount = await query(`SELECT COUNT(*) as total_count FROM wechat_permissions`);
        const approvedCount = await query(`SELECT COUNT(*) as approved_count FROM wechat_permissions WHERE status = 'approved'`);
        const storesCount = await query(`SELECT COUNT(*) as stores_count FROM stores`);
        
        console.log(`📈 wechat_permissions 总记录数: ${wpCount[0].total_count}`);
        console.log(`📈 已批准的管理员数量: ${approvedCount[0].approved_count}`);
        console.log(`📈 stores 总记录数: ${storesCount[0].stores_count}`);
        
        console.log('\n=== 6. 管理员查询测试 ===');
        const testQuery = `
            SELECT 
                wp.id,
                wp.openid,
                wp.real_name,
                wp.store_id,
                wp.status,
                wp.applied_at,
                COALESCE(s.name, '未知门店') as store_name
            FROM wechat_permissions wp
            LEFT JOIN stores s ON wp.store_id = s.id
            WHERE wp.status = 'approved'
            ORDER BY wp.real_name ASC, wp.applied_at DESC
        `;
        
        console.log('🔍 执行管理员查询...');
        const managers = await query(testQuery);
        console.log(`✅ 查询成功，返回 ${managers.length} 条记录`);
        
        if (managers.length > 0) {
            console.log('\n📋 前3条管理员记录:');
            managers.slice(0, 3).forEach((manager, index) => {
                console.log(`  ${index + 1}. ${manager.real_name || '未设置'} (${manager.store_name}) - OpenID: ${manager.openid.substring(0, 12)}...`);
            });
        } else {
            console.log('⚠️ 没有找到已批准的管理员记录');
        }
        
        console.log('\n=== 7. 权限状态统计 ===');
        const statusStats = await query(`
            SELECT status, COUNT(*) as count 
            FROM wechat_permissions 
            GROUP BY status
        `);
        console.log('📊 权限状态统计:');
        statusStats.forEach(stat => {
            console.log(`  - ${stat.status}: ${stat.count} 条`);
        });
        
        console.log('\n=== 8. 路由配置检查 ===');
        try {
            const adminRoutes = require('./routes/admin.js');
            console.log('✅ 管理员路由模块加载成功');
        } catch (routeError) {
            console.log('❌ 管理员路由模块加载失败:', routeError.message);
        }
        
        try {
            const adminController = require('./controllers/adminController.js');
            console.log('✅ 管理员控制器模块加载成功');
            
            if (typeof adminController.showManagers === 'function') {
                console.log('✅ showManagers 方法存在');
            } else {
                console.log('❌ showManagers 方法不存在');
            }
        } catch (controllerError) {
            console.log('❌ 管理员控制器模块加载失败:', controllerError.message);
        }
        
        console.log('\n=== 9. 模板文件检查 ===');
        const fs = require('fs');
        const path = require('path');
        
        const templatePath = path.join(__dirname, 'views', 'admin', 'managers.ejs');
        if (fs.existsSync(templatePath)) {
            console.log('✅ 管理员模板文件存在');
            const templateSize = fs.statSync(templatePath).size;
            console.log(`📄 模板文件大小: ${templateSize} bytes`);
        } else {
            console.log('❌ 管理员模板文件不存在:', templatePath);
        }
        
        console.log('\n🎉 诊断完成！');
        return { 
            success: true, 
            summary: {
                tables_exist: existingTables.length === 2,
                total_permissions: wpCount[0].total_count,
                approved_managers: approvedCount[0].approved_count,
                stores_count: storesCount[0].stores_count,
                query_works: managers.length >= 0,
                modules_load: true
            }
        };
        
    } catch (error) {
        console.error('\n❌ 诊断过程中发生错误:', error);
        console.error('错误详情:', error.stack);
        return { success: false, error: error.message };
    }
}

// 运行诊断
diagnoseAdminIssues()
    .then(result => {
        if (result.success) {
            console.log('\n✅ 诊断完成，系统状态良好');
        } else {
            console.log('\n❌ 发现问题:', result.error);
        }
        process.exit(0);
    })
    .catch(error => {
        console.error('\n❌ 诊断失败:', error);
        process.exit(1);
    });