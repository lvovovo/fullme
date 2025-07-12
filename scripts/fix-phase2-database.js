// Phase 2 数据库修复脚本
const { query } = require('../config/database');

async function fixPhase2Database() {
  console.log('🔧 修复 Phase 2 数据库结构...');
  
  try {
    // 1. 检查feedback_logs表结构
    console.log('📊 检查feedback_logs表结构...');
    
    try {
      const result = await query('PRAGMA table_info(feedback_logs)');
      const columnNames = Array.isArray(result) ? result.map(col => col.name) : [];
      console.log('   当前字段:', columnNames.join(', '));
      
      // 检查是否缺少operator_name字段
      const hasOperatorName = columnNames.includes('operator_name');
      
      if (!hasOperatorName) {
        console.log('   ❌ 缺少operator_name字段，正在添加...');
        await query('ALTER TABLE feedback_logs ADD COLUMN operator_name TEXT');
        console.log('   ✅ operator_name字段添加成功');
      } else {
        console.log('   ✅ operator_name字段已存在');
      }
      
    } catch (error) {
      console.log('   📋 feedback_logs表不存在，正在创建...');
      await query(`
        CREATE TABLE IF NOT EXISTS feedback_logs (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          feedback_id INTEGER NOT NULL,
          openid TEXT,
          operator_name TEXT,
          action TEXT NOT NULL,
          old_status TEXT,
          new_status TEXT,
          remarks TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (feedback_id) REFERENCES feedback(id)
        )
      `);
      console.log('   ✅ feedback_logs表创建成功');
    }

    // 2. 检查feedback表是否有所需字段
    console.log('');
    console.log('📊 检查feedback表结构...');
    const feedbackResult = await query('PRAGMA table_info(feedback)');
    const feedbackColumns = Array.isArray(feedbackResult) ? feedbackResult : [];
    const feedbackColumnNames = feedbackColumns.map(col => col.name);
    console.log('   当前字段:', feedbackColumnNames.join(', '));
    
    const requiredFields = ['handler_openid', 'handler_name', 'handled_at', 'completed_at'];
    
    for (const field of requiredFields) {
      const hasField = feedbackColumnNames.includes(field);
      if (!hasField) {
        console.log(`   ❌ 缺少${field}字段，正在添加...`);
        let fieldType = 'TEXT';
        if (field.includes('_at')) {
          fieldType = 'TIMESTAMP';
        }
        await query(`ALTER TABLE feedback ADD COLUMN ${field} ${fieldType}`);
        console.log(`   ✅ ${field}字段添加成功`);
      } else {
        console.log(`   ✅ ${field}字段已存在`);
      }
    }

    // 3. 验证表结构
    console.log('');
    console.log('🔍 验证修复后的表结构...');
    
    const finalFeedbackResult = await query('PRAGMA table_info(feedback)');
    const finalLogsResult = await query('PRAGMA table_info(feedback_logs)');
    
    const finalFeedbackColumns = Array.isArray(finalFeedbackResult) ? finalFeedbackResult : [];
    const finalLogsColumns = Array.isArray(finalLogsResult) ? finalLogsResult : [];
    
    console.log('');
    console.log('📋 feedback表字段:', finalFeedbackColumns.map(col => col.name).join(', '));
    console.log('📋 feedback_logs表字段:', finalLogsColumns.map(col => col.name).join(', '));
    
    // 4. 创建必要的索引
    console.log('');
    console.log('🚀 创建数据库索引...');
    
    const indexes = [
      'CREATE INDEX IF NOT EXISTS idx_feedback_status ON feedback(status)',
      'CREATE INDEX IF NOT EXISTS idx_feedback_store_id ON feedback(store_id)', 
      'CREATE INDEX IF NOT EXISTS idx_feedback_handler_openid ON feedback(handler_openid)',
      'CREATE INDEX IF NOT EXISTS idx_feedback_logs_feedback_id ON feedback_logs(feedback_id)',
      'CREATE INDEX IF NOT EXISTS idx_feedback_logs_openid ON feedback_logs(openid)'
    ];
    
    for (const indexSql of indexes) {
      try {
        await query(indexSql);
        console.log('   ✅ 索引创建成功:', indexSql.split(' ')[5]);
      } catch (error) {
        console.log('   ⚠️ 索引创建跳过:', error.message);
      }
    }

    console.log('');
    console.log('🎉 Phase 2 数据库修复完成！');
    console.log('现在可以正常运行测试: node scripts/test-phase2-complete.js');

  } catch (error) {
    console.error('❌ 数据库修复失败:', error);
    throw error;
  }
}

// 运行修复
if (require.main === module) {
  fixPhase2Database().then(() => {
    console.log('🏁 数据库修复完成');
    process.exit(0);
  }).catch(error => {
    console.error('💥 修复失败:', error);
    process.exit(1);
  });
}

module.exports = fixPhase2Database; 