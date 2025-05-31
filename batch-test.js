require('dotenv').config();
const wechatService = require('./services/wechatService');

// 手动设置环境变量确保加载
process.env.WECHAT_APP_ID = "wx87977770524c8d03";
process.env.WECHAT_APP_SECRET = "8197cb9a017a5b0d0991c61b4ddca599";
process.env.WECHAT_TOKEN = "zhhyzs582";
process.env.WECHAT_TEMPLATE_FEEDBACK = "ifyRATy7cfxAPOv2_OpgjLNe_iVowhFVY7Zfz7CLsc0";
process.env.WECHAT_ADMIN_OPENIDS = "opN8Q5_BzQt-7Muy-jtsUjpd-JSc";
process.env.WECHAT_NOTIFICATION_ENABLED = "true";

const testMessages = [
  { roomNumber: '101', content: '空调温度调节不了，请安排维修', contact: '13800138001', feedback: '设备维修' },
  { roomNumber: '205', content: '浴室热水供应不足，水温不够热', contact: '13800138002', feedback: '热水问题' },
  { roomNumber: '302', content: '房间WiFi信号很弱，无法上网', contact: '13800138003', feedback: '网络问题' },
  { roomNumber: '418', content: '床单有污渍，希望重新更换', contact: '13800138004', feedback: '清洁问题' },
  { roomNumber: '506', content: '电视遥控器失灵，无法操作', contact: '13800138005', feedback: '设备故障' },
  { roomNumber: '612', content: '隔音效果不好，隔壁太吵', contact: '13800138006', feedback: '隔音问题' },
  { roomNumber: '723', content: '房间缺少毛巾和洗漱用品', contact: '13800138007', feedback: '用品补充' },
  { roomNumber: '801', content: '窗户无法开关，通风不良', contact: '13800138008', feedback: '通风问题' },
  { roomNumber: '909', content: '房间灯光太暗，不方便阅读', contact: '13800138009', feedback: '照明问题' },
  { roomNumber: '1008', content: '服务很好！房间干净，很满意', contact: '13800138010', feedback: '满意好评' }
];

async function sendBatchTests() {
  console.log('🚀 开始批量发送10条测试消息...');
  
  for (let i = 0; i < testMessages.length; i++) {
    const msg = testMessages[i];
    console.log(`📨 [${i + 1}/10] 房间${msg.roomNumber}: ${msg.content}`);
    
    try {
      const result = await wechatService.sendFeedbackNotification({
        roomNumber: msg.roomNumber,
        content: msg.content,
        contact: msg.contact,
        storeName: '富米酒店',
        feedback: msg.feedback
      });
      
      if (result.success) {
        console.log(`✅ 发送成功!`);
      } else {
        console.log(`❌ 发送失败`);
      }
      
      // 等待1秒
      await new Promise(resolve => setTimeout(resolve, 1000));
      
    } catch (error) {
      console.log(`💥 错误: ${error.message}`);
    }
  }
  
  console.log('\n🎉 10条测试消息发送完成！请查看您的微信！');
}

sendBatchTests(); 