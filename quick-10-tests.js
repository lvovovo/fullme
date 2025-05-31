const axios = require('axios');

const config = {
  appId: 'wx87977770524c8d03',
  appSecret: '8197cb9a017a5b0d0991c61b4ddca599',
  templateId: 'ifyRATy7cfxAPOv2_OpgjLNe_iVowhFVY7Zfz7CLsc0',
  openId: 'opN8Q5_BzQt-7Muy-jtsUjpd-JSc'
};

// 获取Access Token
async function getAccessToken() {
  try {
    const response = await axios.get(`https://api.weixin.qq.com/cgi-bin/token?grant_type=client_credential&appid=${config.appId}&secret=${config.appSecret}`);
    return response.data.access_token;
  } catch (error) {
    throw new Error('获取Access Token失败');
  }
}

// 发送模板消息
async function sendTemplateMessage(accessToken, data) {
  const url = `https://api.weixin.qq.com/cgi-bin/message/template/send?access_token=${accessToken}`;
  
  const message = {
    touser: config.openId,
    template_id: config.templateId,
    data: {
      thing1: { value: '客房反馈' },
      character_string2: { value: data.roomNumber },
      time35: { value: new Date().toLocaleString('zh-CN') },
      thing4: { value: data.contact },
      thing5: { value: '富米酒店' },
      thing9: { value: data.content }
    }
  };
  
  try {
    const response = await axios.post(url, message);
    return response.data;
  } catch (error) {
    throw error;
  }
}

// 10条测试消息
const testData = [
  { roomNumber: '101', content: '空调温度调节不了，请安排维修', contact: '13800138001' },
  { roomNumber: '205', content: '浴室热水供应不足，水温不够热', contact: '13800138002' },
  { roomNumber: '302', content: '房间WiFi信号很弱，无法上网', contact: '13800138003' },
  { roomNumber: '418', content: '床单有污渍，希望重新更换', contact: '13800138004' },
  { roomNumber: '506', content: '电视遥控器失灵，无法操作', contact: '13800138005' },
  { roomNumber: '612', content: '隔音效果不好，隔壁太吵', contact: '13800138006' },
  { roomNumber: '723', content: '房间缺少毛巾和洗漱用品', contact: '13800138007' },
  { roomNumber: '801', content: '窗户无法开关，通风不良', contact: '13800138008' },
  { roomNumber: '909', content: '房间灯光太暗，不方便阅读', contact: '13800138009' },
  { roomNumber: '1008', content: '服务很好！房间干净，很满意', contact: '13800138010' }
];

async function send10Messages() {
  console.log('🚀 开始向您的专属公众号发送10条测试消息...');
  console.log(`📱 目标公众号: ${config.appId}`);
  console.log(`👤 接收者: ${config.openId.slice(0,8)}...`);
  console.log('='.repeat(50));
  
  try {
    // 获取Access Token
    console.log('🔑 获取Access Token...');
    const accessToken = await getAccessToken();
    console.log('✅ Access Token获取成功');
    
    let successCount = 0;
    
    for (let i = 0; i < testData.length; i++) {
      const data = testData[i];
      console.log(`\n📨 [${i + 1}/10] 房间${data.roomNumber}: ${data.content}`);
      
      try {
        const result = await sendTemplateMessage(accessToken, data);
        
        if (result.errcode === 0) {
          successCount++;
          console.log(`✅ 发送成功! 消息ID: ${result.msgid}`);
        } else {
          console.log(`❌ 发送失败: ${result.errmsg}`);
        }
        
        // 间隔1秒
        if (i < testData.length - 1) {
          console.log('⏳ 等待1秒...');
          await new Promise(resolve => setTimeout(resolve, 1000));
        }
        
      } catch (error) {
        console.log(`💥 发送错误: ${error.message}`);
      }
    }
    
    console.log('\n' + '='.repeat(50));
    console.log(`📊 发送完成! 成功: ${successCount}/10`);
    console.log(`📈 成功率: ${(successCount / 10 * 100).toFixed(1)}%`);
    
    if (successCount > 0) {
      console.log('\n🎉 恭喜！测试消息已发送到您的专属公众号！');
      console.log('📱 请立即查看您的微信，您将收到多条推送消息');
      console.log('🏆 这些消息模拟了不同的客房反馈场景');
    }
    
  } catch (error) {
    console.error('💥 发送过程出错:', error.message);
  }
}

send10Messages(); 