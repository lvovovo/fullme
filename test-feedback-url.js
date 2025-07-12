const axios = require('axios');

async function testFeedbackDetailUrls() {
  console.log('🧪 测试反馈详情页面URL访问...\n');
  
  const baseUrl = 'http://8.138.197.23:3000';
  const testOpenId = 'opN8Q5wPFuAQeuqaPfykeMxhiGCo';
  
  // 测试不同的URL路径
  const testUrls = [
    `${baseUrl}/wechat/feedback-detail/401?openid=${testOpenId}`,
    `${baseUrl}/wechat/feedback/401?openid=${testOpenId}`,
    `${baseUrl}/wechat/status/401?openid=${testOpenId}`,
  ];
  
  for (const url of testUrls) {
    try {
      console.log(`🔗 测试URL: ${url}`);
      const response = await axios.get(url, {
        timeout: 5000,
        validateStatus: () => true // 接受所有状态码
      });
      
      console.log(`   状态码: ${response.status}`);
      console.log(`   响应长度: ${response.data.length} 字符`);
      
      if (response.status === 200) {
        console.log(`   ✅ 页面访问成功`);
      } else if (response.status === 404) {
        console.log(`   ❌ 页面未找到`);
      } else if (response.status === 403) {
        console.log(`   ❌ 权限不足`);
      } else {
        console.log(`   ❌ 其他错误: ${response.status}`);
      }
      
    } catch (error) {
      console.log(`   ❌ 请求失败: ${error.message}`);
    }
    
    console.log('');
  }
  
  // 测试主页访问
  try {
    console.log(`🏠 测试主页: ${baseUrl}`);
    const response = await axios.get(baseUrl, { timeout: 5000 });
    console.log(`   主页状态: ${response.status} ✅`);
  } catch (error) {
    console.log(`   主页失败: ${error.message} ❌`);
  }
}

testFeedbackDetailUrls().catch(console.error); 