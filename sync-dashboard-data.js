require('dotenv').config();
const HistoricalDataSyncService = require('./services/HistoricalDataSyncService');

async function syncDashboardData() {
  try {
    console.log('=== 同步仪表板数据 ===');
    
    const syncService = new HistoricalDataSyncService();
    
    // 同步昨天和今天的数据
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    
    const todayStr = today.toISOString().split('T')[0];
    const yesterdayStr = yesterday.toISOString().split('T')[0];
    
    console.log(`开始同步数据: ${yesterdayStr} 到 ${todayStr}`);
    
    // 只同步有效的酒店ID
    const validHotelIds = [
      'cngdzhhywb',  // 珠海拱北海印店
      'cngdfsfmgj',  // 港珠澳未来城
      'cngdzhfmjw',  // 鹏瑞·美高影视
      'cngdzhbthf',  // 华发商都店
      'cngdzhashz',  // 中山.悦珑湾店
      'cngdzhfmwk',  // 鹏瑞.富米行政
      'cngdzhfmay',  // 肇庆星岛湖景酒店
      'cngdzqfmxh'   // 肇庆星湖一方店
    ];
    
    const result = await syncService.startSync(yesterdayStr, todayStr, validHotelIds);
    
    if (result.success) {
      console.log('✅ 数据同步完成！');
      console.log(`成功: ${result.progress.completed}`);
      console.log(`失败: ${result.progress.failed}`);
      console.log(`总计: ${result.progress.total}`);
    } else {
      console.log('❌ 数据同步失败');
    }

  } catch (error) {
    console.error('❌ 同步失败:', error.message);
  }
}

syncDashboardData();