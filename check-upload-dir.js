const fs = require('fs');
const path = require('path');

function checkUploadDir() {
  console.log('🔍 检查文件上传目录');
  console.log('============================');
  
  try {
    const uploadDir = path.join(__dirname, 'public/uploads/feedback');
    
    console.log('上传目录路径:', uploadDir);
    
    // 检查目录是否存在
    if (fs.existsSync(uploadDir)) {
      console.log('✅ 上传目录已存在');
      
      // 检查权限
      try {
        fs.accessSync(uploadDir, fs.constants.W_OK);
        console.log('✅ 目录可写权限正常');
      } catch (error) {
        console.log('❌ 目录无写入权限');
        return false;
      }
      
      // 列出现有文件
      const files = fs.readdirSync(uploadDir);
      console.log(`📁 目录中现有文件: ${files.length} 个`);
      if (files.length > 0) {
        files.slice(0, 5).forEach(file => {
          console.log(`   - ${file}`);
        });
        if (files.length > 5) {
          console.log(`   ... 还有 ${files.length - 5} 个文件`);
        }
      }
      
    } else {
      console.log('⚠️ 上传目录不存在，正在创建...');
      
      // 创建目录
      fs.mkdirSync(uploadDir, { recursive: true });
      
      if (fs.existsSync(uploadDir)) {
        console.log('✅ 上传目录创建成功');
      } else {
        console.log('❌ 上传目录创建失败');
        return false;
      }
    }
    
    // 测试写入权限
    const testFile = path.join(uploadDir, 'test-write.tmp');
    try {
      fs.writeFileSync(testFile, 'test');
      fs.unlinkSync(testFile);
      console.log('✅ 写入权限测试通过');
    } catch (error) {
      console.log('❌ 写入权限测试失败:', error.message);
      return false;
    }
    
    console.log('');
    console.log('📋 上传目录状态摘要:');
    console.log('- 目录路径: ✅ 正确');
    console.log('- 目录存在: ✅ 是');
    console.log('- 写入权限: ✅ 正常');
    console.log('- 系统状态: ✅ 可以接受文件上传');
    
    return true;
    
  } catch (error) {
    console.error('❌ 检查上传目录失败:', error.message);
    return false;
  }
}

const success = checkUploadDir();
process.exit(success ? 0 : 1); 