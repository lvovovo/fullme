console.log('⏳ 等待微信IP白名单配置...\n');

console.log('📋 配置步骤:');
console.log('='.repeat(50));
console.log('1. 登录微信公众平台: https://mp.weixin.qq.com');
console.log('2. 进入"开发" → "基本配置"');
console.log('3. 在"IP白名单"中添加以下IP:');
console.log('   📍 116.7.219.169');
console.log('   📍 或使用网段: 116.7.219.0/24');
console.log('4. 保存配置');
console.log('5. 等待配置生效（约2-5分钟）');
console.log('='.repeat(50));

console.log('\n🔧 配置完成后，运行以下命令测试:');
console.log('   node 测试微信工单提醒.js');

console.log('\n📱 预期结果:');
console.log('- ✅ Access Token获取成功');
console.log('- ✅ 模板消息发送成功');
console.log('- ✅ 您的微信收到工单通知');

console.log('\n💡 提示:');
console.log('- 配置完成后，用户扫码提交反馈时会自动发送微信通知');
console.log('- 通知会发送给所有配置的管理员OpenID');
console.log('- 当前配置的管理员: opN8Q5wPFuAQeuqaPfykeMxhiGCo, opN8Q5_BzQt-7Muy-jtsUjpd-JSc');
