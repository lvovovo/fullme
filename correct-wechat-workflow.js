require('dotenv').config();
const { query } = require('./config/database.js');
const axios = require('axios');

// 正确的微信工单流程测试
async function correctWechatWorkflow() {
  console.log('\n🎯 正确的微信工单流程测试...\n');
  
  try {
    // 微信配置
    const appId = process.env.WECHAT_APP_ID;
    const appSecret = process.env.WECHAT_APP_SECRET;
    const templateId = process.env.WECHAT_TEMPLATE_FEEDBACK;
    const openId = 'opN8Q5wPFuAQeuqaPfykeMxhiGCo';
    
    // 获取Access Token
    console.log('🔐 获取微信Access Token...');
    const tokenResponse = await axios.get('https://api.weixin.qq.com/cgi-bin/token', {
      params: { grant_type: 'client_credential', appid: appId, secret: appSecret },
      timeout: 30000
    });
    
    if (!tokenResponse.data.access_token) {
      throw new Error('获取Access Token失败');
    }
    const accessToken = tokenResponse.data.access_token;
    console.log('✅ Access Token获取成功');
    
    // 发送微信模板消息的通用函数
    async function sendWechatMessage(templateData, url, messageType) {
      const messageRequest = {
        touser: openId,
        template_id: templateId,
        url: url,
        data: templateData
      };
      
      console.log(`📤 发送${messageType}:`, JSON.stringify(templateData, null, 2));
      
      const response = await axios.post(
        `https://api.weixin.qq.com/cgi-bin/message/template/send?access_token=${accessToken}`,
        messageRequest,
        { timeout: 30000, headers: { 'Content-Type': 'application/json' } }
      );
      
      console.log(`📱 ${messageType}结果:`, response.data.errcode === 0 ? '✅ 成功' : '❌ 失败');
      if (response.data.errcode !== 0) {
        console.log('错误信息:', response.data.errmsg);
      } else {
        console.log('消息ID:', response.data.msgid);
      }
      
      return response.data.errcode === 0;
    }
    
    // 1. 准备数据
    console.log('\n📋 准备测试数据...');
    let stores = await query('SELECT * FROM stores LIMIT 1');
    const store = stores[0];
    
    let rooms = await query('SELECT * FROM rooms WHERE store_id = ? LIMIT 1', [store.id]);
    const room = rooms[0];
    
    console.log(`✅ 门店: ${store.name}, 房间: ${room.room_number}`);
    
    // 2. 第一步：用户提交反馈 → 状态：待接单
    console.log('\n📝 步骤1：用户提交反馈...');
    const feedbackResult = await query(`
      INSERT INTO feedback (room_id, store_id, content, contact, status) 
      VALUES (?, ?, ?, ?, ?)
    `, [room.id, store.id, '卫生间热水器无法点火，请尽快维修', '13800138000', 'pending']);
    
    const feedbackId = feedbackResult.insertId;
    console.log(`✅ 反馈提交成功，ID: ${feedbackId}`);
    
    // 发送新反馈通知 - 负责人显示"待接单"
    console.log('\n📲 发送新反馈通知（待接单状态）...');
    const newFeedbackData = {
      character_string1: { value: `FB${feedbackId}` },
      thing5: { value: `${store.name}-${room.room_number}` },
      thing2: { value: '卫生间热水器无法点火，请尽快维修' },
      thing6: { value: '待接单' }  // 🔥 关键：显示待接单
    };
    
    const newFeedbackUrl = `http://localhost:3000/admin/feedback/${feedbackId}?openid=${encodeURIComponent(openId)}`;
    const newFeedbackSuccess = await sendWechatMessage(newFeedbackData, newFeedbackUrl, '新反馈通知');
    
    // 等待2秒
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // 3. 第二步：许勋翔接单 → 状态：处理中
    console.log('\n🔄 步骤2：许勋翔接单处理...');
    
    // 获取处理人姓名
    const handlerData = await query(`
      SELECT real_name FROM wechat_permissions 
      WHERE openid = ? AND status = 'approved'
    `, [openId]);
    const handlerName = handlerData[0]?.real_name || '处理人员';
    
    // 更新数据库：接单
    await query(`
      UPDATE feedback 
      SET status = ?, handler_openid = ?, updated_at = datetime('now')
      WHERE id = ?
    `, ['in-progress', openId, feedbackId]);
    
    console.log(`👤 ${handlerName} 已接单`);
    
    // 发送接单通知 - 显示"许勋翔处理中"
    const progressData = {
      character_string1: { value: `FB${feedbackId}` },
      thing5: { value: `${store.name}-${room.room_number}` },
      thing2: { value: '工单已被接单，正在处理中' },
      thing6: { value: `${handlerName}处理中` }  // 🔥 关键：显示许勋翔处理中
    };
    
    const progressUrl = `http://localhost:3000/admin/feedback/${feedbackId}?openid=${encodeURIComponent(openId)}`;
    const progressSuccess = await sendWechatMessage(progressData, progressUrl, '接单处理通知');
    
    // 等待2秒
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // 4. 第三步：许勋翔完成工单 → 状态：已完成
    console.log('\n✅ 步骤3：许勋翔完成工单...');
    
    // 更新数据库：完成
    await query(`
      UPDATE feedback 
      SET status = ?, updated_at = datetime('now')
      WHERE id = ?
    `, ['completed', feedbackId]);
    
    console.log(`✅ ${handlerName} 已完成工单`);
    
    // 发送完成通知 - 显示"许勋翔已完成"
    const completionData = {
      character_string1: { value: `FB${feedbackId}` },
      thing5: { value: `${store.name}-${room.room_number}` },
      thing2: { value: '工单处理已完成，感谢您的耐心等待' },
      thing6: { value: `${handlerName}已完成` }  // 🔥 关键：显示许勋翔已完成
    };
    
    const completionUrl = `http://localhost:3000/admin/feedback/${feedbackId}?openid=${encodeURIComponent(openId)}`;
    const completionSuccess = await sendWechatMessage(completionData, completionUrl, '完成通知');
    
    // 5. 汇总测试结果
    console.log('\n🎯 正确工单流程测试结果:');
    console.log('='.repeat(60));
    console.log(`🏷️  工单编号: FB${feedbackId}`);
    console.log(`🏪  门店房间: ${store.name}-${room.room_number}`);
    console.log(`👤  处理人员: ${handlerName}`);
    console.log(`📱  新反馈通知(待接单): ${newFeedbackSuccess ? '✅ 成功' : '❌ 失败'}`);
    console.log(`🔄  接单通知(${handlerName}处理中): ${progressSuccess ? '✅ 成功' : '❌ 失败'}`);
    console.log(`✅  完成通知(${handlerName}已完成): ${completionSuccess ? '✅ 成功' : '❌ 失败'}`);
    
    const successCount = [newFeedbackSuccess, progressSuccess, completionSuccess].filter(Boolean).length;
    
    if (successCount === 3) {
      console.log('\n🎉 完美！正确的工单流程全部成功！');
      console.log('请立即检查您的微信公众号，应该收到3条通知:');
      console.log(`  📩 新反馈: FB${feedbackId} (负责人：待接单)`);
      console.log(`  🔄 接单通知: ${handlerName}处理中`);
      console.log(`  ✅完成通知: ${handlerName}已完成`);
      console.log('\n✨ 现在工单流程逻辑正确:');
      console.log('  1️⃣ 新反馈 → 待接单');
      console.log('  2️⃣ 有人接单 → 显示处理人');
      console.log('  3️⃣ 处理完成 → 显示完成人');
      console.log('  🔔 每次状态变更都发送微信提醒');
    } else {
      console.log(`\n⚠️ 部分通知发送失败 (成功: ${successCount}/3)`);
    }
    
    console.log('\n🔗 管理员页面:');
    console.log(`http://localhost:3000/admin/feedback/${feedbackId}`);
    
  } catch (error) {
    console.error('\n❌ 正确工单流程测试失败:', error.message);
    console.error('错误详情:', error);
  }
}

// 运行正确的工单流程测试
correctWechatWorkflow(); 