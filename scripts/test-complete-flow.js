const axios = require('axios');

// 设置环境变量
process.env.WECHAT_APP_ID = "wx87977770524c8d03";
process.env.WECHAT_APP_SECRET = "8197cb9a017a5b0d0991c61b4ddca599";
process.env.WECHAT_NOTIFICATION_ENABLED = "true";
process.env.WECHAT_ADMIN_OPENIDS = "opN8Q5_BzQt-7Muy-jtsUjpd-JSc";

async function testCompleteFlow() {
  console.log('🎯 完整微信反馈流程测试');
  console.log('=====================================');
  console.log('📱 目标: 模拟真实用户提交反馈 → 微信推送');
  console.log('');

  try {
    // 第1步：提交反馈
    console.log('📝 第1步: 提交反馈...');
    const feedbackData = {
      content: '🧪 真实测试反馈：房间空调温度过高，需要技术人员检查。测试时间：' + new Date().toLocaleString('zh-CN'),
      contact: '13800138888',
      customer_name: '微信测试用户'
    };
    
    console.log('   📋 反馈内容:', feedbackData.content);
    console.log('   📞 联系方式:', feedbackData.contact);
    
    const response = await axios.post('http://localhost:3000/public/feedback/ROOM001', feedbackData);
    
    if (response.status === 200 && response.data.success) {
      console.log('   ✅ 反馈提交成功！');
      console.log('   📨 服务器响应:', response.data.message);
      
      if (response.data.data && response.data.data.id) {
        const feedbackId = response.data.data.id;
        console.log('   🆔 反馈ID:', feedbackId);
        
        console.log('');
        console.log('🎉 测试完成！');
        console.log('=====================================');
        console.log('📱 现在请检查您的微信：');
        console.log('   1. 应该收到"客房反馈通知"消息');
        console.log('   2. 消息内容包含房间和反馈信息');
        console.log('   3. 点击消息可以查看详情');
        console.log('');
        console.log('💡 如果收到微信消息，说明完整流程正常工作！');
        console.log('');
        console.log('🔗 测试链接（在浏览器中打开）:');
        console.log('   反馈页面: http://localhost:3000/public/feedback/ROOM001');
        console.log('   系统管理: http://localhost:3000/login');
        
      } else {
        console.log('   ⚠️ 反馈已提交，但未返回ID');
      }
    } else {
      console.log('   ❌ 反馈提交失败');
      console.log('   📊 状态码:', response.status);
      console.log('   📨 响应:', response.data);
    }
    
  } catch (error) {
    console.error('❌ 测试失败:', error.message);
    
    if (error.response) {
      console.log('');
      console.log('📊 错误详情:');
      console.log('   状态码:', error.response.status);
      console.log('   响应数据:', error.response.data);
    }
    
    console.log('');
    console.log('🔧 可能的原因:');
    console.log('   1. 服务器未启动 (确保 npm run dev 正在运行)');
    console.log('   2. 数据库连接问题');
    console.log('   3. 微信配置问题');
    console.log('');
    console.log('💡 手动测试方法:');
    console.log('   1. 在浏览器打开: http://localhost:3000/public/feedback/ROOM001');
    console.log('   2. 填写并提交反馈表单');
    console.log('   3. 检查微信是否收到推送');
  }
}

testCompleteFlow(); 