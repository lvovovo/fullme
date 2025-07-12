const axios = require('axios');

const BASE_URL = 'http://localhost:8001';

async function testQRGeneration() {
  console.log('🧪 测试二维码生成功能...\n');

  try {
    // 首先登录获取session
    console.log('1. 登录管理后台...');
    const loginResponse = await axios.post(`${BASE_URL}/auth/login`, {
      username: 'admin',
      password: '123456'
    }, {
      withCredentials: true
    });

    // 获取cookies
    const cookies = loginResponse.headers['set-cookie'];
    const cookieHeader = cookies ? cookies.join('; ') : '';

    console.log(`✅ 登录成功 (状态码: ${loginResponse.status})`);

    // 测试生成房间11的二维码
    console.log('\n2. 测试生成房间11的二维码...');
    try {
      const qrResponse = await axios.get(`${BASE_URL}/guest-service/rooms/11/qrcode`, {
        headers: {
          'Cookie': cookieHeader
        }
      });
      
      console.log(`✅ 二维码生成成功 (状态码: ${qrResponse.status})`);
      console.log('📋 返回数据结构:');
      console.log(JSON.stringify(qrResponse.data, null, 2));
      
      // 检查数据结构
      if (qrResponse.data.success && qrResponse.data.data) {
        const data = qrResponse.data.data;
        console.log('\n📊 二维码信息:');
        console.log(`   房间号: ${data.roomNumber}`);
        console.log(`   门店: ${data.storeName}`);
        console.log(`   反馈链接: ${data.feedbackUrl}`);
        console.log(`   二维码图片: ${data.qrCodeImage ? '已生成' : '未生成'}`);
      }
      
    } catch (error) {
      console.log(`❌ 二维码生成失败: ${error.response?.status || error.message}`);
      if (error.response?.data) {
        console.log(`   错误详情: ${JSON.stringify(error.response.data, null, 2)}`);
      }
    }

    console.log('\n🎉 二维码功能测试完成！');

  } catch (error) {
    console.error('❌ 测试过程中出现错误:', error.message);
  }
}

testQRGeneration();
