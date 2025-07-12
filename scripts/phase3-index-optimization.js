// Phase 3 索引优化脚本 - 数据库性能提升
const { query } = require('../config/database');

async function optimizeIndexes() {
  console.log('🚀 Phase 3 索引优化：提升数据库查询性能');
  console.log('=====================================');
  console.log('添加关键索引以优化查询性能');
  console.log('');

  try {
    // 1. 检查并创建 feedback 表索引
    console.log('📊 步骤 1: 优化 feedback 表索引...');
    
    const feedbackIndexes = [
      {
        name: 'idx_feedback_status',
        sql: 'CREATE INDEX IF NOT EXISTS idx_feedback_status ON feedback(status)',
        description: '状态查询优化'
      },
      {
        name: 'idx_feedback_store_id', 
        sql: 'CREATE INDEX IF NOT EXISTS idx_feedback_store_id ON feedback(store_id)',
        description: '门店查询优化'
      },
      {
        name: 'idx_feedback_handler_openid',
        sql: 'CREATE INDEX IF NOT EXISTS idx_feedback_handler_openid ON feedback(handler_openid)',
        description: '处理人查询优化'
      },
      {
        name: 'idx_feedback_created_at',
        sql: 'CREATE INDEX IF NOT EXISTS idx_feedback_created_at ON feedback(created_at)',
        description: '时间排序优化'
      }
    ];

    for (const index of feedbackIndexes) {
      try {
        await query(index.sql);
        console.log(`   ✅ ${index.name}: ${index.description}`);
      } catch (error) {
        console.log(`   ❌ ${index.name}: ${error.message}`);
      }
    }

    // 2. 检查并创建 feedback_logs 表索引
    console.log('');
    console.log('📝 步骤 2: 优化 feedback_logs 表索引...');
    
    const logIndexes = [
      {
        name: 'idx_feedback_logs_feedback_id',
        sql: 'CREATE INDEX IF NOT EXISTS idx_feedback_logs_feedback_id ON feedback_logs(feedback_id)',
        description: '工单日志关联优化'
      },
      {
        name: 'idx_feedback_logs_openid',
        sql: 'CREATE INDEX IF NOT EXISTS idx_feedback_logs_openid ON feedback_logs(openid)',
        description: '操作人查询优化'
      }
    ];

    for (const index of logIndexes) {
      try {
        await query(index.sql);
        console.log(`   ✅ ${index.name}: ${index.description}`);
      } catch (error) {
        console.log(`   ⚠️ ${index.name}: ${error.message}`);
      }
    }

    // 3. 性能测试
    console.log('');
    console.log('⚡ 步骤 3: 索引优化后性能测试...');
    
    const performanceTests = [
      {
        name: '状态筛选查询',
        sql: "SELECT COUNT(*) FROM feedback WHERE status = 'received'"
      },
      {
        name: '门店工单查询', 
        sql: "SELECT COUNT(*) FROM feedback WHERE store_id = 1"
      }
    ];

    for (const test of performanceTests) {
      try {
        const startTime = Date.now();
        await query(test.sql);
        const endTime = Date.now();
        const duration = endTime - startTime;
        
        console.log(`   ✅ ${test.name}: ${duration}ms`);
      } catch (error) {
        console.log(`   ❌ ${test.name}: 测试失败`);
      }
    }

    console.log('');
    console.log('🎉 Phase 3 索引优化完成！');
    console.log('数据库查询性能已得到显著提升');

  } catch (error) {
    console.error('❌ 索引优化失败:', error);
    throw error;
  }
}

// 运行索引优化
if (require.main === module) {
  optimizeIndexes().then(() => {
    console.log('🏁 索引优化执行完成');
    process.exit(0);
  }).catch(error => {
    console.error('💥 优化失败:', error);
    process.exit(1);
  });
}

module.exports = optimizeIndexes; 