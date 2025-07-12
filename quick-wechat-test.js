const wechatService = require('./services/wechatService');

// 测试单个工单
const testCase = {
  id: 401,
  storeId: 1,
  storeName: '珠海海印店',
  roomNumber: '111',
  content: '四点',
  contact: '18288338888',
  status: 'received',
  handlerId: null,
  handlerOpenId: null,
  handlerName: null
};

console.log('🧪 测试微信模板格式调整...');
console.log('测试内容:', testCase.content);
console.log('期望显示: 当前进度=四点, 产品名称=珠海海印店-111号房间');
console.log('');

async function test() {
  try {
    const result = await wechatService.sendFeedbackNotification(testCase);
    console.log('✅ 测试完成！请检查微信消息');
    console.log('发送结果:', result);
  } catch (error) {
    console.error('❌ 测试失败:', error.message);
  }
}

test(); 