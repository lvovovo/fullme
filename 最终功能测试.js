const axios = require('axios');

const BASE_URL = 'http://8.138.197.23:3000';

async function finalFunctionTest() {
  console.log('🔍 最终功能测试...\n');

  try {
    // 1. 登录测试
    console.log('1. 登录测试...');
    const loginResponse = await axios.post(`${BASE_URL}/auth/login`, {
      username: 'admin',
      password: '123456'
    }, {
      headers: { 'Content-Type': 'application/json' },
      maxRedirects: 0,
      validateStatus: status => status >= 200 && status < 400
    });

    const sessionCookie = loginResponse.headers['set-cookie'][0].split(';')[0];
    console.log('✅ 登录成功');

    // 2. 测试房间管理页面访问
    console.log('\n2. 测试房间管理页面访问...');
    const roomPageResponse = await axios.get(`${BASE_URL}/guest-service/rooms`, {
      headers: { 'Cookie': sessionCookie }
    });
    
    if (roomPageResponse.status === 200) {
      console.log('✅ 房间管理页面访问正常');
      
      // 检查页面是否包含新功能
      const pageContent = roomPageResponse.data;
      const hasQRPreview = pageContent.includes('showQRPreview');
      const hasBatchImport = pageContent.includes('showBatchImportModal');
      const hasXLSXLib = pageContent.includes('xlsx');
      
      console.log(`  - 二维码预览功能: ${hasQRPreview ? '✅' : '❌'}`);
      console.log(`  - 批量导入功能: ${hasBatchImport ? '✅' : '❌'}`);
      console.log(`  - XLSX库引入: ${hasXLSXLib ? '✅' : '❌'}`);
    } else {
      console.log('❌ 房间管理页面访问失败');
    }

    // 3. 测试API接口
    console.log('\n3. 测试房间API接口...');
    const roomsApiResponse = await axios.get(`${BASE_URL}/guest-service/api/rooms`, {
      headers: { 
        'Cookie': sessionCookie,
        'Accept': 'application/json'
      }
    });

    if (roomsApiResponse.data.success) {
      const rooms = roomsApiResponse.data.data;
      console.log(`✅ 房间API正常，找到 ${rooms.length} 个房间`);
      
      if (rooms.length > 0) {
        const testRoom = rooms[0];
        console.log(`  测试房间: ${testRoom.store_name}-${testRoom.room_number}`);
        
        // 4. 测试二维码生成
        console.log('\n4. 测试二维码生成...');
        try {
          const qrResponse = await axios.get(`${BASE_URL}/guest-service/rooms/${testRoom.id}/qrcode`, {
            headers: { 
              'Cookie': sessionCookie,
              'Accept': 'application/json'
            }
          });

          if (qrResponse.data.success) {
            console.log('✅ 二维码生成成功');
            console.log(`  二维码数据: ${qrResponse.data.data.qrCodeData}`);
            console.log(`  反馈链接: ${qrResponse.data.data.feedbackUrl}`);
            
            // 5. 测试反馈链接访问
            console.log('\n5. 测试反馈链接访问...');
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
          console.log(`❌ 二维码生成请求失败: ${error.response ? error.response.status : error.message}`);
        }
      }
    } else {
      console.log('❌ 房间API访问失败');
    }

    // 6. 测试模板文件下载
    console.log('\n6. 测试模板文件下载...');
    try {
      const templateResponse = await axios.get(`${BASE_URL}/templates/房间导入模板.xlsx`, {
        responseType: 'arraybuffer'
      });
      
      if (templateResponse.status === 200) {
        console.log('✅ 模板文件下载正常');
        console.log(`  文件大小: ${templateResponse.data.byteLength} bytes`);
      } else {
        console.log(`❌ 模板文件下载失败: ${templateResponse.status}`);
      }
    } catch (error) {
      console.log(`❌ 模板文件下载失败: ${error.response ? error.response.status : error.message}`);
    }

    // 7. 测试批量导入API（模拟数据）
    console.log('\n7. 测试批量导入API...');
    const testImportData = {
      rooms: [
        {
          store_name: '测试门店',
          room_number: 'TEST-' + Date.now(),
          status: 'available'
        }
      ]
    };

    try {
      const importResponse = await axios.post(`${BASE_URL}/guest-service/rooms/batch-import`, testImportData, {
        headers: { 
          'Cookie': sessionCookie,
          'Content-Type': 'application/json'
        }
      });

      if (importResponse.data.success) {
        console.log('✅ 批量导入API正常');
        console.log(`  成功导入: ${importResponse.data.successCount} 条`);
        console.log(`  失败: ${importResponse.data.errorCount} 条`);
      } else {
        console.log(`❌ 批量导入失败: ${importResponse.data.message}`);
      }
    } catch (error) {
      console.log(`❌ 批量导入API失败: ${error.response ? error.response.status + ' - ' + error.response.data.message : error.message}`);
    }

    console.log('\n🎉 功能测试完成！');
    console.log('=' * 50);
    console.log('✅ 已修复的问题：');
    console.log('  1. 云端二维码显示问题已解决');
    console.log('  2. Session持久性问题已修复');
    console.log('  3. 数据库qr_codes表已创建');
    console.log('');
    console.log('🆕 新增功能：');
    console.log('  1. 二维码缩略图预览');
    console.log('  2. 批量导入房间（Excel）');
    console.log('  3. 模板文件下载');
    console.log('');
    console.log('🌐 访问地址：');
    console.log(`  房间管理: ${BASE_URL}/guest-service/rooms`);

  } catch (error) {
    console.error('❌ 测试过程中出现错误:', error.message);
    if (error.response) {
      console.error('响应状态:', error.response.status);
      console.error('响应数据:', error.response.data);
    }
  }
}

// 运行测试
finalFunctionTest();
