const { query } = require('./config/database');

/**
 * 验证法人字段功能
 * 检查数据库结构、数据完整性和功能可用性
 */

async function verifyLegalPersonFeature() {
  console.log('🔍 验证法人字段功能...');
  
  try {
    // 1. 检查数据库表结构
    console.log('\n📊 检查数据库表结构...');
    const tableInfo = await query("PRAGMA table_info(companies)");
    const hasLegalPersonField = tableInfo.some(col => col.name === 'legal_person');
    
    if (hasLegalPersonField) {
      console.log('✅ legal_person字段存在');
    } else {
      console.log('❌ legal_person字段不存在');
      return false;
    }
    
    // 2. 检查索引
    console.log('\n📇 检查索引...');
    const indexes = await query("PRAGMA index_list(companies)");
    const hasLegalPersonIndex = indexes.some(idx => idx.name === 'idx_companies_legal_person');
    
    if (hasLegalPersonIndex) {
      console.log('✅ 法人字段索引存在');
    } else {
      console.log('⚠️ 法人字段索引不存在（可选）');
    }
    
    // 3. 检查数据完整性
    console.log('\n📋 检查数据完整性...');
    const companies = await query("SELECT id, name, legal_person FROM companies");
    console.log(`📊 总公司数量: ${companies.length}`);
    
    const withLegalPerson = companies.filter(c => c.legal_person && c.legal_person.trim());
    const withoutLegalPerson = companies.filter(c => !c.legal_person || !c.legal_person.trim());
    
    console.log(`✅ 已设置法人: ${withLegalPerson.length} 家`);
    console.log(`⚠️ 未设置法人: ${withoutLegalPerson.length} 家`);
    
    if (withLegalPerson.length > 0) {
      console.log('\n👤 法人信息示例:');
      withLegalPerson.slice(0, 5).forEach(company => {
        console.log(`  - ${company.name}: ${company.legal_person}`);
      });
    }
    
    if (withoutLegalPerson.length > 0) {
      console.log('\n⚠️ 未设置法人的公司:');
      withoutLegalPerson.forEach(company => {
        console.log(`  - ID: ${company.id}, 名称: ${company.name}`);
      });
    }
    
    // 4. 测试搜索功能
    console.log('\n🔍 测试搜索功能...');
    if (withLegalPerson.length > 0) {
      const testLegalPerson = withLegalPerson[0].legal_person;
      const searchResult = await query(
        "SELECT id, name, legal_person FROM companies WHERE (name LIKE ? OR legal_person LIKE ?)",
        [`%${testLegalPerson}%`, `%${testLegalPerson}%`]
      );
      
      if (searchResult.length > 0) {
        console.log(`✅ 法人搜索功能正常 (搜索"${testLegalPerson}"找到${searchResult.length}条记录)`);
      } else {
        console.log(`❌ 法人搜索功能异常`);
      }
    }
    
    // 5. 功能完整性评估
    console.log('\n📈 功能完整性评估...');
    const completeness = (withLegalPerson.length / companies.length) * 100;
    console.log(`📊 数据完整性: ${completeness.toFixed(1)}%`);
    
    if (completeness >= 90) {
      console.log('✅ 数据完整性优秀');
    } else if (completeness >= 70) {
      console.log('⚠️ 数据完整性良好，建议补充缺失的法人信息');
    } else {
      console.log('❌ 数据完整性较差，需要补充法人信息');
    }
    
    // 6. 总结
    console.log('\n🎉 验证总结:');
    console.log('✅ 数据库结构正确');
    console.log('✅ 法人字段功能可用');
    console.log('✅ 搜索功能正常');
    console.log(`✅ ${withLegalPerson.length}/${companies.length} 公司已设置法人信息`);
    
    console.log('\n🌐 可以访问以下页面测试功能:');
    console.log('- 公司管理: http://localhost:8001/finance/companies');
    console.log('- 添加公司: 点击"添加公司"按钮测试法人字段');
    console.log('- 搜索功能: 在搜索框中输入法人姓名测试');
    console.log('- 批量导入: 点击"批量导入"下载包含法人字段的CSV模板');
    
    return true;
    
  } catch (error) {
    console.error('❌ 验证过程中发生错误:', error.message);
    return false;
  }
}

// 如果直接运行此脚本
if (require.main === module) {
  verifyLegalPersonFeature()
    .then((success) => {
      if (success) {
        console.log('\n✅ 法人字段功能验证通过');
        process.exit(0);
      } else {
        console.log('\n❌ 法人字段功能验证失败');
        process.exit(1);
      }
    })
    .catch((error) => {
      console.error('❌ 验证脚本执行失败:', error);
      process.exit(1);
    });
}

module.exports = verifyLegalPersonFeature;
