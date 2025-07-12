const axios = require('axios');

console.log('🆕 测试新的自动回复配置系统...\n');

// 测试各种关键词
const testCases = [
  { name: '反馈问题', text: '房间有问题' },
  { name: '投诉', text: '我要投诉' },
  { name: '报修', text: '空调坏了' },
  { name: '帮助', text: '帮助' },
  { name: '功能说明', text: '怎么用' },
  { name: '联系方式', text: '联系客服' },
  { name: '营业时间', text: '几点开门' },
  { name: '房间服务', text: '需要打扫房间' },
  { name: '普通消息', text: '你好' },
  { name: '英文帮助', text: 'help' }
];

async function testAutoReply(testCase) {
  const baseUrl = 'http://8.138.197.23:3000';
  
  const messageXml = `<xml>
<ToUserName><![CDATA[gh_123456789]]></ToUserName>
<FromUserName><![CDATA[test_openid_001]]></FromUserName>
<CreateTime>1234567890</CreateTime>
<MsgType><![CDATA[text]]></MsgType>
<Content><![CDATA[${testCase.text}]]></Content>
</xml>`;
  
  try {
    console.log(`📱 测试: ${testCase.name}`);
    console.log(`发送: "${testCase.text}"`);
    
    const response = await axios.post(`${baseUrl}/wechat`, messageXml, {
      headers: {
        'Content-Type': 'text/xml'
      },
      timeout: 10000
    });
    
    if (response.data && response.data.includes('<xml>')) {
      // 解析回复内容
      const replyMatch = response.data.match(/<Content><!\[CDATA\[(.*?)\]\]><\/Content>/s);
      const replyContent = replyMatch ? replyMatch[1] : '无内容';
      
      console.log(`✅ 自动回复:`);
      console.log(`${replyContent}`);
      
      // 检查是否是预期的回复类型
      if (replyContent.includes('扫描房间内的二维码')) {
        console.log(`🎯 回复类型: 反馈指引`);
      } else if (replyContent.includes('主要功能')) {
        console.log(`🎯 回复类型: 功能说明`);
      } else if (replyContent.includes('联系我们')) {
        console.log(`🎯 回复类型: 联系方式`);
      } else if (replyContent.includes('营业时间')) {
        console.log(`🎯 回复类型: 营业时间`);
      } else if (replyContent.includes('房间服务')) {
        console.log(`🎯 回复类型: 房间服务`);
      } else {
        console.log(`🎯 回复类型: 默认回复`);
      }
      
    } else {
      console.log(`✅ 响应: ${response.data}`);
    }
    
  } catch (error) {
    console.log(`❌ 测试失败: ${error.message}`);
  }
  
  console.log('---');
}

async function testSubscribeEvent() {
  const baseUrl = 'http://8.138.197.23:3000';
  
  const eventXml = `<xml>
<ToUserName><![CDATA[gh_123456789]]></ToUserName>
<FromUserName><![CDATA[test_openid_001]]></FromUserName>
<CreateTime>1234567890</CreateTime>
<MsgType><![CDATA[event]]></MsgType>
<Event><![CDATA[subscribe]]></Event>
</xml>`;
  
  try {
    console.log(`🎉 测试: 关注事件`);
    
    const response = await axios.post(`${baseUrl}/wechat`, eventXml, {
      headers: {
        'Content-Type': 'text/xml'
      },
      timeout: 10000
    });
    
    if (response.data && response.data.includes('<xml>')) {
      const replyMatch = response.data.match(/<Content><!\[CDATA\[(.*?)\]\]><\/Content>/s);
      const replyContent = replyMatch ? replyMatch[1] : '无内容';
      
      console.log(`✅ 关注欢迎消息:`);
      console.log(`${replyContent}`);
    }
    
  } catch (error) {
    console.log(`❌ 测试失败: ${error.message}`);
  }
  
  console.log('---');
}

async function runTests() {
  // 测试关注事件
  await testSubscribeEvent();
  
  // 测试各种文本消息
  for (const testCase of testCases) {
    await testAutoReply(testCase);
    // 等待500ms避免请求过快
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  
  console.log('\n🎉 测试完成！');
  console.log('\n📋 新的自动回复配置系统特点:');
  console.log('1. ✅ 基于配置文件的灵活管理');
  console.log('2. ✅ 支持多关键词匹配');
  console.log('3. ✅ 优先级排序');
  console.log('4. ✅ 完全匹配和包含匹配');
  console.log('5. ✅ 丰富的回复内容');
  
  console.log('\n🛠️ 管理工具使用方法:');
  console.log('- 查看配置: node tools/wechat-reply-manager.js show');
  console.log('- 测试关键词: node tools/wechat-reply-manager.js test "测试文本"');
  console.log('- 添加规则: node tools/wechat-reply-manager.js add "规则名" "关键词" "回复内容"');
}

// 执行测试
runTests().catch(error => {
  console.error('测试执行失败:', error);
});
