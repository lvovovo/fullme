const { query } = require('./config/database');
const WechatPermission = require('./models/WechatPermission');
const wechatService = require('./services/wechatService');
const Store = require('./models/Store');

console.log('🎯 模拟完整的工单流程测试');
console.log('='.repeat(70));

async function simulateCompleteWorkflow() {
  try {
    // 1. 检查许勋翔的权限配置
    console.log('📋 步骤1：检查许勋翔权限配置');
    console.log('-'.repeat(50));
    
    const xukaimingOpenid = 'opN8Q5wPFuAQeuqaPfykeMxhiGCo';
    
    // 检查权限记录
    const permissions = await WechatPermission.findByOpenId(xukaimingOpenid);
    console.log(`🔍 查询OpenID: ${xukaimingOpenid}`);
    console.log(`📊 权限记录数量: ${permissions.length}`);
    
    if (permissions.length > 0) {
      permissions.forEach((perm, index) => {
        console.log(`   权限${index + 1}: ${perm.store_name || '门店'} (ID: ${perm.store_id}) - 状态: ${perm.status}`);
        console.log(`   真实姓名: ${perm.real_name || '未设置'}`);
      });
    } else {
      console.log('⚠️ 未找到权限记录，需要先添加');
    }

    // 检查能否获取真实姓名
    const boundName = await WechatPermission.getRealNameByOpenId(xukaimingOpenid);
    console.log(`👤 绑定姓名查询结果: ${boundName || '未找到'}`);

    // 2. 创建测试反馈记录
    console.log('\n📋 步骤2：创建测试反馈记录');
    console.log('-'.repeat(50));
    
    const testFeedback = {
      store_id: 1,
      room_number: '1001',
      content: '空调制冷效果不好，温度调不下来，请派人检修',
      contact: '13800138888',
      status: 'received'
    };

    console.log('📝 创建反馈记录...');
    const insertResult = await query(`
      INSERT INTO feedback (store_id, room_number, content, contact, status, created_at)
      VALUES (?, ?, ?, ?, ?, datetime('now'))
    `, [testFeedback.store_id, testFeedback.room_number, testFeedback.content, 
        testFeedback.contact, testFeedback.status]);

    const feedbackId = insertResult.lastInsertRowid || insertResult.insertId;
    console.log(`✅ 反馈记录创建成功，ID: ${feedbackId}`);

    // 获取门店信息
    const store = await Store.findById(testFeedback.store_id);
    const storeName = store ? store.name : '珠海海印店';
    console.log(`🏨 门店信息: ${storeName}`);

    // 3. 发送新工单通知
    console.log('\n📋 步骤3：发送新工单通知（负责人：待接单）');
    console.log('-'.repeat(50));
    
    const newFeedbackData = {
      id: feedbackId,
      storeId: testFeedback.store_id,
      storeName: storeName,
      roomNumber: testFeedback.room_number,
      content: testFeedback.content,
      contact: testFeedback.contact
    };

    console.log('📱 发送新工单微信通知...');
    console.log(`   工单ID: FB${feedbackId}`);
    console.log(`   门店房间: ${storeName}-${testFeedback.room_number}`);
    console.log(`   反馈内容: ${testFeedback.content}`);
    console.log(`   联系方式: ${testFeedback.contact}`);
    console.log(`   负责人: 待接单`);

    const newNotificationResult = await wechatService.sendNewFeedbackNotification(newFeedbackData);
    
    if (newNotificationResult.success) {
      console.log(`✅ 新工单通知发送成功！`);
      console.log(`📱 接收者数量: ${newNotificationResult.receiverCount}`);
      if (newNotificationResult.results) {
        newNotificationResult.results.forEach((result, index) => {
          console.log(`   通知${index + 1}: ${result.success ? '✅ 发送成功' : '❌ 发送失败'} (${result.openId})`);
          if (result.messageId || result.msgid) {
            console.log(`   消息ID: ${result.messageId || result.msgid}`);
          }
          if (result.error) {
            console.log(`   错误: ${result.error}`);
          }
        });
      }
    } else {
      console.log(`❌ 新工单通知发送失败: ${newNotificationResult.error}`);
    }

    // 等待3秒
    console.log('\n⏰ 等待3秒后模拟接单...');
    await new Promise(resolve => setTimeout(resolve, 3000));

    // 4. 模拟许勋翔接单
    console.log('\n📋 步骤4：许勋翔接单处理（显示：许勋翔处理中）');
    console.log('-'.repeat(50));
    
    // 更新反馈状态为处理中
    await query(`
      UPDATE feedback 
      SET status = 'processing', handler_openid = ?, updated_at = datetime('now')
      WHERE id = ?
    `, [xukaimingOpenid, feedbackId]);

    const processingData = {
      ...newFeedbackData,
      handlerName: boundName || '许勋翔'
    };

    console.log('📱 发送处理中微信通知...');
    console.log(`   投诉人: ${storeName}-${testFeedback.room_number}`);
    console.log(`   用户手机: ${testFeedback.contact}`);
    console.log(`   服务阶段: ${processingData.handlerName}处理中`);

    const progressResult = await wechatService.sendProgressNotification(processingData);
    
    if (progressResult.success) {
      console.log(`✅ 处理中通知发送成功！`);
      console.log(`📱 接收者数量: ${progressResult.receiverCount}`);
    } else {
      console.log(`❌ 处理中通知发送失败: ${progressResult.error}`);
    }

    // 等待3秒
    console.log('\n⏰ 等待3秒后模拟完成...');
    await new Promise(resolve => setTimeout(resolve, 3000));

    // 5. 模拟许勋翔完成工单
    console.log('\n📋 步骤5：许勋翔完成工单（显示：许勋翔已完成）');
    console.log('-'.repeat(50));
    
    // 更新反馈状态为已完成
    await query(`
      UPDATE feedback 
      SET status = 'completed', updated_at = datetime('now')
      WHERE id = ?
    `, [feedbackId]);

    const completedData = {
      ...newFeedbackData,
      handlerName: boundName || '许勋翔'
    };

    console.log('📱 发送完成微信通知...');
    console.log(`   投诉人: ${storeName}-${testFeedback.room_number}`);
    console.log(`   用户手机: ${testFeedback.contact}`);
    console.log(`   服务状态: ${completedData.handlerName}已完成`);

    const completionResult = await wechatService.sendCompletionNotification(completedData);
    
    if (completionResult.success) {
      console.log(`✅ 完成通知发送成功！`);
      console.log(`📱 接收者数量: ${completionResult.receiverCount}`);
    } else {
      console.log(`❌ 完成通知发送失败: ${completionResult.error}`);
    }

    // 6. 总结测试结果
    console.log('\n📊 完整流程测试总结');
    console.log('='.repeat(70));
    console.log(`📝 测试工单ID: ${feedbackId}`);
    console.log(`🏨 门店房间: ${storeName}-${testFeedback.room_number}`);
    console.log(`👤 处理人: ${boundName || '许勋翔'} (${xukaimingOpenid})`);
    console.log('');
    console.log('📱 微信通知发送结果:');
    console.log(`   1️⃣ 新工单通知: ${newNotificationResult.success ? '✅ 成功' : '❌ 失败'}`);
    console.log(`   2️⃣ 处理中通知: ${progressResult.success ? '✅ 成功' : '❌ 失败'}`);
    console.log(`   3️⃣ 完成通知: ${completionResult.success ? '✅ 成功' : '❌ 失败'}`);
    console.log('');
    
    if (newNotificationResult.success && progressResult.success && completionResult.success) {
      console.log('🎉 完整流程测试成功！');
      console.log('📱 许勋翔应该已在微信公众号收到了3条通知：');
      console.log('   1. 新工单通知（负责人：待接单）');
      console.log('   2. 处理中通知（许勋翔处理中）');
      console.log('   3. 完成通知（许勋翔已完成）');
      console.log('');
      console.log('🔍 请立即检查微信公众号是否收到通知！');
    } else {
      console.log('⚠️ 部分通知发送失败，请检查微信配置');
      console.log('💡 可能的原因:');
      console.log('   - 微信公众号配置问题');
      console.log('   - 模板ID无效或过期');
      console.log('   - OpenID无效或用户未关注公众号');
      console.log('   - 微信API调用限制');
    }

    console.log(`\n📋 测试工单将保留，ID: ${feedbackId}`);

  } catch (error) {
    console.error('\n❌ 流程测试失败:', error.message);
    console.error('详细错误:', error);
  }
}

simulateCompleteWorkflow(); 