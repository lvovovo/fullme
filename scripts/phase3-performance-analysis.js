// Phase 3 性能分析脚本 - 数据结构调整优化
const { query } = require('../config/database');
const Feedback = require('../models/Feedback');
const WechatPermission = require('../models/WechatPermission');

async function analyzePerformance() {
  console.log('🔍 Phase 3 性能分析：数据结构调整优化');
  console.log('=====================================');
  console.log('分析数据库查询性能和优化机会');
  console.log('');

  try {
    // 1. 分析数据库表结构和大小
    console.log('📊 步骤 1: 数据库表结构分析...');
    
    const tables = ['feedback', 'feedback_logs', 'wechat_permissions', 'stores', 'rooms'];
    const tableStats = {};
    
    for (const table of tables) {
      try {
        const countResult = await query(`SELECT COUNT(*) as count FROM ${table}`);
        const count = countResult[0].count;
        
        const structure = await query(`PRAGMA table_info(${table})`);
        const indexes = await query(`PRAGMA index_list(${table})`);
        
        tableStats[table] = {
          rowCount: count,
          columnCount: structure.length,
          indexCount: indexes.length,
          columns: structure.map(col => col.name),
          indexes: indexes.map(idx => idx.name)
        };
        
        console.log(`   📋 ${table}: ${count} 行, ${structure.length} 字段, ${indexes.length} 索引`);
        
      } catch (error) {
        console.log(`   ⚠️ ${table}: 表不存在或访问错误`);
        tableStats[table] = { error: error.message };
      }
    }

    // 2. 查询性能测试
    console.log('');
    console.log('⚡ 步骤 2: 查询性能测试...');
    
    const performanceTests = [
      {
        name: '工单列表查询（无筛选）',
        query: 'SELECT * FROM feedback LIMIT 10',
        category: 'basic'
      },
      {
        name: '工单列表查询（按状态筛选）', 
        query: "SELECT * FROM feedback WHERE status = 'received' LIMIT 10",
        category: 'filtered'
      },
      {
        name: '工单详情查询（含关联）',
        query: `SELECT f.*, r.room_number, s.name as store_name 
                FROM feedback f 
                LEFT JOIN rooms r ON f.room_id = r.id 
                LEFT JOIN stores s ON r.store_id = s.id 
                LIMIT 10`,
        category: 'joined'
      },
      {
        name: '权限验证查询',
        query: "SELECT * FROM wechat_permissions WHERE openid = 'test' AND status = 'approved'",
        category: 'permission'
      },
      {
        name: '门店统计查询',
        query: `SELECT s.name, COUNT(f.id) as feedback_count 
                FROM stores s 
                LEFT JOIN rooms r ON s.id = r.store_id 
                LEFT JOIN feedback f ON r.id = f.room_id 
                GROUP BY s.id, s.name`,
        category: 'analytics'
      }
    ];

    const performanceResults = {};
    
    for (const test of performanceTests) {
      try {
        const startTime = Date.now();
        await query(test.query);
        const endTime = Date.now();
        const duration = endTime - startTime;
        
        performanceResults[test.name] = {
          duration: duration,
          category: test.category,
          status: 'success'
        };
        
        console.log(`   ✅ ${test.name}: ${duration}ms`);
        
      } catch (error) {
        performanceResults[test.name] = {
          duration: -1,
          category: test.category,
          status: 'error',
          error: error.message
        };
        
        console.log(`   ❌ ${test.name}: 错误 - ${error.message}`);
      }
    }

    // 3. 慢查询识别
    console.log('');
    console.log('🐌 步骤 3: 慢查询识别...');
    
    const slowQueries = Object.entries(performanceResults)
      .filter(([name, result]) => result.duration > 50)
      .sort(([,a], [,b]) => b.duration - a.duration);
    
    if (slowQueries.length > 0) {
      console.log('   发现慢查询:');
      slowQueries.forEach(([name, result]) => {
        console.log(`   🔴 ${name}: ${result.duration}ms`);
      });
    } else {
      console.log('   ✅ 未发现明显慢查询（>50ms）');
    }

    // 4. 索引优化建议
    console.log('');
    console.log('🚀 步骤 4: 索引优化建议...');
    
    const indexRecommendations = [
      {
        table: 'feedback',
        field: 'status',
        reason: '经常按状态筛选工单',
        priority: 'high'
      },
      {
        table: 'feedback', 
        field: 'store_id',
        reason: '经常按门店查询工单',
        priority: 'high'
      },
      {
        table: 'feedback',
        field: 'handler_openid',
        reason: '查询处理人的工单',
        priority: 'medium'
      },
      {
        table: 'feedback',
        field: 'created_at',
        reason: '按时间排序和筛选',
        priority: 'medium'
      },
      {
        table: 'wechat_permissions',
        field: 'openid',
        reason: '权限验证查询',
        priority: 'high'
      },
      {
        table: 'feedback_logs',
        field: 'feedback_id',
        reason: '查询工单操作日志',
        priority: 'medium'
      }
    ];

    // 检查现有索引
    for (const rec of indexRecommendations) {
      const existingIndexes = tableStats[rec.table]?.indexes || [];
      const hasIndex = existingIndexes.some(idx => 
        idx.includes(rec.field) || idx.includes(`idx_${rec.table}_${rec.field}`)
      );
      
      if (!hasIndex) {
        console.log(`   📝 建议添加索引: ${rec.table}.${rec.field} (${rec.priority}优先级)`);
        console.log(`      原因: ${rec.reason}`);
      } else {
        console.log(`   ✅ 已存在索引: ${rec.table}.${rec.field}`);
      }
    }

    // 5. 数据增长预测
    console.log('');
    console.log('📈 步骤 5: 数据增长预测...');
    
    const feedbackCount = tableStats.feedback?.rowCount || 0;
    const logCount = tableStats.feedback_logs?.rowCount || 0;
    const permissionCount = tableStats.wechat_permissions?.rowCount || 0;
    
    console.log(`   当前数据量:`);
    console.log(`   📋 工单数量: ${feedbackCount}`);
    console.log(`   📝 日志数量: ${logCount}`);
    console.log(`   👥 权限数量: ${permissionCount}`);
    
    // 预测6个月后的数据量（假设每月增长20%）
    const monthlyGrowth = 1.2;
    const months = 6;
    const predictedFeedback = Math.round(feedbackCount * Math.pow(monthlyGrowth, months));
    const predictedLogs = Math.round(logCount * Math.pow(monthlyGrowth, months));
    
    console.log(`   预测6个月后:`);
    console.log(`   📋 工单数量: ${predictedFeedback} (+${predictedFeedback - feedbackCount})`);
    console.log(`   📝 日志数量: ${predictedLogs} (+${predictedLogs - logCount})`);

    // 6. 优化建议汇总
    console.log('');
    console.log('💡 步骤 6: 优化建议汇总...');
    console.log('=====================================');
    
    const recommendations = [
      '1. 🏗️ 数据库结构优化:',
      '   - 添加复合索引 (store_id, status, created_at)',
      '   - 添加权限查询索引 (openid, status)',
      '   - 考虑分区表结构（当数据量>10万时）',
      '',
      '2. 🚀 查询优化:',
      '   - 实现查询结果缓存',
      '   - 优化JOIN查询，减少N+1问题',
      '   - 使用预编译语句',
      '',
      '3. 💾 缓存策略:',
      '   - 实现Redis缓存层',
      '   - 缓存热点数据（权限、门店信息）',
      '   - 实现缓存失效机制',
      '',
      '4. 📊 监控和预警:',
      '   - 实现查询性能监控',
      '   - 设置慢查询告警',
      '   - 数据增长趋势监控'
    ];
    
    recommendations.forEach(rec => console.log(rec));
    
    // 7. 生成优化脚本建议
    console.log('');
    console.log('🛠️ 下一步执行建议:');
    console.log('=====================================');
    console.log('1. 运行索引优化: node scripts/phase3-index-optimization.js');
    console.log('2. 实现缓存层: node scripts/phase3-cache-implementation.js');
    console.log('3. 查询优化: node scripts/phase3-query-optimization.js');
    console.log('4. 性能测试: node scripts/phase3-performance-test.js');
    
    return {
      tableStats,
      performanceResults,
      slowQueries,
      indexRecommendations,
      dataGrowth: {
        current: { feedbackCount, logCount, permissionCount },
        predicted: { feedbackCount: predictedFeedback, logCount: predictedLogs }
      }
    };

  } catch (error) {
    console.error('❌ 性能分析失败:', error);
    throw error;
  }
}

// 运行性能分析
if (require.main === module) {
  analyzePerformance().then((results) => {
    console.log('');
    console.log('🏁 Phase 3 性能分析完成');
    console.log('分析结果已保存，可开始具体优化实施');
    process.exit(0);
  }).catch(error => {
    console.error('💥 分析失败:', error);
    process.exit(1);
  });
}

module.exports = analyzePerformance; 