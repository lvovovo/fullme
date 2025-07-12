const readline = require('readline');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function askQuestion(question) {
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      resolve(answer.trim());
    });
  });
}

async function showWechatConfigGuide() {
  console.log('📋 微信公众号配置信息获取指南');
  console.log('='.repeat(50));
  console.log();
  
  console.log('🎯 您需要获取以下4个关键信息:');
  console.log('   1. AppID (应用ID)');
  console.log('   2. AppSecret (应用密钥)');
  console.log('   3. 模板消息ID');
  console.log('   4. 管理员微信OpenID');
  console.log();

  const step = await askQuestion('请选择要查看的步骤 (1-4) 或输入 "all" 查看全部: ');
  console.log();

  if (step === 'all' || step === '1') {
    console.log('📱 步骤1: 获取 AppID 和 AppSecret');
    console.log('─'.repeat(40));
    console.log('1. 访问微信公众平台: https://mp.weixin.qq.com');
    console.log('2. 使用管理员账号登录');
    console.log('3. 点击左侧菜单 "开发" → "基本配置"');
    console.log('4. 在"开发者ID"部分可以看到:');
    console.log('   - AppID (应用ID): 类似 wx1234567890abcdef');
    console.log('   - AppSecret (应用密钥): 点击"重置"或"查看"获取');
    console.log('');
    console.log('⚠️ 注意: AppSecret只显示一次，请立即复制保存！');
    console.log();
  }

  if (step === 'all' || step === '2') {
    console.log('🔧 步骤2: 配置服务器地址 (可选)');
    console.log('─'.repeat(40));
    console.log('1. 在"基本配置"页面找到"服务器配置"');
    console.log('2. 填写以下信息:');
    console.log('   - URL: https://fumi-service-2025.loca.lt/wechat');
    console.log('   - Token: fumi_wechat_token_2024');
    console.log('   - EncodingAESKey: 点击"随机生成"');
    console.log('   - 消息加解密方式: 明文模式');
    console.log('3. 点击"提交"保存配置');
    console.log();
  }

  if (step === 'all' || step === '3') {
    console.log('📧 步骤3: 申请模板消息');
    console.log('─'.repeat(40));
    console.log('1. 点击左侧菜单 "功能" → "模板消息"');
    console.log('2. 点击"新增模板消息"');
    console.log('3. 搜索关键词: "投诉建议" 或 "通知"');
    console.log('4. 选择合适的模板，建议选择包含以下字段的:');
    console.log('   - 投诉人/客户');
    console.log('   - 联系方式');
    console.log('   - 时间');
    console.log('   - 内容/详情');
    console.log('5. 申请成功后获得模板ID，类似: ABC123DEF456GHI789');
    console.log();
    console.log('💡 如果没有合适的模板，可以选择"通用通知"模板');
    console.log();
  }

  if (step === 'all' || step === '4') {
    console.log('👤 步骤4: 获取管理员OpenID');
    console.log('─'.repeat(40));
    console.log('方法1 - 通过公众号后台:');
    console.log('1. 管理员关注您的微信公众号');
    console.log('2. 管理员向公众号发送任意消息');
    console.log('3. 在公众号后台 "消息管理" 中查看用户列表');
    console.log('4. 点击用户头像查看详细信息，获取OpenID');
    console.log();
    console.log('方法2 - 通过开发工具:');
    console.log('1. 在微信开发者工具中模拟用户消息');
    console.log('2. 查看消息的FromUserName字段即为OpenID');
    console.log();
    console.log('方法3 - 在线测试:');
    console.log('1. 配置好服务器后，管理员发送消息');
    console.log('2. 在服务器日志中查看OpenID');
    console.log();
  }

  console.log('📋 配置信息模板');
  console.log('─'.repeat(40));
  console.log('请将获取到的信息按以下格式记录:');
  console.log();
  console.log('AppID: wx____________________');
  console.log('AppSecret: ________________________________');
  console.log('模板ID: ________________________________');
  console.log('管理员OpenID: ________________________________');
  console.log('管理员姓名: ________________');
  console.log('管理员手机: ________________');
  console.log();

  console.log('🚀 获取完信息后，运行以下命令开始配置:');
  console.log('   node implement-wechat-solution.js');
  console.log();

  const needHelp = await askQuestion('是否需要查看其他步骤？(y/n): ');
  if (needHelp.toLowerCase() === 'y') {
    console.log();
    await showWechatConfigGuide();
  } else {
    console.log('\n📞 如果遇到问题，请参考以下资源:');
    console.log('   - 微信公众平台开发文档: https://developers.weixin.qq.com/doc/');
    console.log('   - 模板消息接口文档: https://developers.weixin.qq.com/doc/offiaccount/Message_Management/Template_Message_Interface.html');
    console.log();
    console.log('✨ 祝您配置顺利！');
    rl.close();
  }
}

if (require.main === module) {
  showWechatConfigGuide().catch(console.error);
} 