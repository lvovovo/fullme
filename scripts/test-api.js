const axios = require('axios');

async function testPermissionApplicationAPI() {
  console.log('🧪 测试权限申请API...');
  
  try {
    const testData = {
      openid: 'test_openid_123',
      storeId: '1',
      realName: '测试用户',
      phone: '13800138000',
      reason: '测试申请'
    };
    
    console.log('发送测试数据:', testData);
    
    const response = await axios.post('http://localhost:3000/wechat/apply', testData, {
      headers: {
        'Content-Type': 'application/json'
      }
    });
    
    console.log('✅ API响应:', response.data);
    console.log('📊 状态码:', response.status);
    
  } catch (error) {
    console.error('❌ API测试失败:');
    if (error.response) {
      console.error('状态码:', error.response.status);
      console.error('响应数据:', error.response.data);
    } else {
      console.error('错误信息:', error.message);
    }
  }
}

// 运行测试
testPermissionApplicationAPI(); 