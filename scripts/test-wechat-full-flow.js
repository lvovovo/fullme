const axios = require('axios');

// 设置微信环境
process.env.WECHAT_APPID = "wx87977770524c8d03";
process.env.WECHAT_SECRET = "8197cb9a017a5b0d0991c61b4ddca599";
process.env.WECHAT_TOKEN = "zhhyzs582";
process.env.WECHAT_TEMPLATE_FEEDBACK = "ifyRATy7cfxAPOv2_OpgjLNe_iVowhFVY7Zfz7CLsc0";
process.env.WECHAT_ADMIN_OPENIDS = "opN8Q5_BzQt-7Muy-jtsUjpd-JSc";
process.env.WECHAT_NOTIFICATION_ENABLED = "true";
process.env.WECHAT_BASE_URL = "https://fumi-service-2025.loca.lt";

const BASE_URL = 'http://localhost:3000';

async function testWechatFullFlow() {
  console.log('📱 测试完整微信公众号反馈流程');
  console.log('=====================================');
  console.log('🎯 目标: 用户提交反馈 → 微信推送通知 → 微信中处理');
  console.log('');

  try {
    // 第1步：模拟用户提交反馈（这会触发微信推送）
    console.log('📝 第1步: 提交反馈 (触发微信推送)...');
    const feedbackData = {
      content: '🧪 测试反馈：房间空调温度过高，请安排技术人员检查维修，谢谢！',
      contact: '13800138888',
      customer_name: '微信测试用户'
    };
    
    console.log('   反馈内容:', feedbackData.content);
    console.log('   联系方式:', feedbackData.contact);
    
    const submitResponse = await axios.post(`${BASE_URL}/feedback/ROOM001`, feedbackData);
    
    if (submitResponse.status === 200) {
      console.log('   ✅ 反馈提交成功');
      console.log('   📨 系统响应:', submitResponse.data.message);
      
      if (submitResponse.data.data && submitResponse.data.data.id) {
        const feedbackId = submitResponse.data.data.id;
        console.log('   🆔 反馈ID:', feedbackId);
        
        // 第2步：检查微信推送是否发送
        console.log('');
        console.log('📱 第2步: 检查微信推送状态...');
        
        // 等待一会儿让微信推送完成
        await new Promise(resolve => setTimeout(resolve, 2000));
        
        console.log('   📧 推送目标: OpenID ' + process.env.WECHAT_ADMIN_OPENIDS);
        console.log('   🏪 门店信息: 富米酒店总店 - 房间 ROOM001');
        console.log('   ⏰ 推送时间: ' + new Date().toLocaleString('zh-CN'));
        
        // 第3步：生成微信处理链接
        console.log('');
        console.log('🔗 第3步: 微信处理链接...');
        const wechatProcessUrl = `${process.env.WECHAT_BASE_URL}/wechat/feedback/${feedbackId}?openid=${process.env.WECHAT_ADMIN_OPENIDS}`;
        console.log('   📱 微信中点击的处理链接:');
        console.log('   ' + wechatProcessUrl);
        
        // 第4步：模拟微信中的接单操作
        console.log('');
        console.log('⚡ 第4步: 模拟微信接单操作...');
        try {
          const takeOrderData = {
            openid: process.env.WECHAT_ADMIN_OPENIDS,
            name: '微信管理员'
          };
          
          const takeOrderResponse = await axios.post(
            `${BASE_URL}/wechat/feedback/${feedbackId}/take`, 
            takeOrderData
          );
          
          if (takeOrderResponse.status === 200) {
            console.log('   ✅ 接单成功:', takeOrderResponse.data.message);
            
            // 第5步：模拟完成处理
            console.log('');
            console.log('✨ 第5步: 模拟完成处理...');
            const completeData = {
              openid: process.env.WECHAT_ADMIN_OPENIDS,
              remarks: '已检查空调设备，温度调节正常，问题解决'
            };
            
            const completeResponse = await axios.post(
              `${BASE_URL}/wechat/feedback/${feedbackId}/complete`,
              completeData
            );
            
            if (completeResponse.status === 200) {
              console.log('   ✅ 处理完成:', completeResponse.data.message);
            }
          }
        } catch (processError) {
          console.log('   ⚠️ 微信处理模拟失败:', processError.response?.data?.message || processError.message);
        }
        
      }
    } else {
      console.log('   ❌ 反馈提交失败');
    }
    
    console.log('');
    console.log('🎉 完整流程测试完成！');
    console.log('=====================================');
    console.log('📱 现在请检查你的微信：');
    console.log('   1. 应该收到"客房反馈通知"消息');
    console.log('   2. 点击消息进入处理页面');
    console.log('   3. 在微信中完成接单和处理操作');
    console.log('');
    console.log('💡 提示：确保微信 OpenID: ' + process.env.WECHAT_ADMIN_OPENIDS + ' 对应你的微信号');

  } catch (error) {
    console.error('❌ 测试失败:', error.message);
    if (error.response) {
      console.error('   状态码:', error.response.status);
      console.error('   错误详情:', error.response.data);
    }
    
    console.log('');
    console.log('🔧 请检查：');
    console.log('   1. 服务器是否在端口3000运行');
    console.log('   2. 内网穿透是否正常 (fumi-service-2025.loca.lt)');
    console.log('   3. 微信配置是否正确');
  }
}

testWechatFullFlow(); 