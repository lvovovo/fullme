const axios = require('axios');

const BASE_URL = 'http://8.138.197.23:3000';

async function testQRCodeFunction() {
  console.log('🔍 测试二维码功能...\n');

  try {
    // 1. 登录获取Session
    console.log('1. 登录获取Session...');
    const loginResponse = await axios.post(`${BASE_URL}/auth/login`, {
      username: 'admin',
      password: '123456'
    }, {
      headers: { 'Content-Type': 'application/json' },
      maxRedirects: 0,
      validateStatus: status => status >= 200 && status < 400
    });

    const sessionCookie = loginResponse.headers['set-cookie'][0].split(';')[0];
    console.log(`✅ 登录成功，Cookie: ${sessionCookie.substring(0, 50)}...`);

    // 2. 获取房间列表
    console.log('\n2. 获取房间列表...');
    const roomsResponse = await axios.get(`${BASE_URL}/guest-service/api/rooms`, {
      headers: { 
        'Cookie': sessionCookie,
        'Accept': 'application/json'
      }
    });

    const rooms = roomsResponse.data.data;
    console.log(`✅ 找到 ${rooms.length} 个房间`);
    
    if (rooms.length === 0) {
      console.log('❌ 没有房间数据，无法测试二维码功能');
      return;
    }

    // 3. 测试为第一个房间生成二维码
    const testRoom = rooms[0];
    console.log(`\n3. 为房间 ${testRoom.store_name}-${testRoom.room_number} 生成二维码...`);
    
    try {
      const qrResponse = await axios.get(`${BASE_URL}/guest-service/rooms/${testRoom.id}/qrcode`, {
        headers: { 
          'Cookie': sessionCookie,
          'Accept': 'application/json'
        }
      });

      if (qrResponse.data.success) {
        console.log('✅ 二维码生成成功！');
        console.log(`  房间号: ${qrResponse.data.data.roomNumber}`);
        console.log(`  门店: ${qrResponse.data.data.storeName}`);
        console.log(`  二维码数据: ${qrResponse.data.data.qrCodeData}`);
        console.log(`  反馈链接: ${qrResponse.data.data.feedbackUrl}`);
        console.log(`  二维码图片: ${qrResponse.data.data.qrCodeImage ? '已生成' : '未生成'}`);
        
        // 4. 测试反馈链接是否可访问
        console.log('\n4. 测试反馈链接可访问性...');
        try {
          const feedbackResponse = await axios.get(qrResponse.data.data.feedbackUrl);
          if (feedbackResponse.status === 200) {
            console.log('✅ 反馈链接可正常访问');
          } else {
            console.log(`⚠️ 反馈链接返回状态码: ${feedbackResponse.status}`);
          }
        } catch (error) {
          console.log(`❌ 反馈链接访问失败: ${error.response ? error.response.status : error.message}`);
        }

      } else {
        console.log(`❌ 二维码生成失败: ${qrResponse.data.message}`);
      }

    } catch (error) {
      console.log(`❌ 二维码生成请求失败: ${error.response ? error.response.status + ' - ' + error.response.data.message : error.message}`);
      
      if (error.response && error.response.data) {
        console.log('错误详情:', error.response.data);
      }
    }

    // 5. 检查数据库中的二维码记录
    console.log('\n5. 检查数据库二维码记录...');
    console.log('请在服务器上运行以下命令检查:');
    console.log(`ssh -i public/fullme-zhfumi-key.pem root@8.138.197.23 "cd /opt/feedback_new && sqlite3 data/fumi.db 'SELECT * FROM qr_codes LIMIT 5;'"`);

  } catch (error) {
    console.error('❌ 测试过程中出现错误:', error.message);
    if (error.response) {
      console.error('响应状态:', error.response.status);
      console.error('响应数据:', error.response.data);
    }
  }
}

// 运行测试
testQRCodeFunction();
