const XLSX = require('xlsx');
const path = require('path');
const fs = require('fs');

// 模拟前端的Excel读取过程
function testExcelReading() {
  console.log('🧪 测试Excel读取过程...');
  
  const templatePath = path.join(__dirname, 'public', 'templates', '房间导入模板.xlsx');
  
  try {
    // 模拟前端的读取方式
    const fileBuffer = fs.readFileSync(templatePath);
    const data = new Uint8Array(fileBuffer);
    const workbook = XLSX.read(data, { type: 'array' });
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
    
    console.log('📄 读取结果:');
    console.log('工作表名称:', sheetName);
    console.log('数据行数:', jsonData.length);
    
    if (jsonData.length < 2) {
      console.log('❌ 文件内容不足，至少需要标题行和一行数据');
      return;
    }
    
    const headers = jsonData[0];
    const rows = jsonData.slice(1);
    
    console.log('\n📋 标题行分析:');
    console.log('headers:', JSON.stringify(headers));
    console.log('headers类型:', typeof headers);
    console.log('headers长度:', headers.length);
    
    // 验证标题行
    const expectedHeaders = ['门店名称', '房间号', '状态'];
    console.log('\n🔍 验证过程:');
    console.log('expectedHeaders:', JSON.stringify(expectedHeaders));
    
    // 逐个检查
    expectedHeaders.forEach((expected, index) => {
      const found = headers.includes(expected);
      console.log(`检查 "${expected}": ${found ? '✅' : '❌'}`);
      
      if (!found) {
        console.log(`  在headers中查找: ${JSON.stringify(headers)}`);
        // 检查是否有相似的
        headers.forEach((header, i) => {
          if (header && header.toString().trim() === expected) {
            console.log(`  找到相似项在位置${i}: "${header}" (类型: ${typeof header})`);
          }
        });
      }
    });
    
    const isValidHeaders = expectedHeaders.every(header => headers.includes(header));
    console.log('\n✅ 最终验证结果:', isValidHeaders);
    
    if (!isValidHeaders) {
      console.log('❌ 文件格式不正确，请确保包含：门店名称、房间号、状态 列');
      return;
    }
    
    console.log('\n📋 数据行预览:');
    rows.slice(0, 3).forEach((row, index) => {
      console.log(`行${index + 1}:`, JSON.stringify(row));
    });
    
  } catch (error) {
    console.error('❌ 测试失败:', error);
  }
}

testExcelReading();
