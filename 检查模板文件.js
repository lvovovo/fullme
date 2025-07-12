const XLSX = require('xlsx');
const path = require('path');

// 检查模板文件内容
function checkTemplate() {
  console.log('📋 检查Excel模板文件内容...');
  
  const templatePath = path.join(__dirname, 'public', 'templates', '房间导入模板.xlsx');
  
  try {
    // 读取Excel文件
    const workbook = XLSX.readFile(templatePath);
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    
    // 转换为JSON
    const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
    
    console.log('📄 模板文件内容:');
    console.log('工作表名称:', sheetName);
    console.log('数据行数:', jsonData.length);
    
    if (jsonData.length > 0) {
      console.log('\n📋 标题行:');
      console.log('原始:', JSON.stringify(jsonData[0]));
      console.log('长度:', jsonData[0].length);
      
      // 检查每个标题的详细信息
      jsonData[0].forEach((header, index) => {
        console.log(`列${index + 1}: "${header}" (长度: ${header.length}, 编码: ${Buffer.from(header, 'utf8').toString('hex')})`);
      });
      
      console.log('\n📋 前端期望的标题:');
      const expectedHeaders = ['门店名称', '房间号', '状态'];
      expectedHeaders.forEach((header, index) => {
        console.log(`列${index + 1}: "${header}" (长度: ${header.length}, 编码: ${Buffer.from(header, 'utf8').toString('hex')})`);
      });
      
      console.log('\n🔍 标题匹配检查:');
      const isValidHeaders = expectedHeaders.every(header => jsonData[0].includes(header));
      console.log('匹配结果:', isValidHeaders);
      
      expectedHeaders.forEach(expected => {
        const found = jsonData[0].includes(expected);
        console.log(`"${expected}": ${found ? '✅' : '❌'}`);
      });
    }
    
    if (jsonData.length > 1) {
      console.log('\n📋 示例数据行:');
      for (let i = 1; i < Math.min(4, jsonData.length); i++) {
        console.log(`行${i}:`, JSON.stringify(jsonData[i]));
      }
    }
    
  } catch (error) {
    console.error('❌ 检查模板文件失败:', error);
  }
}

checkTemplate();
