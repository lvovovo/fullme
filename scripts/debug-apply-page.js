const Store = require('../models/Store');
const wechatPermissionService = require('../services/wechatPermissionService');

async function debugApplyPage() {
  console.log('🔍 调试权限申请页面组件...');
  
  try {
    // 测试 Store.getAll()
    console.log('\n1. 测试 Store.getAll()...');
    const stores = await Store.getAll();
    console.log(`✅ Store.getAll() 成功，返回 ${stores.length} 个门店`);
    
    // 测试 wechatPermissionService.getUserPermissionSummary()
    console.log('\n2. 测试 wechatPermissionService.getUserPermissionSummary()...');
    const summary = await wechatPermissionService.getUserPermissionSummary('test123');
    console.log('✅ getUserPermissionSummary() 成功');
    console.log('权限摘要:', JSON.stringify(summary, null, 2));
    
    console.log('\n✅ 所有组件测试通过');
    
  } catch (error) {
    console.error('\n❌ 组件测试失败:', error);
    console.error('错误堆栈:', error.stack);
  }
}

debugApplyPage(); 