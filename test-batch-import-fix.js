const fs = require('fs');
const path = require('path');

// 创建测试CSV文件
const testCsvContent = `name,legal_person,registered_capital,balance,shareholder1_name,shareholder1_share,shareholder1_paid,shareholder2_name,shareholder2_share,shareholder2_paid
测试科技有限公司,张三,1000000,500000,张三,60,600000,李四,40,400000
云端信息技术有限公司,李明,2000000,800000,李明,70,1400000,王五,30,600000
创新软件开发公司,王强,500000,200000,王强,80,400000,赵六,20,100000`;

// 保存测试CSV文件
const csvFilePath = path.join(__dirname, 'test-companies.csv');
fs.writeFileSync(csvFilePath, testCsvContent, 'utf8');

console.log('✅ 测试CSV文件已创建:', csvFilePath);
console.log('\n📋 测试数据内容:');
console.log('1. 测试科技有限公司 - 注册资本: ¥1,000,000, 余额: ¥500,000');
console.log('   股东: 张三(60%, ¥600,000), 李四(40%, ¥400,000)');
console.log('2. 云端信息技术有限公司 - 注册资本: ¥2,000,000, 余额: ¥800,000');
console.log('   股东: 李明(70%, ¥1,400,000), 王五(30%, ¥600,000)');
console.log('3. 创新软件开发公司 - 注册资本: ¥500,000, 余额: ¥200,000');
console.log('   股东: 王强(80%, ¥400,000), 赵六(20%, ¥100,000)');

console.log('\n🔧 测试步骤:');
console.log('1. 打开浏览器访问: http://localhost:3000/finance/companies');
console.log('2. 点击"批量导入"按钮');
console.log('3. 选择刚创建的test-companies.csv文件');
console.log('4. 点击"开始导入"');
console.log('5. 检查导入后的公司列表，确认注册资本和余额正确显示');
console.log('6. 点击"股东"按钮查看股东信息是否正确导入');

console.log('\n✨ 预期结果:');
console.log('- 公司列表中应显示正确的注册资本和余额（不再是¥0）');
console.log('- 股东信息应正确关联到对应公司');
console.log('- 批量删除功能应可用（选择公司后显示批量删除按钮）');
