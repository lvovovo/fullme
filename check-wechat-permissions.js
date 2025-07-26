require('dotenv').config();
const { query } = require('./config/database');

console.log('🔍 检查微信权限数据库配置...');

async function checkWechatPermissions() {
  try {
    // 检查所有权限记录
    const permissions = await query(`
      SELECT id, openid, store_id, real_name, status, applied_at 
      FROM wechat_permissions 
      ORDER BY applied_at DESC
    `);

    console.log('\n📊 数据库中的权限记录:');
    console.log(`总计: ${permissions.length} 条记录\n`);

    permissions.forEach((perm, index) => {
      console.log(`${index + 1}. ID: ${perm.id}`);
      console.log(`   OpenID: ${perm.openid}`);
      console.log(`   门店ID: ${perm.store_id}`);
      console.log(`   姓名: ${perm.real_name}`);
      console.log(`   状态: ${perm.status}`);
      console.log(`   申请时间: ${perm.applied_at}`);
      console.log('');
    });

    // 检查哪些OpenID被设置为接收通知
    console.log('🎯 检查通知接收者配置:');
    
    const storeId = 3; // 珠海商都店
    const receivers = await query(`
      SELECT DISTINCT openid, real_name, store_id
      FROM wechat_permissions 
      WHERE status = 'approved' AND store_id = ?
    `, [storeId]);

    console.log(`\n门店${storeId}的授权接收者:`, receivers.length);
    receivers.forEach((receiver, index) => {
      console.log(`${index + 1}. ${receiver.real_name} (${receiver.openid})`);
    });

    // 检查环境变量中的管理员OpenID
    const adminOpenIds = process.env.WECHAT_ADMIN_OPENIDS ? 
      process.env.WECHAT_ADMIN_OPENIDS.split(',') : [];
    
    console.log('\n🔧 环境变量中的管理员OpenID:');
    adminOpenIds.forEach((openId, index) => {
      console.log(`${index + 1}. ${openId}`);
    });

    console.log('\n🔄 对比分析:');
    console.log('- 环境变量管理员数量:', adminOpenIds.length);
    console.log('- 数据库授权用户数量:', receivers.length);
    console.log('- 总推送目标数量:', adminOpenIds.length + receivers.length);

  } catch (error) {
    console.error('❌ 检查权限数据失败:', error.message);
  }
}

checkWechatPermissions();