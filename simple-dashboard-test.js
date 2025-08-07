require('dotenv').config();
const dashboardController = require('./controllers/dashboardController');

// 抑制日志输出
const originalLog = console.log;
let silenced = false;

console.log = (...args) => {
  if (!silenced) {
    originalLog(...args);
  }
};

// 模拟Express的req和res对象
const mockReq = {
  query: {
    date: '2025-08-05' // 测试昨天的数据
  }
};

const mockRes = {
  render: (template, data) => {
    // 启用日志输出
    silenced = false;
    
    console.log('=== 仪表板修复测试结果 ===');
    console.log(`\n门店数量: ${data.stores ? data.stores.length : 0}`);
    
    if (data.stores && data.stores.length > 0) {
      console.log('\n门店概览数据 (前3个):');
      data.stores.slice(0, 3).forEach((store, index) => {
        console.log(`${index + 1}. ${store.name}:`);
        console.log(`   - 房间: ${store.occupied_rooms}/${store.room_count} (入住率${store.occupancy_rate}%)`);
        console.log(`   - 收入: ¥${(store.total_revenue || 0).toLocaleString()}`);
      });
    }
    
    console.log('\n概览统计:');
    console.log(`- 总门店数: ${data.overview.totalStores}`);
    console.log(`- 总房间数: ${data.overview.totalRooms}`);
    console.log(`- 已入住: ${data.overview.occupiedRooms}`);
    console.log(`- 总入住率: ${data.occupancyRate}%`);
    
    console.log('\n✅ 仪表板数据修复成功！');
  },
  status: (code) => ({
    render: (template, data) => {
      silenced = false;
      console.log(`❌ 错误响应: ${code} - ${data.message}`);
    }
  })
};

async function testDashboard() {
  try {
    console.log('🧪 测试修复后的仪表板功能...');
    
    // 抑制详细日志
    silenced = true;
    
    await dashboardController.showDashboard(mockReq, mockRes);
  } catch (error) {
    silenced = false;
    console.error('❌ 测试失败:', error.message);
  }
}

testDashboard();