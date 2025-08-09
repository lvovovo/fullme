require('dotenv').config();

const DataSyncService = require('./services/DataSyncService');

async function forceSyncAug7() {
    console.log('=== 强制同步8月7日数据 ===');
    
    const syncService = new DataSyncService();
    
    try {
        const result = await syncService.syncDataByDate('2025-08-07');
        console.log('同步结果:', JSON.stringify(result, null, 2));
        
        if (result.success) {
            console.log('✅ 同步成功！');
            
            // 检查数据库中的数据
            const { getDatabase } = require('./config/database');
            const db = await getDatabase();
            
            // 检查revenue_stats表
            const revenueCount = await new Promise((resolve, reject) => {
                db.get('SELECT COUNT(*) as count FROM revenue_stats WHERE date = ?', ['2025-08-07'], (err, row) => {
                    if (err) reject(err);
                    else resolve(row.count);
                });
            });
            
            // 检查room_stats表  
            const roomCount = await new Promise((resolve, reject) => {
                db.get('SELECT COUNT(*) as count FROM room_stats WHERE date = ?', ['2025-08-07'], (err, row) => {
                    if (err) reject(err);
                    else resolve(row.count);
                });
            });
            
            console.log(`📊 已同步数据记录数:`);
            console.log(`- revenue_stats: ${revenueCount} 条`);
            console.log(`- room_stats: ${roomCount} 条`);
            
            // 显示一些样本数据
            const sampleRevenue = await new Promise((resolve, reject) => {
                db.all('SELECT hotel_id, total_revenue FROM revenue_stats WHERE date = ? LIMIT 3', ['2025-08-07'], (err, rows) => {
                    if (err) reject(err);
                    else resolve(rows);
                });
            });
            
            console.log('📋 营收样本数据:', sampleRevenue);
            
        } else {
            console.log('❌ 同步失败:', result.error);
        }
        
    } catch (error) {
        console.error('❌ 强制同步失败:', error.message);
    }
    
    process.exit(0);
}

forceSyncAug7();