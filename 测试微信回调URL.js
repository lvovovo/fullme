const axios = require('axios');
const crypto = require('crypto');

console.log('🔗 测试微信回调URL验证...\n');

// 微信配置
const token = 'zhhyzs582';
const timestamp = Math.floor(Date.now() / 1000).toString();
const nonce = 'test123456';
const echostr = 'hello_world_test';

// 生成签名
function generateSignature(token, timestamp, nonce) {
  const tmpArr = [token, timestamp, nonce].sort();
  const tmpStr = tmpArr.join('');
  const sha1 = crypto.createHash('sha1');
  sha1.update(tmpStr);
  return sha1.digest('hex');
}

async function testWechatCallback() {
  const baseUrl = 'http://8.138.197.23:3000';
  const signature = generateSignature(token, timestamp, nonce);
  
  try {
    console.log('📋 测试参数:');
    console.log(`Token: ${token}`);
    console.log(`Timestamp: ${timestamp}`);
    console.log(`Nonce: ${nonce}`);
    console.log(`Signature: ${signature}`);
    console.log(`Echostr: ${echostr}`);
    console.log('---');
    
    // 测试GET请求（微信验证）
    console.log('🔍 测试微信服务器验证...');
    const response = await axios.get(`${baseUrl}/wechat`, {
      params: {
        signature,
        timestamp,
        nonce,
        echostr
      },
      timeout: 10000
    });
    
    if (response.data === echostr) {
      console.log('✅ 微信服务器验证成功！');
      console.log(`返回: ${response.data}`);
    } else {
      console.log('❌ 微信服务器验证失败');
      console.log(`期望: ${echostr}`);
      console.log(`实际: ${response.data}`);
    }
    
  } catch (error) {
    console.log(`❌ 测试失败: ${error.message}`);
    if (error.response) {
      console.log(`状态码: ${error.response.status}`);
      console.log(`响应: ${error.response.data}`);
    }
  }
}

async function testMessagePost() {
  const baseUrl = 'http://8.138.197.23:3000';
  
  try {
    console.log('\n📱 测试消息推送处理...');
    
    // 模拟微信消息XML
    const messageXml = `<xml>
<ToUserName><![CDATA[gh_123456789]]></ToUserName>
<FromUserName><![CDATA[test_openid_001]]></FromUserName>
<CreateTime>1234567890</CreateTime>
<MsgType><![CDATA[text]]></MsgType>
<Content><![CDATA[你好]]></Content>
</xml>`;
    
    const response = await axios.post(`${baseUrl}/wechat`, messageXml, {
      headers: {
        'Content-Type': 'text/xml'
      },
      timeout: 10000
    });
    
    console.log('✅ 消息处理成功！');
    console.log(`响应类型: ${response.headers['content-type']}`);
    
    if (response.data && response.data.includes('<xml>')) {
      // 解析回复内容
      const replyMatch = response.data.match(/<Content><!\[CDATA\[(.*?)\]\]><\/Content>/);
      const replyContent = replyMatch ? replyMatch[1] : '无内容';
      console.log(`自动回复: ${replyContent}`);
    } else {
      console.log(`响应: ${response.data}`);
    }
    
  } catch (error) {
    console.log(`❌ 消息处理失败: ${error.message}`);
    if (error.response) {
      console.log(`状态码: ${error.response.status}`);
      console.log(`响应: ${error.response.data}`);
    }
  }
}

// 执行测试
async function runTests() {
  await testWechatCallback();
  await testMessagePost();
  
  console.log('\n🎉 测试完成！');
  console.log('\n📋 微信公众号配置状态:');
  console.log('1. 回调URL: http://8.138.197.23:3000/wechat');
  console.log('2. Token: zhhyzs582');
  console.log('3. 自动回复: 已实现');
  console.log('4. 工单通知: 已启用');
  
  console.log('\n💡 如何在微信公众平台配置:');
  console.log('1. 登录 https://mp.weixin.qq.com');
  console.log('2. 进入"开发" → "基本配置"');
  console.log('3. 服务器配置:');
  console.log('   - URL: http://8.138.197.23:3000/wechat');
  console.log('   - Token: zhhyzs582');
  console.log('   - 消息加解密方式: 明文模式');
  console.log('4. 点击"启用"');
}

runTests().catch(error => {
  console.error('测试执行失败:', error);
});
