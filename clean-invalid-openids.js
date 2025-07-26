require('dotenv').config();
const { query } = require('./config/database');

console.log('🧹 清理数据库中的无效OpenID记录...');

async function cleanInvalidOpenIds() {
  try {
    console.log('\n1️⃣ 删除带后缀的重复OpenID记录...');
    
    // 删除所有带_store后缀的记录（这些是错误的配置）
    const deleteResult = await query(`
      DELETE FROM wechat_permissions 
      WHERE openid LIKE '%_store%'
    `);
    
    console.log(`✅ 已删除 ${deleteResult.changes || 0} 条带后缀的记录`);
    
    console.log('\n2️⃣ 删除测试用的记录...');
    
    // 删除测试记录
    const deleteTestResult = await query(`
      DELETE FROM wechat_permissions 
      WHERE openid LIKE 'test_%'
    `);
    
    console.log(`✅ 已删除 ${deleteTestResult.changes || 0} 条测试记录`);
    
    console.log('\n3️⃣ 检查清理后的权限记录...');
    
    // 查看清理后的记录
    const remainingPermissions = await query(`
      SELECT id, openid, store_id, real_name, status, applied_at 
      FROM wechat_permissions 
      ORDER BY applied_at DESC
    `);
    
    console.log(`\n📊 清理后剩余记录: ${remainingPermissions.length} 条`);
    
    remainingPermissions.forEach((perm, index) => {
      console.log(`${index + 1}. ${perm.real_name} (店铺${perm.store_id}) - ${perm.status}`);
      console.log(`   OpenID: ${perm.openid}`);
      console.log('');
    });
    
    console.log('🎯 验证当前配置的有效OpenID:');
    
    // 验证环境变量中的OpenID是否有效
    const adminOpenIds = process.env.WECHAT_ADMIN_OPENIDS ? 
      process.env.WECHAT_ADMIN_OPENIDS.split(',') : [];
    
    console.log('\n🔧 环境变量中的管理员OpenID:');
    adminOpenIds.forEach((openId, index) => {
      console.log(`${index + 1}. ${openId}`);
    });
    
    // 检查每个OpenID在数据库中是否存在
    for (const openId of adminOpenIds) {
      const exists = await query(`
        SELECT COUNT(*) as count 
        FROM wechat_permissions 
        WHERE openid = ? AND status = 'approved'
      `, [openId]);
      
      const count = exists[0].count;
      console.log(`   ${openId}: ${count > 0 ? '✅ 数据库中存在' : '⚠️ 数据库中不存在'}`);
    }
    
    console.log('\n✅ 数据库清理完成！');
    
  } catch (error) {
    console.error('❌ 清理数据库失败:', error.message);
  }
}

cleanInvalidOpenIds();