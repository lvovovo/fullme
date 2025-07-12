const { query } = require('../config/database');

async function recreateWechatTables() {
  console.log('🔄 重新创建微信权限相关表...\n');

  try {
    // 删除现有表
    console.log('🗑️  删除现有表...');
    await query('DROP TABLE IF EXISTS wechat_permissions');
    await query('DROP TABLE IF EXISTS permission_requests');
    await query('DROP TABLE IF EXISTS feedback_logs');
    console.log('✅ 现有表已删除');

    // 创建wechat_permissions表
    console.log('\n📋 创建wechat_permissions表...');
    await query(`
      CREATE TABLE wechat_permissions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        openid TEXT NOT NULL,
        
        -- 微信用户信息
        nickname TEXT,
        avatar_url TEXT,
        gender INTEGER DEFAULT 0,
        city TEXT,
        province TEXT,
        country TEXT,
        
        -- 申请信息
        store_id INTEGER NOT NULL,
        real_name TEXT NOT NULL,
        phone TEXT NOT NULL,
        reason TEXT,
        
        -- 状态信息
        status TEXT DEFAULT 'pending',
        applied_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        approved_at DATETIME,
        approved_by TEXT,
        
        UNIQUE(openid, store_id),
        FOREIGN KEY (store_id) REFERENCES stores(id)
      )
    `);
    console.log('✅ wechat_permissions表创建成功');

    // 创建permission_requests表
    console.log('\n📋 创建permission_requests表...');
    await query(`
      CREATE TABLE permission_requests (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        openid TEXT NOT NULL,
        nickname TEXT,
        avatar_url TEXT,
        store_id INTEGER NOT NULL,
        real_name TEXT NOT NULL,
        phone TEXT NOT NULL,
        reason TEXT,
        status TEXT DEFAULT 'pending',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        processed_at DATETIME,
        processed_by TEXT,
        remarks TEXT,
        FOREIGN KEY (store_id) REFERENCES stores(id)
      )
    `);
    console.log('✅ permission_requests表创建成功');

    // 创建feedback_logs表
    console.log('\n📋 创建feedback_logs表...');
    await query(`
      CREATE TABLE feedback_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        feedback_id INTEGER NOT NULL,
        openid TEXT NOT NULL,
        action TEXT NOT NULL,
        details TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (feedback_id) REFERENCES feedback(id)
      )
    `);
    console.log('✅ feedback_logs表创建成功');

    // 创建索引
    console.log('\n🔗 创建索引...');
    await query('CREATE INDEX IF NOT EXISTS idx_wechat_permissions_openid ON wechat_permissions(openid)');
    await query('CREATE INDEX IF NOT EXISTS idx_wechat_permissions_store_id ON wechat_permissions(store_id)');
    await query('CREATE INDEX IF NOT EXISTS idx_permission_requests_openid ON permission_requests(openid)');
    await query('CREATE INDEX IF NOT EXISTS idx_permission_requests_status ON permission_requests(status)');
    await query('CREATE INDEX IF NOT EXISTS idx_feedback_logs_feedback_id ON feedback_logs(feedback_id)');
    console.log('✅ 索引创建成功');

    // 验证表结构
    console.log('\n🔍 验证表结构...');
    const wechatPermTable = await query("SELECT name FROM sqlite_master WHERE type='table' AND name='wechat_permissions'");
    const permRequestTable = await query("SELECT name FROM sqlite_master WHERE type='table' AND name='permission_requests'");
    const feedbackLogsTable = await query("SELECT name FROM sqlite_master WHERE type='table' AND name='feedback_logs'");

    if (wechatPermTable.length > 0 && permRequestTable.length > 0 && feedbackLogsTable.length > 0) {
      console.log('✅ 所有表验证成功');
      
      // 测试插入一条记录验证字段完整性
      console.log('\n🧪 测试字段完整性...');
      const testData = {
        openid: 'test_openid_verification',
        nickname: '测试用户',
        avatar_url: 'test_avatar.jpg',
        gender: 1,
        city: '测试城市',
        province: '测试省份',
        country: '中国',
        store_id: 1,
        real_name: '测试姓名',
        phone: '13800138000',
        reason: '测试申请',
        status: 'pending'
      };

      await query(`
        INSERT INTO wechat_permissions (
          openid, nickname, avatar_url, gender, city, province, country,
          store_id, real_name, phone, reason, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        testData.openid, testData.nickname, testData.avatar_url, testData.gender,
        testData.city, testData.province, testData.country, testData.store_id,
        testData.real_name, testData.phone, testData.reason, testData.status
      ]);

      // 查询验证
      const inserted = await query("SELECT * FROM wechat_permissions WHERE openid = ?", [testData.openid]);
      if (inserted.length > 0) {
        console.log('✅ 字段完整性测试通过');
        
        // 清理测试数据
        await query("DELETE FROM wechat_permissions WHERE openid = ?", [testData.openid]);
        console.log('✅ 测试数据已清理');
      } else {
        console.log('❌ 字段完整性测试失败');
      }
    } else {
      console.log('❌ 表验证失败');
    }

    console.log('\n🎉 微信权限表重建完成！');

  } catch (error) {
    console.error('💥 重建表失败:', error);
  }
}

// 如果直接运行此脚本
if (require.main === module) {
  recreateWechatTables().then(() => {
    console.log('\n✨ 脚本执行完毕');
    process.exit(0);
  }).catch(error => {
    console.error('脚本执行失败:', error);
    process.exit(1);
  });
}

module.exports = recreateWechatTables; 