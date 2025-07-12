// Phase 2 数据库升级脚本 - 添加微信处理人相关字段
const { query } = require('../config/database');

async function upgradeDatabase() {
  console.log('🔧 Phase 2 数据库升级');
  console.log('=====================================');
  console.log('添加：微信处理人相关字段到feedback表');
  console.log('');

  try {
    // 检查当前表结构
    console.log('🔍 检查当前feedback表结构...');
    const tableInfo = await query(`
      SELECT COLUMN_NAME, DATA_TYPE, IS_NULLABLE, COLUMN_DEFAULT 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_NAME = 'feedback' 
      ORDER BY ORDINAL_POSITION
    `);
    console.log('   现有字段:', tableInfo.map(col => col.COLUMN_NAME).join(', '));
    
    // 检查是否已经有handler_openid字段
    const hasHandlerOpenid = tableInfo.some(col => col.COLUMN_NAME === 'handler_openid');
    const hasHandlerName = tableInfo.some(col => col.COLUMN_NAME === 'handler_name');
    const hasHandledAt = tableInfo.some(col => col.COLUMN_NAME === 'handled_at');
    const hasCompletedAt = tableInfo.some(col => col.COLUMN_NAME === 'completed_at');
    
    console.log('');
    console.log('🔍 字段检查结果:');
    console.log('   handler_openid:', hasHandlerOpenid ? '✅ 已存在' : '❌ 缺失');
    console.log('   handler_name:', hasHandlerName ? '✅ 已存在' : '❌ 缺失');
    console.log('   handled_at:', hasHandledAt ? '✅ 已存在' : '❌ 缺失');
    console.log('   completed_at:', hasCompletedAt ? '✅ 已存在' : '❌ 缺失');
    
    let needsUpgrade = false;
    
    // 添加缺失的字段
    if (!hasHandlerOpenid) {
      console.log('');
      console.log('📝 添加handler_openid字段...');
      await query(`
        ALTER TABLE feedback 
        ADD COLUMN handler_openid VARCHAR(100) NULL COMMENT '处理人OpenID'
      `);
      console.log('   ✅ handler_openid字段添加成功');
      needsUpgrade = true;
    }
    
    if (!hasHandlerName) {
      console.log('');
      console.log('📝 添加handler_name字段...');
      await query(`
        ALTER TABLE feedback 
        ADD COLUMN handler_name VARCHAR(50) NULL COMMENT '处理人姓名'
      `);
      console.log('   ✅ handler_name字段添加成功');
      needsUpgrade = true;
    }
    
    if (!hasHandledAt) {
      console.log('');
      console.log('📝 添加handled_at字段...');
      await query(`
        ALTER TABLE feedback 
        ADD COLUMN handled_at TIMESTAMP NULL COMMENT '接单时间'
      `);
      console.log('   ✅ handled_at字段添加成功');
      needsUpgrade = true;
    }
    
    if (!hasCompletedAt) {
      console.log('');
      console.log('📝 添加completed_at字段...');
      await query(`
        ALTER TABLE feedback 
        ADD COLUMN completed_at TIMESTAMP NULL COMMENT '完成时间'
      `);
      console.log('   ✅ completed_at字段添加成功');
      needsUpgrade = true;
    }
    
    // 修改status字段支持closed状态（如果需要）
    try {
      console.log('');
      console.log('📝 更新status字段支持更多状态...');
      await query(`
        ALTER TABLE feedback 
        MODIFY COLUMN status ENUM('received', 'processing', 'completed', 'closed') DEFAULT 'received' COMMENT '反馈状态'
      `);
      console.log('   ✅ status字段更新成功');
      needsUpgrade = true;
    } catch (error) {
      if (error.message.includes('Duplicate column name') || error.message.includes('already exists')) {
        console.log('   ℹ️ status字段已是最新版本');
      } else {
        console.log('   ⚠️ status字段更新失败:', error.message);
      }
    }
    
    // 创建feedback_logs表（如果不存在）
    console.log('');
    console.log('📝 创建反馈日志表...');
    try {
      await query(`
        CREATE TABLE IF NOT EXISTS feedback_logs (
          id INT PRIMARY KEY AUTO_INCREMENT,
          feedback_id INT NOT NULL COMMENT '反馈ID',
          operator_openid VARCHAR(100) NOT NULL COMMENT '操作人OpenID',
          operator_name VARCHAR(50) NULL COMMENT '操作人姓名',
          action VARCHAR(50) NOT NULL COMMENT '操作类型',
          old_status VARCHAR(20) NULL COMMENT '原状态',
          new_status VARCHAR(20) NULL COMMENT '新状态',
          remarks TEXT COMMENT '操作备注',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '操作时间',
          
          INDEX idx_feedback_id (feedback_id),
          INDEX idx_operator_openid (operator_openid),
          INDEX idx_action (action),
          INDEX idx_created_at (created_at),
          
          FOREIGN KEY (feedback_id) REFERENCES feedback(id) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='反馈处理日志表'
      `);
      console.log('   ✅ feedback_logs表创建成功');
      needsUpgrade = true;
    } catch (error) {
      if (error.message.includes('already exists')) {
        console.log('   ℹ️ feedback_logs表已存在');
      } else {
        console.log('   ⚠️ feedback_logs表创建失败:', error.message);
      }
    }
    
    // 检查升级后的表结构
    console.log('');
    console.log('🔍 升级后的feedback表结构:');
    const newTableInfo = await query(`
      SELECT COLUMN_NAME, DATA_TYPE, IS_NULLABLE, COLUMN_DEFAULT, COLUMN_COMMENT 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_NAME = 'feedback' 
      ORDER BY ORDINAL_POSITION
    `);
    newTableInfo.forEach(col => {
      console.log(`   ${col.COLUMN_NAME}: ${col.DATA_TYPE} ${col.IS_NULLABLE === 'NO' ? 'NOT NULL' : 'NULL'} ${col.COLUMN_DEFAULT ? `DEFAULT ${col.COLUMN_DEFAULT}` : ''} ${col.COLUMN_COMMENT ? `// ${col.COLUMN_COMMENT}` : ''}`);
    });
    
    if (needsUpgrade) {
      console.log('');
      console.log('🎉 数据库升级完成！');
      console.log('=====================================');
      console.log('✅ 成功添加Phase 2所需的数据库字段');
      console.log('📱 现在可以支持微信处理人功能');
      console.log('🔄 支持工单状态变更和处理日志');
      console.log('');
      console.log('🚀 Ready to test Phase 2 functionality!');
    } else {
      console.log('');
      console.log('ℹ️ 数据库已是最新版本，无需升级');
    }
    
  } catch (error) {
    console.error('❌ 数据库升级失败:', error.message);
    console.log('');
    console.log('🔧 可能的解决方案:');
    console.log('   1. 确保数据库连接正常');
    console.log('   2. 检查数据库用户权限');
    console.log('   3. 确保feedback表存在');
    console.log('   4. 检查数据库配置');
    console.log('');
    console.log('💡 如果使用SQLite，可能需要使用不同的SQL语法');
  }
}

// 运行升级
console.log('🚀 启动 Phase 2 数据库升级...');
console.log('时间:', new Date().toLocaleString('zh-CN'));
console.log('');

upgradeDatabase(); 