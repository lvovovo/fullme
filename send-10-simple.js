const axios = require('axios');

const config = {
  appId: 'wx87977770524c8d03',
  appSecret: '8197cb9a017a5b0d0991c61b4ddca599',
  templateId: 'ifyRATy7cfxAPOv2_OpgjLNe_iVowhFVY7Zfz7CLsc0',
  openId: 'opN8Q5_BzQt-7Muy-jtsUjpd-JSc'
};

// 10条简洁的测试消息
const messages = [
  { room: '101', content: '空调故障需要维修', contact: '13800138001' },
  { room: '205', content: '热水温度不够', contact: '13800138002' },
  { room: '302', content: 'WiFi信号很弱', contact: '13800138003' },
  { room: '418', content: '床单需要更换', contact: '13800138004' },
  { room: '506', content: '电视遥控器坏了', contact: '13800138005' },
  { room: '612', content: '隔音效果不好', contact: '13800138006' },
  { room: '723', content: '缺少洗漱用品', contact: '13800138007' },
  { room: '801', content: '窗户关不严', contact: '13800138008' },
  { room: '909', content: '房间灯光太暗', contact: '13800138009' },
  { room: '1008', content: '服务很好很满意', contact: '13800138010' }
];

async function send10Messages() {
  console.log('🚀 开始发送10条简洁测试消息...');
  
  try {
    // 获取Access Token
    const tokenResponse = await axios.get(`https://api.weixin.qq.com/cgi-bin/token?grant_type=client_credential&appid=${config.appId}&secret=${config.appSecret}`);
    const accessToken = tokenResponse.data.access_token;
    console.log('✅ Access Token获取成功');
    
    let successCount = 0;
    
    for (let i = 0; i < messages.length; i++) {
      const msg = messages[i];
      console.log(`\n📨 [${i + 1}/10] 房间${msg.room}: ${msg.content}`);
      
      const message = {
        touser: config.openId,
        template_id: config.templateId,
        data: {
          thing1: { value: '客房反馈' },
          character_string2: { value: msg.room },
          time35: { value: new Date().toLocaleString('zh-CN') },
          thing4: { value: msg.contact },
          thing5: { value: '富米酒店' },
          thing9: { value: msg.content }
        }
      };
      
      try {
        const url = `https://api.weixin.qq.com/cgi-bin/message/template/send?access_token=${accessToken}`;
        const response = await axios.post(url, message);
        
        if (response.data.errcode === 0) {
          successCount++;
          console.log(`✅ 发送成功! ID: ${response.data.msgid}`);
        } else {
          console.log(`❌ 发送失败: ${response.data.errmsg}`);
        }
        
        // 间隔1秒
        if (i < messages.length - 1) {
          await new Promise(resolve => setTimeout(resolve, 1000));
        }
        
      } catch (error) {
        console.log(`💥 发送错误: ${error.message}`);
      }
    }
    
    console.log('\n' + '='.repeat(50));
    console.log(`📊 发送完成! 成功: ${successCount}/10`);
    console.log(`📈 成功率: ${(successCount / 10 * 100).toFixed(1)}%`);
    console.log('\n🎉 请立即查看您的微信，您应该收到了10条推送消息！');
    
  } catch (error) {
    console.error('💥 发送过程出错:', error.message);
  }
}

send10Messages(); 