// 清理测试数据脚本
const { query } = require('../config/database');

async function cleanupTestData() {
  console.log('🧹 清理测试数据...');
  console.log('=====================================');

  try {
    // 清理测试用户的权限记录
    const testOpenIds = [
      'opN8Q5_TEST_USER_123456',
      'test_user_openid',
      'demo_openid'
    ];

    for (const openid of testOpenIds) {
      console.log(`   清理用户: ${openid}`);
      
      // 删除权限记录
      const permissionResult = await query(
        'DELETE FROM wechat_permissions WHERE openid = ?',
        [openid]
      );
      console.log(`     删除权限记录: ${permissionResult.affectedRows || 0} 条`);
      
      // 删除申请记录
      const requestResult = await query(
        'DELETE FROM permission_requests WHERE openid = ?',
        [openid]
      );
      console.log(`     删除申请记录: ${requestResult.affectedRows || 0} 条`);
    }

    // 清理测试反馈记录
    console.log('');
    console.log('   清理测试反馈记录...');
    const feedbackResult = await query(
      'DELETE FROM feedback WHERE id >= 999 OR content LIKE "%Phase%测试%"'
    );
    console.log(`     删除反馈记录: ${feedbackResult.affectedRows || 0} 条`);

    // 清理测试日志
    console.log('');
    console.log('   清理测试日志...');
    const logResult = await query(
      'DELETE FROM feedback_logs WHERE feedback_id >= 999'
    );
    console.log(`     删除日志记录: ${logResult.affectedRows || 0} 条`);

    console.log('');
    console.log('✅ 测试数据清理完成！');
    console.log('=====================================');
    console.log('现在可以重新运行测试脚本');

  } catch (error) {
    console.error('❌ 清理测试数据失败:', error.message);
  }
}

cleanupTestData(); 