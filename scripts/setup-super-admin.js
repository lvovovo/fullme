const { query } = require('../config/database');

async function setupSuperAdmin() {
  console.log('👤 设置超级管理员权限...');
  console.log('=====================================');

  const adminOpenId = "opN8Q5_BzQt-7Muy-jtsUjpd-JSc";

  try {
    // 1. 检查是否已存在
    console.log('🔍 检查现有权限...');
    const existing = await query(
      'SELECT * FROM wechat_permissions WHERE openid = ?',
      [adminOpenId]
    );

    if (existing.length > 0) {
      console.log('⚠️ 管理员权限已存在，更新状态...');
      await query(
        'UPDATE wechat_permissions SET status = ? WHERE openid = ?',
        ['approved', adminOpenId]
      );
    } else {
      console.log('➕ 添加新的超级管理员权限...');
      
      // 2. 添加超级管理员到所有门店
      const stores = await query('SELECT * FROM stores');
      console.log(`📍 找到 ${stores.length} 个门店`);

      for (const store of stores) {
        await query(`
          INSERT INTO wechat_permissions (
            openid, nickname, avatar_url, gender, city, province, country,
            store_id, real_name, phone, reason, status, applied_at, approved_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
        `, [
          adminOpenId,
          '系统管理员',
          '',
          1,
          '北京市',
          '北京',
          '中国',
          store.id,
          '系统管理员',
          '18800000000',
          '系统初始化自动创建的超级管理员权限',
          'approved'
        ]);
        
        console.log(`✅ 已添加门店 "${store.name}" 的管理权限`);
      }
    }

    // 3. 验证权限
    console.log('');
    console.log('🔍 验证管理员权限...');
    const permissions = await query(
      'SELECT w.*, s.name as store_name FROM wechat_permissions w LEFT JOIN stores s ON w.store_id = s.id WHERE w.openid = ?',
      [adminOpenId]
    );

    console.log('✅ 管理员权限验证:');
    permissions.forEach(perm => {
      console.log(`   📍 门店: ${perm.store_name} - 状态: ${perm.status}`);
    });

    console.log('');
    console.log('🎉 超级管理员设置完成！');
    console.log('=====================================');
    console.log('✅ OpenID:', adminOpenId);
    console.log('✅ 权限数量:', permissions.length);
    console.log('✅ 状态: 全部已批准');
    
    console.log('');
    console.log('🚀 现在可以测试微信推送了:');
    console.log('   node scripts/final-wechat-solution-fixed.js');

  } catch (error) {
    console.error('❌ 设置超级管理员失败:', error.message);
  }
}

setupSuperAdmin(); 