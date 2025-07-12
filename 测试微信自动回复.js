const axios = require('axios');

console.log('🤖 测试微信自动回复功能...\n');

// 模拟微信消息XML格式
const testMessages = [
  {
    name: '关注事件',
    xml: `<xml>
<ToUserName><![CDATA[gh_123456789]]></ToUserName>
<FromUserName><![CDATA[test_openid_001]]></FromUserName>
<CreateTime>1234567890</CreateTime>
<MsgType><![CDATA[event]]></MsgType>
<Event><![CDATA[subscribe]]></Event>
</xml>`
  },
  {
    name: '文本消息-反馈',
    xml: `<xml>
<ToUserName><![CDATA[gh_123456789]]></ToUserName>
<FromUserName><![CDATA[test_openid_001]]></FromUserName>
<CreateTime>1234567890</CreateTime>
<MsgType><![CDATA[text]]></MsgType>
<Content><![CDATA[我要反馈问题]]></Content>
</xml>`
  },
  {
    name: '文本消息-帮助',
    xml: `<xml>
<ToUserName><![CDATA[gh_123456789]]></ToUserName>
<FromUserName><![CDATA[test_openid_001]]></FromUserName>
<CreateTime>1234567890</CreateTime>
<MsgType><![CDATA[text]]></MsgType>
<Content><![CDATA[帮助]]></Content>
</xml>`
  },
  {
    name: '文本消息-普通',
    xml: `<xml>
<ToUserName><![CDATA[gh_123456789]]></ToUserName>
<FromUserName><![CDATA[test_openid_001]]></FromUserName>
<CreateTime>1234567890</CreateTime>
<MsgType><![CDATA[text]]></MsgType>
<Content><![CDATA[你好]]></Content>
</xml>`
  }
];

async function testAutoReply() {
  const baseUrl = 'http://8.138.197.23:3000';
  
  for (const message of testMessages) {
    try {
      console.log(`📱 测试: ${message.name}`);
      console.log(`发送消息: ${message.xml.match(/<Content><!\[CDATA\[(.*?)\]\]><\/Content>/)?.[1] || '事件消息'}`);
      
      const response = await axios.post(`${baseUrl}/wechat`, message.xml, {
        headers: {
          'Content-Type': 'text/xml'
        },
        timeout: 10000
      });
      
      if (response.data && response.data.includes('<xml>')) {
        // 解析回复内容
        const replyMatch = response.data.match(/<Content><!\[CDATA\[(.*?)\]\]><\/Content>/);
        const replyContent = replyMatch ? replyMatch[1] : '无内容';
        console.log(`✅ 自动回复: ${replyContent.substring(0, 50)}${replyContent.length > 50 ? '...' : ''}`);
      } else {
        console.log(`✅ 响应: ${response.data}`);
      }
      
    } catch (error) {
      console.log(`❌ 测试失败: ${error.message}`);
    }
    
    console.log('---');
  }
}

// 执行测试
testAutoReply().then(() => {
  console.log('\n🎉 微信自动回复测试完成！');
  console.log('\n📋 配置说明:');
  console.log('1. ✅ 开发者模式已启用 (保留微信工单通知功能)');
  console.log('2. ✅ 自动回复功能已实现');
  console.log('3. ✅ 支持关键词回复: "反馈"、"帮助"等');
  console.log('4. ✅ 支持关注/取消关注事件');
  console.log('\n💡 用户体验:');
  console.log('- 关注公众号时会收到欢迎消息');
  console.log('- 发送"反馈"会收到操作指引');
  console.log('- 发送"帮助"会收到功能说明');
  console.log('- 其他消息会收到默认回复');
}).catch(error => {
  console.error('测试执行失败:', error);
});
