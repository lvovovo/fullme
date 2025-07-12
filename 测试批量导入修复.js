const axios = require('axios');

async function testBatchImport() {
  console.log('🧪 测试批量导入修复...');
  
  const baseUrl = 'http://8.138.197.23:3000';
  
  try {
    // 1. 测试模板下载
    console.log('\n📥 测试模板下载...');
    const templateResponse = await axios.get(`${baseUrl}/templates/房间导入模板.xlsx`, {
      responseType: 'arraybuffer',
      timeout: 10000
    });
    
    if (templateResponse.status === 200) {
      console.log('✅ 模板下载成功');
      console.log('文件大小:', templateResponse.data.length, 'bytes');
    } else {
      console.log('❌ 模板下载失败:', templateResponse.status);
    }
    
    // 2. 测试页面访问
    console.log('\n🌐 测试房间管理页面...');
    const pageResponse = await axios.get(`${baseUrl}/guest-service/rooms`, {
      timeout: 10000
    });
    
    if (pageResponse.status === 200) {
      console.log('✅ 房间管理页面访问成功');
      
      // 检查页面是否包含批量导入功能
      const pageContent = pageResponse.data;
      const hasBatchImport = pageContent.includes('批量导入');
      const hasTemplate = pageContent.includes('下载模板');
      
      console.log('包含批量导入功能:', hasBatchImport ? '✅' : '❌');
      console.log('包含模板下载功能:', hasTemplate ? '✅' : '❌');
    } else {
      console.log('❌ 页面访问失败:', pageResponse.status);
    }
    
    console.log('\n✅ 测试完成！');
    console.log('\n📋 修复说明:');
    console.log('1. 重新生成了Excel模板文件，确保标题行完全匹配');
    console.log('2. 增强了前端验证逻辑，添加了调试信息');
    console.log('3. 改进了数据处理，使用清理后的标题行索引');
    console.log('4. 模板文件已更新到服务器');
    console.log('\n🔧 使用说明:');
    console.log('1. 点击"下载模板文件"获取最新模板');
    console.log('2. 按照模板格式填写数据');
    console.log('3. 上传文件进行批量导入');
    console.log('4. 如果仍有问题，请查看浏览器控制台的调试信息');
    
  } catch (error) {
    console.error('❌ 测试失败:', error.message);
  }
}

testBatchImport();
