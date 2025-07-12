const Room = require('./models/Room');

async function testQRGeneration() {
  try {
    console.log('开始测试二维码生成...');
    
    // 获取第一个房间
    const rooms = await Room.getAll();
    if (rooms.length === 0) {
      console.log('没有找到房间，请先添加房间');
      return;
    }
    
    const room = rooms[0];
    console.log(`测试房间: ${room.store_name} - ${room.room_number} (ID: ${room.id})`);
    
    // 生成二维码
    const baseUrl = 'http://localhost:8000';
    const qrData = await Room.generateQRCode(room.id, baseUrl);
    
    console.log('✅ 二维码生成成功!');
    console.log('二维码信息:');
    console.log(`- 房间: ${qrData.storeName} - ${qrData.roomNumber}`);
    console.log(`- 二维码数据: ${qrData.qrCodeData}`);
    console.log(`- 反馈链接: ${qrData.feedbackUrl}`);
    console.log(`- 二维码图片: ${qrData.qrCodeImage.substring(0, 50)}...`);
    
    // 测试通过二维码查找房间
    console.log('\n测试通过二维码查找房间...');
    const foundRoom = await Room.findByToken(qrData.qrCodeData);
    if (foundRoom) {
      console.log('✅ 通过二维码找到房间:', foundRoom.room_number);
    } else {
      console.log('❌ 无法通过二维码找到房间');
    }
    
  } catch (error) {
    console.error('❌ 测试失败:', error.message);
    console.error(error);
  }
}

testQRGeneration();
