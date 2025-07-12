const { query } = require('../config/database');

async function checkTableStructure() {
  console.log('🔍 检查数据库表结构...\n');

  try {
    // 首先检查表是否存在
    const tableExists = await query(`
      SELECT name FROM sqlite_master 
      WHERE type='table' AND name='wechat_permissions'
    `);
    
    console.log('wechat_permissions表存在检查:', tableExists);

    if (tableExists.length === 0) {
      console.log('❌ wechat_permissions表不存在，需要创建');
      await createTables();
    } else {
      console.log('✅ wechat_permissions表存在');
      
      // 尝试查询表中的第一条记录，看看有哪些字段
      try {
        const sample = await query("SELECT * FROM wechat_permissions LIMIT 1");
        console.log('表样本查询结果:', sample);
        
        // 尝试查询是否有nickname字段
        const hasNickname = await query("SELECT nickname FROM wechat_permissions LIMIT 1");
        console.log('✅ nickname字段存在');
      } catch (nicknameError) {
        if (nicknameError.message.includes('no such column: nickname')) {
          console.log('❌ nickname字段不存在，需要添加');
          await updateTableStructure();
        } else {
          console.log('查询nickname字段时出错:', nicknameError.message);
        }
      }
    }

  } catch (error) {
    console.error('检查表结构失败:', error);
  }
}

async function createTables() {
  console.log('🔧 创建数据库表...');
  
  try {
    // 重新运行初始化脚本
    await query(`
      CREATE TABLE IF NOT EXISTS wechat_permissions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        openid TEXT NOT NULL UNIQUE,
        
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
        
        FOREIGN KEY (store_id) REFERENCES stores(id)
      )
    `);
    
    console.log('✅ wechat_permissions表创建成功');
    
  } catch (error) {
    console.error('创建表失败:', error);
  }
}

async function updateTableStructure() {
  try {
    // 为wechat_permissions表添加新字段
    const newFields = [
      'nickname TEXT',
      'avatar_url TEXT',
      'gender INTEGER DEFAULT 0',
      'city TEXT',
      'province TEXT',
      'country TEXT'
    ];

    for (const field of newFields) {
      try {
        await query(`ALTER TABLE wechat_permissions ADD COLUMN ${field}`);
        console.log(`✅ 添加字段成功: ${field}`);
      } catch (error) {
        if (error.message.includes('duplicate column name')) {
          console.log(`⏭️  字段已存在: ${field.split(' ')[0]}`);
        } else {
          throw error;
        }
      }
    }

    // 为permission_requests表添加新字段
    const requestFields = [
      'nickname TEXT',
      'avatar_url TEXT'
    ];

    for (const field of requestFields) {
      try {
        await query(`ALTER TABLE permission_requests ADD COLUMN ${field}`);
        console.log(`✅ 添加字段成功: ${field}`);
      } catch (error) {
        if (error.message.includes('duplicate column name')) {
          console.log(`⏭️  字段已存在: ${field.split(' ')[0]}`);
        } else {
          throw error;
        }
      }
    }

    console.log('\n🎉 数据库表结构更新完成！');

  } catch (error) {
    console.error('更新表结构失败:', error);
    throw error;
  }
}

// 如果直接运行此脚本
if (require.main === module) {
  checkTableStructure().then(() => {
    console.log('\n✨ 脚本执行完毕');
    process.exit(0);
  }).catch(error => {
    console.error('脚本执行失败:', error);
    process.exit(1);
  });
}

module.exports = { checkTableStructure, updateTableStructure }; 