// 创建Excel模板文件的脚本
const XLSX = require('xlsx');
const path = require('path');

function createExcelTemplate() {
  console.log('📋 创建Excel导入模板...');

  // 创建模板数据
  const templateData = [
    ['门店名称', '房间号', '状态'],
    ['珠海海印店', '101', 'available'],
    ['珠海海印店', '102', 'available'],
    ['珠海海印店', '103', 'maintenance'],
    ['珠海海印店', '201', 'available'],
    ['珠海海印店', '202', 'occupied'],
    ['深圳福田店', '301', 'available'],
    ['深圳福田店', '302', 'available'],
    ['深圳福田店', '303', 'out_of_order'],
    ['广州天河店', '401', 'available'],
    ['广州天河店', '402', 'maintenance']
  ];

  // 创建工作簿
  const wb = XLSX.utils.book_new();
  
  // 创建工作表
  const ws = XLSX.utils.aoa_to_sheet(templateData);
  
  // 设置列宽
  ws['!cols'] = [
    { wch: 15 }, // 门店名称
    { wch: 10 }, // 房间号
    { wch: 15 }  // 状态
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
    ['   - 数据从第二行开始'],
    [''],
    ['2. 字段说明：'],
    ['   - 门店名称：必填，如果门店不存在会自动创建'],
    ['   - 房间号：必填，同一门店内房间号不能重复'],
    ['   - 状态：可选，默认为available'],
    [''],
    ['3. 状态值说明：'],
    ['   - available：可用'],
    ['   - occupied：占用'],
    ['   - maintenance：维护'],
    ['   - out_of_order：故障'],
    [''],
    ['4. 注意事项：'],
    ['   - 导入成功后会自动为每个房间生成二维码'],
    ['   - 如果房间号已存在，会跳过该记录'],
    ['   - 建议一次导入不超过100条记录'],
    [''],
    ['5. 示例数据：'],
    ['   请参考"房间导入模板"工作表中的示例数据']
  ];
  
  const instructionWs = XLSX.utils.aoa_to_sheet(instructionData);
  instructionWs['!cols'] = [{ wch: 50 }];
  
  XLSX.utils.book_append_sheet(wb, instructionWs, '导入说明');
  
  // 保存文件
  const templatePath = path.join(__dirname, 'public', 'templates', '房间导入模板.xlsx');
  
  // 确保目录存在
  const fs = require('fs');
  const templateDir = path.dirname(templatePath);
  if (!fs.existsSync(templateDir)) {
    fs.mkdirSync(templateDir, { recursive: true });
  }
  
  XLSX.writeFile(wb, templatePath);
  
  console.log('✅ Excel模板创建成功！');
  console.log(`📁 文件位置: ${templatePath}`);
  console.log('');
  console.log('📋 模板包含：');
  console.log('  - 房间导入模板工作表（包含示例数据）');
  console.log('  - 导入说明工作表（详细使用说明）');
  console.log('');
  console.log('🚀 下一步：');
  console.log('  1. 将模板文件上传到服务器');
  console.log('  2. 在房间管理页面提供下载链接');
}

// 运行脚本
try {
  createExcelTemplate();
} catch (error) {
  console.error('❌ 创建模板失败:', error.message);
}
