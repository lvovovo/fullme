const { query } = require('./config/database');
const WechatPermission = require('./models/WechatPermission');
const Feedback = require('./models/Feedback');
const wechatService = require('./services/wechatService');
const axios = require('axios');

async function updateXukaimingAndTestFlow() {
  console.log('🎯 更新许勋翔权限并测试完整工单流程');
  console.log('='.repeat(80));

  const xukaimingOpenid = 'opN8Q5wPFuAQeuqaPfykeMxhiGCo';
  const baseUrl = 'http://localhost:3000';

  try {
    // 步骤1：更新许勋翔权限为全部酒店
    console.log('📋 步骤1：更新许勋翔权限为全部酒店');
    console.log('-'.repeat(50));
    
    const updateResult = await query(`
      UPDATE wechat_permissions 
      SET store_id = 0 
      WHERE openid = ?
    `, [xukaimingOpenid]);
    
    if (updateResult.affectedRows > 0) {
      console.log('✅ 许勋翔权限已更新：现在可以接收全部酒店工单');
    } else {
      console.log('⚠️ 未找到许勋翔的权限记录');
    }

    // 验证更新结果
    const permission = await WechatPermission.findByOpenId(xukaimingOpenid);
    if (permission && permission.length > 0) {
      console.log(`✅ 权限验证：${permission[0].real_name}, 门店ID=${permission[0].store_id} (0=全部酒店)`);
    }

    console.log('\n📋 步骤2：创建真实工单');
    console.log('-'.repeat(50));
    
    // 创建一个真实的工单
    const feedbackId = await Feedback.create({
      room_id: 10, // 使用房间1001
      content: '🔧 空调制冷效果不好，温度调不下来，请派人检修',
      contact: '13800138888',
      store_id: 1, // 门店1
      status: 'pending'
    });
    
    console.log(`✅ 真实工单创建成功: ID=${feedbackId}`);
    console.log(`📋 工单内容: 空调制冷效果不好，需要检修`);
    console.log(`📍 房间: 1001`);

    console.log('\n📋 步骤3：发送新工单通知给许勋翔');
    console.log('-'.repeat(50));
    
    // 发送真实的微信通知
    const newFeedbackData = {
      id: feedbackId,
      storeId: 1,
      storeName: '珠海海印店',
      roomNumber: '1001',
      content: '🔧 空调制冷效果不好，温度调不下来，请派人检修',
      contact: '13800138888'
    };

    console.log('📱 正在发送新工单微信通知...');
    const notificationResult = await wechatService.sendNewFeedbackNotification(newFeedbackData);
    
    if (notificationResult.success) {
      console.log(`✅ 新工单通知发送成功!`);
      console.log(`📱 接收者数量: ${notificationResult.receiverCount}`);
      notificationResult.results.forEach((result, index) => {
        console.log(`   通知${index + 1}: ${result.success ? '发送成功' : '发送失败'} (${result.openId})`);
        if (result.msgid) {
          console.log(`   消息ID: ${result.msgid}`);
        }
      });
    } else {
      console.log(`⚠️ 新工单通知发送失败: ${notificationResult.error}`);
    }

    console.log('\n📋 步骤4：等待处理...');
    console.log('-'.repeat(50));
    console.log('⏰ 请在微信公众号查看新工单通知');
    console.log('📱 点击通知可以跳转到工单处理页面');
    console.log('⏰ 等待5秒后自动模拟接单...');
    
    // 等待5秒
    await new Promise(resolve => setTimeout(resolve, 5000));

    console.log('\n📋 步骤5：许勋翔接单处理');
    console.log('-'.repeat(50));
    
    console.log('👤 许勋翔接单处理中...');
    const processingResponse = await axios.post(`${baseUrl}/admin/feedback/${feedbackId}/status`, {
      status: 'in-progress',
      openid: xukaimingOpenid
    });

    if (processingResponse.data.success) {
      console.log(`✅ 接单成功! 处理人: ${processingResponse.data.handlerName}`);
      console.log(`📱 进度通知: ${processingResponse.data.notificationSent ? '发送成功' : '发送失败'}`);
      if (processingResponse.data.notificationSent) {
        console.log('📱 微信通知: "许勋翔处理中" 已发送');
      }
    } else {
      console.log(`❌ 接单失败: ${processingResponse.data.message}`);
    }

    console.log('\n⏰ 等待3秒后完成工单...');
    await new Promise(resolve => setTimeout(resolve, 3000));

    console.log('\n📋 步骤6：许勋翔完成工单');
    console.log('-'.repeat(50));
    
    console.log('👤 许勋翔完成工单...');
    const completionResponse = await axios.post(`${baseUrl}/admin/feedback/${feedbackId}/status`, {
      status: 'completed',
      openid: xukaimingOpenid
    });

    if (completionResponse.data.success) {
      console.log(`✅ 工单完成! 处理人: ${completionResponse.data.handlerName}`);
      console.log(`📱 完成通知: ${completionResponse.data.notificationSent ? '发送成功' : '发送失败'}`);
      if (completionResponse.data.notificationSent) {
        console.log('📱 微信通知: "许勋翔已完成" 已发送');
      }
    } else {
      console.log(`❌ 完成失败: ${completionResponse.data.message}`);
    }

    console.log('\n🎉 完整流程测试完成!');
    console.log('='.repeat(80));
    console.log('📊 操作总结:');
    console.log('✅ 许勋翔权限已更新为全部酒店');
    console.log('✅ 真实工单已创建并发送微信通知');
    console.log('✅ 许勋翔接单时发送"处理中"通知');
    console.log('✅ 许勋翔完成时发送"已完成"通知');
    console.log('');
    console.log('📱 请在微信公众号查看以下通知:');
    console.log('   1. 新工单通知');
    console.log('   2. 许勋翔处理中通知');
    console.log('   3. 许勋翔已完成通知');
    console.log('='.repeat(80));

    console.log('\n📋 工单信息保留（不自动删除）:');
    console.log(`📝 工单ID: ${feedbackId}`);
    console.log(`📍 房间: 1001`);
    console.log(`📋 状态: 已完成`);
    console.log(`👤 处理人: 许勋翔`);

  } catch (error) {
    console.error('\n❌ 操作失败:', error.message);
    console.error('详细错误:', error);
  }
}

// 检查服务器状态
async function checkServer() {
  try {
    await axios.get('http://localhost:3000');
    return true;
  } catch (error) {
    return false;
  }
}

// 主函数
async function main() {
  console.log('🔍 检查服务器状态...');
  
  if (!(await checkServer())) {
    console.log('❌ 服务器未运行，请先启动: npm run dev');
    return;
  }
  
  console.log('✅ 服务器运行中，开始操作...\n');
  await updateXukaimingAndTestFlow();
}

main(); 