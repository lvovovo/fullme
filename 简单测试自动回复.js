// 简单测试自动回复配置
const WechatReplyManager = require('./tools/wechat-reply-manager');

console.log('🔧 测试自动回复配置管理工具...\n');

const manager = new WechatReplyManager();

// 显示当前配置
console.log('📋 当前配置:');
manager.showConfig();

console.log('\n🔍 测试关键词匹配:');

// 测试各种关键词
const testTexts = [
  '房间有问题',
  '我要反馈',
  '帮助',
  '联系客服',
  '几点开门',
  '需要打扫房间',
  '你好'
];

testTexts.forEach(text => {
  console.log(`\n--- 测试: "${text}" ---`);
  manager.testKeyword(text);
});

console.log('\n✅ 本地测试完成！');
console.log('\n💡 配置文件位置: config/wechat-auto-reply.js');
console.log('🛠️ 管理工具位置: tools/wechat-reply-manager.js');
