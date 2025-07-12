const axios = require('axios');

const BASE_URL = 'http://localhost:3000';

async function testFeedbackFlow() {
  console.log('🧪 测试完整反馈流程...');
  console.log('=====================================');

  try {
    // 1. 测试反馈表单页面访问
    console.log('📝 1. 测试反馈表单页面...');
    const formResponse = await axios.get(`${BASE_URL}/feedback/ROOM001`);
    console.log(`   ✅ 反馈表单页面: ${formResponse.status === 200 ? '✅ 可访问' : '❌ 访问失败'}`);

    // 2. 测试反馈提交API
    console.log('📤 2. 测试反馈提交...');
    const feedbackData = {
      content: '测试用户反馈：房间空调温度过高，希望调节一下',
      contact: '13800138000',
      customer_name: '测试用户'
    };
    
    const submitResponse = await axios.post(`${BASE_URL}/feedback/ROOM001`, feedbackData);
    console.log(`   ✅ 反馈提交: ${submitResponse.status === 200 ? '✅ 成功' : '❌ 失败'}`);
    if (submitResponse.data) {
      console.log(`   📊 响应消息: ${submitResponse.data.message || '无消息'}`);
    }

    // 3. 测试系统登录页面
    console.log('🔐 3. 测试系统登录页面...');
    const loginPageResponse = await axios.get(`${BASE_URL}/login`);
    console.log(`   ✅ 登录页面: ${loginPageResponse.status === 200 ? '✅ 可访问' : '❌ 访问失败'}`);

    // 4. 测试反馈管理页面（需要认证，这里只测试重定向）
    console.log('📋 4. 测试反馈管理页面访问...');
    try {
      const feedbackMgmtResponse = await axios.get(`${BASE_URL}/guest-service/feedback`, {
        maxRedirects: 0,
        validateStatus: function (status) {
          return status >= 200 && status < 400;
        }
      });
      console.log(`   ✅ 反馈管理页面: ${feedbackMgmtResponse.status === 302 ? '✅ 正确重定向到登录' : '❌ 响应异常'}`);
    } catch (error) {
      if (error.response && error.response.status === 302) {
        console.log('   ✅ 反馈管理页面: ✅ 正确重定向到登录');
      } else {
        console.log('   ❌ 反馈管理页面: ❌ 访问异常');
      }
    }

    console.log('');
    console.log('🎯 流程测试完成！');
    console.log('=====================================');
    console.log('💡 接下来请按照操作指南手动测试：');
    console.log('   1. 提交反馈 ✅');
    console.log('   2. 登录系统查看反馈');
    console.log('   3. 接单处理反馈');
    console.log('   4. 完成反馈处理');

  } catch (error) {
    console.error('❌ 测试失败:', error.message);
    if (error.response) {
      console.error('   状态码:', error.response.status);
      console.error('   响应:', error.response.data);
    }
  }
}

testFeedbackFlow(); 