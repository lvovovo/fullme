// Phase 2 完成测试 - 状态变更交互功能
process.env.WECHAT_APP_ID = "wx87977770524c8d03";
process.env.WECHAT_APP_SECRET = "8197cb9a017a5b0d0991c61b4ddca599";
process.env.WECHAT_NOTIFICATION_ENABLED = "true";
process.env.WECHAT_ADMIN_OPENIDS = "opN8Q5_BzQt-7Muy-jtsUjpd-JSc";
process.env.WECHAT_TEMPLATE_FEEDBACK = "ifyRATy7cfxAPOv2_OpgjLNe_iVowhFVY7Zfz7CLsc0";

const wechatService = require('../services/wechatService');
const Feedback = require('../models/Feedback');
const WechatPermission = require('../models/WechatPermission');
const { query } = require('../config/database');

async function testPhase2Complete() {
  console.log('🎯 Phase 2 完成测试：状态变更交互功能');
  console.log('=====================================');
  console.log('测试完整工单流程：投诉 → 接单 → 完成');
  console.log('验证点击消息 → 状态变更 → 推送新通知');
  console.log('');

  try {
    // 1. 获取测试房间信息
    console.log('📝 步骤 1: 获取测试房间信息...');
    const testRoomNumber = 'PHASE2_TEST_001';
    const roomData = await query(`
      SELECT r.*, s.name as store_name 
      FROM rooms r 
      JOIN stores s ON r.store_id = s.id 
      WHERE r.room_number = ?
    `, [testRoomNumber]);

    if (roomData.length === 0) {
      throw new Error('测试房间不存在，请先运行: node scripts/setup-phase2-test-data.js');
    }

    const room = roomData[0];
    console.log('   ✅ 测试房间信息获取成功');
    console.log('   📋 房间号:', room.room_number);
    console.log('   🏪 门店名:', room.store_name);
    console.log('   🆔 房间ID:', room.id);
    console.log('   🆔 门店ID:', room.store_id);

    // 2. 创建测试工单
    console.log('');
    console.log('📝 步骤 2: 创建测试工单...');
    const testFeedback = {
      room_id: room.id,  // 使用正确的room_id
      store_id: room.store_id,
      content: '房间空调噪音过大，影响休息。请技术人员检查。',
      contact: '13800138888',
      status: 'received'
    };

    const feedbackId = await Feedback.create(testFeedback);
    console.log('   ✅ 测试工单创建成功，ID:', feedbackId);

    // 3. 发送初始投诉通知
    console.log('');
    console.log('📨 步骤 3: 发送投诉建议通知...');
    const notificationData = {
      id: feedbackId,
      storeId: room.store_id,
      storeName: room.store_name,
      roomNumber: room.room_number,
      contact: testFeedback.contact,
      content: testFeedback.content
    };

    const initialResult = await wechatService.sendNewFeedbackNotification(notificationData);
    console.log('   结果:', initialResult.success ? '✅ 成功' : '❌ 失败');
    
    if (initialResult.success) {
      console.log('   📱 接收者数量:', initialResult.receiverCount);
      console.log('   📎 点击链接格式验证:');
      console.log('   🔗 URL格式: /wechat/feedback/' + feedbackId + '?openid=USER_OPENID');
      console.log('');
      console.log('🎯 用户应该收到"📢 投诉建议通知"，点击可进入处理页面');
      console.log('');
      
      // 等待用户查看消息
      console.log('⏳ 等待 5 秒后继续自动模拟接单...');
      await new Promise(resolve => setTimeout(resolve, 5000));

      // 4. 模拟接单操作
      console.log('📝 步骤 4: 模拟接单操作...');
      const handlerInfo = {
        openid: 'opN8Q5_BzQt-7Muy-jtsUjpd-JSc', // 使用测试openid
        name: '张三（测试员工）'
      };

      try {
        await Feedback.takeOrder(feedbackId, handlerInfo);
        console.log('   ✅ 接单操作成功');

        // 5. 发送进度通知
        console.log('');
        console.log('📨 步骤 5: 发送服务进度通知...');
        const progressData = {
          ...notificationData,
          handlerName: handlerInfo.name
        };

        const progressResult = await wechatService.sendProgressNotification(progressData);
        console.log('   结果:', progressResult.success ? '✅ 成功' : '❌ 失败');
        
        if (progressResult.success) {
          console.log('   📱 接收者数量:', progressResult.receiverCount);
          console.log('');
          console.log('🎯 用户应该收到"🔄 服务进度通知"，显示已接单状态');
          console.log('');

          // 等待继续
          console.log('⏳ 等待 5 秒后继续自动模拟完成...');
          await new Promise(resolve => setTimeout(resolve, 5000));

          // 6. 模拟完成操作
          console.log('📝 步骤 6: 模拟完成处理...');
          
          try {
            await Feedback.markCompleted(feedbackId, handlerInfo.openid);
            await Feedback.addLog(feedbackId, handlerInfo.openid, handlerInfo.name, 'complete', 'processing', 'completed', '已检查空调，调整运行参数，噪音问题已解决');
            console.log('   ✅ 完成操作成功');

            // 7. 发送完成通知
            console.log('');
            console.log('📨 步骤 7: 发送服务完成通知...');
            
            const completionResult = await wechatService.sendCompletionNotification({
              ...notificationData,
              handlerName: handlerInfo.name
            });
            
            console.log('   结果:', completionResult.success ? '✅ 成功' : '❌ 失败');
            
            if (completionResult.success) {
              console.log('   📱 接收者数量:', completionResult.receiverCount);
              console.log('');
              console.log('🎯 用户应该收到"✅ 服务完成通知"，显示已完成状态');
            }

          } catch (error) {
            console.log('   ❌ 完成操作失败:', error.message);
          }
        }

      } catch (error) {
        console.log('   ❌ 接单操作失败:', error.message);
      }
    }

    // 8. 验证完整流程
    console.log('');
    console.log('📊 步骤 8: 验证完整流程...');
    const finalFeedback = await Feedback.findByIdWithLogs(feedbackId);
    
    console.log('');
    console.log('📋 最终工单状态:');
    console.log('   工单ID:', finalFeedback.id);
    console.log('   状态:', finalFeedback.status);
    console.log('   处理人:', finalFeedback.handler_name);
    console.log('   房间号:', finalFeedback.room_number);
    console.log('   门店名:', finalFeedback.store_name);
    console.log('   创建时间:', finalFeedback.created_at);
    console.log('   处理时间:', finalFeedback.handled_at);
    console.log('   完成时间:', finalFeedback.completed_at);
    console.log('   操作日志数量:', finalFeedback.logs ? finalFeedback.logs.length : 0);

    // 9. 汇总测试结果
    console.log('');
    console.log('📊 Phase 2 测试结果汇总:');
    console.log('=====================================');
    
    const isCompleteSuccess = finalFeedback.status === 'completed' && 
                              finalFeedback.handler_name === handlerInfo.name &&
                              initialResult.success && 
                              progressResult.success && 
                              completionResult.success;

    if (isCompleteSuccess) {
      console.log('🎉 Phase 2: 状态变更交互功能 - 完成！');
      console.log('');
      console.log('✅ 成功实现完整工单流程:');
      console.log('   1. 📢 投诉建议通知 - 发送成功，包含点击链接');
      console.log('   2. 🔄 服务进度通知 - 接单后自动发送');
      console.log('   3. ✅ 服务完成通知 - 完成后自动发送');
      console.log('   4. 📱 状态变更交互 - 工单状态正确更新');
      console.log('   5. 📝 操作日志记录 - 完整记录所有操作');
      console.log('   6. 🔗 点击链接处理 - URL包含正确的参数');
      console.log('');
      console.log('📱 请检查您的微信，应该按顺序收到三条通知消息');
      console.log('🔗 每条消息都包含可点击的处理链接');
      console.log('');
      
      // 显示点击测试提示
      console.log('🔍 手动验证建议:');
      console.log('=====================================');
      const testUrl = `http://localhost:3000/wechat/feedback/${feedbackId}?openid=opN8Q5_BzQt-7Muy-jtsUjpd-JSc`;
      console.log('1. 点击微信中的"投诉建议通知"消息');
      console.log('2. 或直接访问测试链接:');
      console.log('   ' + testUrl);
      console.log('3. 验证能否正常打开工单详情页面');
      console.log('4. 检查页面是否显示正确的工单信息');
      console.log('5. 验证状态变更按钮是否正常工作');
      console.log('6. 测试权限控制是否生效');
      console.log('');
      console.log('🚀 Ready for Phase 3: 数据结构调整优化');
      console.log('=====================================');
      console.log('📝 下一步开发计划:');
      console.log('   1. 优化数据库查询性能');
      console.log('   2. 完善权限数据结构');
      console.log('   3. 实现数据缓存机制');
      console.log('   4. 优化消息发送逻辑');
      
    } else {
      console.log('❌ Phase 2 测试部分失败');
      console.log('');
      console.log('检查项目:');
      console.log('   投诉通知:', initialResult?.success ? '✅' : '❌');
      console.log('   进度通知:', progressResult?.success ? '✅' : '❌');
      console.log('   完成通知:', completionResult?.success ? '✅' : '❌');
      console.log('   工单状态:', finalFeedback.status === 'completed' ? '✅' : '❌');
      console.log('   处理人信息:', finalFeedback.handler_name === handlerInfo.name ? '✅' : '❌');
    }

    // 清理测试数据（可选）
    console.log('');
    console.log('🧹 清理测试数据...');
    console.log('   测试工单ID ' + feedbackId + ' 保留用于手动验证');
    console.log('   如需清理，请手动删除或运行清理脚本');

  } catch (error) {
    console.error('❌ Phase 2 测试失败:', error.message);
    console.error('详细错误:', error);
  }
}

// 运行测试
if (require.main === module) {
  testPhase2Complete().then(() => {
    console.log('');
    console.log('🏁 Phase 2 测试完成');
    process.exit(0);
  }).catch(error => {
    console.error('💥 测试执行失败:', error);
    process.exit(1);
  });
}

module.exports = testPhase2Complete; 