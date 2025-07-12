const axios = require('axios');

const BASE_URL = 'http://localhost:8001';

async function testQRGeneration() {
  console.log('🧪 测试二维码生成API...\n');

  try {
    // 首先获取房间列表
    console.log('1. 获取房间列表...');
    const roomsResponse = await axios.get(`${BASE_URL}/guest-service/rooms`);
    console.log(`✅ 房间页面访问成功 (状态码: ${roomsResponse.status})`);

    // 测试为房间ID 11生成二维码（从截图中看到的）
    console.log('\n2. 测试为房间ID 11生成二维码...');
    try {
      const qrResponse = await axios.get(`${BASE_URL}/guest-service/rooms/11/qrcode`);
      console.log(`✅ 二维码生成成功 (状态码: ${qrResponse.status})`);
      console.log(`   响应数据: ${JSON.stringify(qrResponse.data, null, 2)}`);
    } catch (error) {
      console.log(`❌ 二维码生成失败: ${error.response?.status || error.message}`);
      if (error.response?.data) {
        console.log(`   错误详情: ${JSON.stringify(error.response.data, null, 2)}`);
      }
    }

    // 测试为其他房间生成二维码
    console.log('\n3. 测试为房间ID 7生成二维码...');
    try {
      const qrResponse = await axios.get(`${BASE_URL}/guest-service/rooms/7/qrcode`);
      console.log(`✅ 二维码生成成功 (状态码: ${qrResponse.status})`);
      console.log(`   二维码数据: ${qrResponse.data.qrCode?.qrCodeData || '未获取到'}`);
    } catch (error) {
      console.log(`❌ 二维码生成失败: ${error.response?.status || error.message}`);
      if (error.response?.data) {
        console.log(`   错误详情: ${JSON.stringify(error.response.data, null, 2)}`);
      }
    }

    // 测试反馈提交
    console.log('\n4. 测试反馈提交...');
    try {
      const feedbackResponse = await axios.post(`${BASE_URL}/public/feedback/store-1/room-1001`, {
        content: '这是一个测试反馈内容',
        contact: '13800138000'
      }, {
        headers: {
          'Content-Type': 'application/json'
        }
      });
      console.log(`✅ 反馈提交成功 (状态码: ${feedbackResponse.status})`);
      console.log(`   响应: ${JSON.stringify(feedbackResponse.data)}`);
    } catch (error) {
      console.log(`❌ 反馈提交失败: ${error.response?.status || error.message}`);
      if (error.response?.data) {
        console.log(`   错误详情: ${JSON.stringify(error.response.data)}`);
      }
    }

    console.log('\n🎉 API测试完成！');

  } catch (error) {
    console.error('❌ 测试过程中出现错误:', error.message);
  }
}

testQRGeneration();
