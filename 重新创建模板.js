const XLSX = require('xlsx');
const path = require('path');
const fs = require('fs');

function createNewTemplate() {
  console.log('🔄 重新创建Excel模板...');
  
  // 创建模板数据 - 确保标题完全匹配
  const templateData = [
    ['门店名称', '房间号', '状态'],
    ['珠海海印店', '101', 'available'],
    ['珠海海印店', '102', 'available'],
    ['珠海海印店', '103', 'maintenance'],
    ['深圳福田店', '201', 'available'],
    ['深圳福田店', '202', 'occupied'],
    ['广州天河店', '301', 'available']
  ];
  
  // 创建工作簿
  const wb = XLSX.utils.book_new();
  
  // 创建工作表
  const ws = XLSX.utils.aoa_to_sheet(templateData);
  
  // 设置列宽
  ws['!cols'] = [
    { wch: 15 }, // 门店名称
    { wch: 10 }, // 房间号
    { wch: 12 }  // 状态
  ];
  
  // 添加工作表到工作簿
  XLSX.utils.book_append_sheet(wb, ws, '房间导入模板');
  
  // 创建说明工作表
  const instructionData = [
    ['房间批量导入说明'],
    [''],
    ['1. 文件格式要求：'],
    ['   - 支持Excel文件格式（.xlsx, .xls）'],
    ['   - 第一行必须为标题行：门店名称、房间号、状态'],
    [''],
    ['2. 数据要求：'],
    ['   - 门店名称：不能为空，如果门店不存在会自动创建'],
    ['   - 房间号：不能为空，同一门店内房间号不能重复'],
    ['   - 状态：可选值为 available、occupied、maintenance、out_of_order'],
    ['   - 如果状态为空，默认为 available'],
    [''],
    ['3. 示例数据：'],
    ['   门店名称    房间号    状态'],
    ['   珠海海印店   101      available'],
    ['   珠海海印店   102      maintenance'],
    ['   深圳福田店   201      available'],
    [''],
    ['4. 注意事项：'],
    ['   - 导入成功后会自动为每个房间生成二维码'],
    ['   - 如果门店不存在，系统会自动创建'],
    ['   - 重复的房间号会被跳过']
  ];
  
  const instructionWs = XLSX.utils.aoa_to_sheet(instructionData);
  instructionWs['!cols'] = [{ wch: 50 }];
  
  XLSX.utils.book_append_sheet(wb, instructionWs, '导入说明');
  
  // 保存文件
  const templatePath = path.join(__dirname, 'public', 'templates', '房间导入模板.xlsx');
  
  // 确保目录存在
  const templateDir = path.dirname(templatePath);
  if (!fs.existsSync(templateDir)) {
    fs.mkdirSync(templateDir, { recursive: true });
  }
  
  // 删除旧文件（如果存在）
  if (fs.existsSync(templatePath)) {
    fs.unlinkSync(templatePath);
    console.log('🗑️ 删除旧模板文件');
  }
  
  XLSX.writeFile(wb, templatePath);
  
  console.log('✅ 新模板创建成功！');
  console.log(`📁 文件位置: ${templatePath}`);
  
  // 验证新创建的文件
  console.log('\n🔍 验证新文件...');
  try {
    const testWorkbook = XLSX.readFile(templatePath);
    const testSheetName = testWorkbook.SheetNames[0];
    const testWorksheet = testWorkbook.Sheets[testSheetName];
    const testJsonData = XLSX.utils.sheet_to_json(testWorksheet, { header: 1 });
    
    console.log('标题行:', JSON.stringify(testJsonData[0]));
    
    const expectedHeaders = ['门店名称', '房间号', '状态'];
    const isValid = expectedHeaders.every(header => testJsonData[0].includes(header));
    console.log('验证结果:', isValid ? '✅ 通过' : '❌ 失败');
    
  } catch (error) {
    console.error('❌ 验证失败:', error);
  }
}

createNewTemplate();
