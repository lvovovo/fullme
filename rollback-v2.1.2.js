const fs = require('fs');
const path = require('path');

/**
 * 回滚到 v2.1.2 - 财务管理法人字段增强版
 * 版本：v2.1.2
 * 日期：2025-01-10
 */

async function rollbackToV212() {
  console.log('🔄 回滚到 v2.1.2 - 财务管理法人字段增强版...');
  
  try {
    // 1. 运行数据库迁移脚本
    console.log('📊 执行数据库迁移...');
    const migrateLegalPerson = require('./database/migrate-add-legal-person');
    await migrateLegalPerson();
    
    // 2. 更新示例法人数据
    console.log('👤 更新示例法人数据...');
    const updateSampleLegalPersons = require('./database/update-sample-legal-persons');
    await updateSampleLegalPersons();
    
    console.log('✅ 回滚完成！');
    console.log('');
    console.log('📋 v2.1.2版本功能：');
    console.log('- ✅ 公司管理支持法人代表字段');
    console.log('- ✅ 搜索功能支持法人名称');
    console.log('- ✅ 批量导入支持法人字段');
    console.log('- ✅ 表单验证法人字段必填');
    console.log('- ✅ 完整的错误处理');
    console.log('');
    console.log('🌐 访问地址：');
    console.log('- 公司管理：http://localhost:8001/finance/companies');
    console.log('- 添加管理员：http://localhost:8001/admin/add-manager');
    console.log('- 管理员列表：http://localhost:8001/admin/managers');
    console.log('');
    console.log('📊 数据库变更：');
    console.log('- 添加了legal_person字段到companies表');
    console.log('- 创建了法人字段索引');
    console.log('- 为14家公司设置了示例法人信息');
    
  } catch (error) {
    console.error('❌ 回滚失败:', error.message);
    throw error;
  }
}

// 如果直接运行此脚本
if (require.main === module) {
  rollbackToV212()
    .then(() => {
      console.log('✅ 回滚脚本执行完成');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ 回滚脚本执行失败:', error);
      process.exit(1);
    });
}

module.exports = rollbackToV212;
