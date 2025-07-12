const Room = require('./models/Room');

async function testQRDirect() {
  console.log('🧪 直接测试二维码生成...\n');

  try {
    // 测试生成房间11的二维码
    console.log('1. 测试生成房间11的二维码...');
    const qrData = await Room.generateQRCode(11, 'http://localhost:8001');
    
    console.log('✅ 二维码生成成功!');
    console.log('📋 返回数据结构:');
    console.log(JSON.stringify(qrData, null, 2));
    
    console.log('\n📊 二维码信息:');
    console.log(`   房间号: ${qrData.roomNumber}`);
    console.log(`   门店: ${qrData.storeName}`);
    console.log(`   反馈链接: ${qrData.feedbackUrl}`);
    console.log(`   二维码图片: ${qrData.qrCodeImage ? '已生成' : '未生成'}`);
    
    // 测试通过二维码查找房间
    console.log('\n2. 测试通过二维码查找房间...');
    const foundRoom = await Room.findByToken(qrData.qrCodeData);
    if (foundRoom) {
      console.log('✅ 通过二维码找到房间:', foundRoom.room_number);
    } else {
      console.log('❌ 无法通过二维码找到房间');
    }
    
    console.log('\n🎉 二维码功能测试完成！');
    
  } catch (error) {
    console.error('❌ 测试失败:', error.message);
    console.error(error);
  }
}

testQRDirect();
