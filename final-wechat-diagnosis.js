const { query } = require('./config/database');
const WechatPermission = require('./models/WechatPermission');
const wechatService = require('./services/wechatService');

console.log('🎯 最终微信工单流程诊断和修复');
console.log('='.repeat(60));

async function finalDiagnosis() {
  try {
    const xukaimingOpenid = 'opN8Q5wPFuAQeuqaPfykeMxhiGCo';
    
    // 第一步：诊断当前状态
    console.log('📋 第一步：诊断当前状态');
    console.log('-'.repeat(40));
    
    // 检查权限记录
    const permissions = await query(`SELECT * FROM wechat_permissions WHERE openid = ?`, [xukaimingOpenid]);
    console.log(`🔍 许勋翔权限记录: ${permissions.length} 条`);
    
    if (permissions.length === 0) {
      console.log('❌ 问题确认：许勋翔没有权限记录，无法接收微信通知');
    } else {
      permissions.forEach((perm, i) => {
        console.log(`   权限${i+1}: 门店${perm.store_id} | ${perm.real_name} | ${perm.status}`);
      });
    }
    
    // 第二步：修复权限问题
    console.log('\n📋 第二步：修复权限问题');
    console.log('-'.repeat(40));
    
    console.log('🔧 正在创建许勋翔的全部酒店权限...');
    await query(`
      INSERT OR REPLACE INTO wechat_permissions (
        openid, store_id, real_name, phone, status, 
        approved_at, approved_by, applied_at
      ) VALUES (?, ?, ?, ?, ?, datetime('now'), ?, datetime('now'))
    `, [xukaimingOpenid, 0, '许勋翔', '13800138888', 'approved', 'system']);
    
    console.log('✅ 权限记录已创建');
    
    // 验证权限修复
    const updatedPermissions = await query(`SELECT * FROM wechat_permissions WHERE openid = ?`, [xukaimingOpenid]);
    console.log(`📊 更新后权限记录: ${updatedPermissions.length} 条`);
    
    // 第三步：验证通知接收者列表
    console.log('\n📋 第三步：验证通知接收者列表');
    console.log('-'.repeat(40));
    
    const receivers = await WechatPermission.getNotificationReceivers(1);
    console.log(`📱 门店1通知接收者: ${receivers.length} 人`);
    
    if (receivers.includes(xukaimingOpenid)) {
      console.log('✅ 许勋翔现在在接收者列表中');
    } else {
      console.log('❌ 许勋翔仍不在接收者列表中');
      console.log('🔍 接收者列表:', receivers);
    }
    
    // 第四步：创建真实工单并发送通知
    console.log('\n📋 第四步：创建真实工单并发送通知');
    console.log('-'.repeat(40));
    
    let feedbackId;
    try {
      // 尝试创建反馈记录
      const result = await query(`
        INSERT INTO feedback (store_id, room_number, content, contact, status, created_at)
        VALUES (?, ?, ?, ?, ?, datetime('now'))
      `, [1, '1001', '【测试】空调制冷效果不好需要维修', '13800138888', 'received']);
      feedbackId = result.lastInsertRowid || result.insertId;
    } catch (error) {
      if (error.message.includes('room_id')) {
        console.log('⚠️ 检测到room_id约束，尝试使用room_id字段...');
        const result = await query(`
          INSERT INTO feedback (store_id, room_id, room_number, content, contact, status, created_at)
          VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
        `, [1, 1, '1001', '【测试】空调制冷效果不好需要维修', '13800138888', 'received']);
        feedbackId = result.lastInsertRowid || result.insertId;
      } else {
        throw error;
      }
    }
    
    console.log(`✅ 工单创建成功，ID: ${feedbackId}`);
    
    // 准备发送新工单通知
    const feedbackData = {
      id: feedbackId,
      storeId: 1,
      storeName: '珠海海印店',
      roomNumber: '1001',
      content: '【测试】空调制冷效果不好需要维修',
      contact: '13800138888'
    };
    
    console.log('\n📱 发送新工单微信通知...');
    console.log('通知内容预览:');
    console.log(`   工单号: FB${feedbackId}`);
    console.log(`   投诉门店: ${feedbackData.storeName}-${feedbackData.roomNumber}`);
    console.log(`   投诉原因: ${feedbackData.content}`);
    console.log(`   负责人: 待接单 ✅`);
    console.log(`   接收者: 许勋翔 (${xukaimingOpenid})`);
    
    const notificationResult = await wechatService.sendNewFeedbackNotification(feedbackData);
    
    console.log('\n📤 微信通知发送结果:');
    if (notificationResult.success) {
      console.log('✅ 通知发送成功！');
      console.log(`📱 接收者数量: ${notificationResult.receiverCount}`);
      
      if (notificationResult.results) {
        notificationResult.results.forEach((result, index) => {
          console.log(`   接收者${index + 1}: ${result.success ? '✅ 成功' : '❌ 失败'} (${result.openId})`);
          if (result.msgid || result.messageId) {
            console.log(`   消息ID: ${result.msgid || result.messageId}`);
          }
          if (result.error) {
            console.log(`   错误信息: ${result.error}`);
          }
        });
      }
    } else {
      console.log('❌ 通知发送失败');
      console.log(`错误: ${notificationResult.error}`);
    }
    
    // 第五步：最终诊断结果
    console.log('\n📊 最终诊断结果');
    console.log('='.repeat(60));
    console.log(`📝 测试工单ID: ${feedbackId}`);
    console.log(`👤 管理员: 许勋翔 (${xukaimingOpenid})`);
    console.log(`🔧 权限状态: ${updatedPermissions.length > 0 ? '✅ 已修复' : '❌ 仍有问题'}`);
    console.log(`📱 通知发送: ${notificationResult.success ? '✅ 成功' : '❌ 失败'}`);
    
    if (notificationResult.success) {
      console.log('\n🎉 诊断完成 - 问题已解决！');
      console.log('📱 许勋翔现在应该能在微信公众号收到工单通知了');
      console.log('🔍 请立即检查微信公众号是否收到通知！');
      console.log('');
      console.log('💡 通知内容应该显示：');
      console.log('   📢 工单投诉通知');
      console.log(`   🆔 工单号: FB${feedbackId}`);
      console.log('   🏨 投诉门店: 珠海海印店-1001');
      console.log('   📝 投诉原因: 【测试】空调制冷效果不好需要维修');
      console.log('   👤 负责人: 待接单 ✅');
    } else {
      console.log('\n⚠️ 诊断完成 - 仍有问题');
      console.log('❌ 微信通知发送失败，可能的原因：');
      console.log('   1. 微信公众号配置问题（AppID/AppSecret）');
      console.log('   2. 模板ID无效或未审核通过');
      console.log('   3. 许勋翔未关注微信公众号');
      console.log('   4. 微信API调用限制');
      console.log('');
      console.log('💡 建议检查：');
      console.log('   - 登录微信公众平台检查模板消息状态');
      console.log('   - 确认许勋翔已关注公众号');
      console.log('   - 检查系统微信配置');
    }
    
  } catch (error) {
    console.error('\n❌ 诊断失败:', error.message);
    console.error('详细错误:', error);
  }
}

finalDiagnosis(); 