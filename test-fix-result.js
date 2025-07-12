/**
 * 测试修复结果 - 验证微信工单跳转和用户反馈提交功能
 */

const { query } = require('./config/database');
const wechatService = require('./services/wechatService');

async function testFixResult() {
  try {
    console.log('🧪 测试修复结果...\n');
    
    // 1. 检查数据库连接和门店房间数据
    console.log('📊 检查门店房间数据...');
    const rooms = await query(`
      SELECT r.*, s.name as store_name 
      FROM rooms r 
      LEFT JOIN stores s ON r.store_id = s.id 
      LIMIT 3
    `);
    
    console.log(`找到 ${rooms.length} 个房间:`);
    rooms.forEach(room => {
      console.log(`   - 房间: ${room.room_number}, 门店: ${room.store_name} (ID: ${room.store_id})`);
    });
    
    if (rooms.length > 0) {
      const testRoom = rooms[0];
      
      // 2. 生成测试URL
      console.log('\n🔗 测试链接：');
      console.log('反馈提交页面:');
      console.log(`   http://8.138.197.23:3000/public/feedback/store-${testRoom.store_id}/room-${testRoom.room_number}`);
      console.log('微信工单详情页面:');
      console.log(`   http://8.138.197.23:3000/wechat/feedback-detail/703?openid=opN8Q5wPFuAQeuqaPfykeMxhiGCo`);
      
      // 3. 发送测试微信消息
      console.log('\n📱 发送测试微信消息...');
      const testCase = {
        id: 703,
        storeId: testRoom.store_id,
        storeName: testRoom.store_name,
        roomNumber: testRoom.room_number,
        content: '综合测试：反馈提交和工单跳转功能（修复验证）',
        contact: '18888888888',
        status: 'received',
        handlerId: null,
        handlerOpenId: null,
        handlerName: null
      };
      
      const result = await wechatService.sendFeedbackNotification(testCase);
      
      if (result && result.success) {
        console.log('✅ 测试微信消息发送成功');
        console.log(`📨 发送给 ${result.receiverCount} 个用户`);
        
        result.results.forEach((r, index) => {
          console.log(`   用户${index + 1}: ${r.openId.slice(-8)} | 消息ID: ${r.msgid}`);
        });
      } else {
        console.log('❌ 测试微信消息发送失败');
      }
    }
    
    console.log('\n📋 修复验证清单：');
    console.log('1. ✓ 访问反馈提交页面，填写内容提交（测试用户反馈功能）');
    console.log('2. ✓ 检查是否成功提交（不再出现"提交失败"错误）');
    console.log('3. ✓ 检查微信是否收到工单通知');
    console.log('4. ✓ 点击微信工单，验证跳转到反馈详情页面（不再是404）');
    console.log('5. ✓ 测试反馈详情页面的功能按钮（接单、完成）');
    
    console.log('\n🎯 预期结果：');
    console.log('- 用户反馈提交：✅ 成功提交，显示"反馈提交成功，感谢您的建议！"');
    console.log('- 微信工单跳转：✅ 正常显示反馈详情页面，包含完整信息和操作按钮');
    console.log('- 两个功能都应该正常工作，不再出现之前的错误');
    
  } catch (error) {
    console.error('❌ 测试失败:', error.message);
  }
}

testFixResult(); 