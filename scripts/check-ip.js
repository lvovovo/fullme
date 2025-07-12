const https = require('https');

console.log('🌐 检查当前公网IP地址...');
console.log('=====================================');

// 检查多个IP服务
const ipServices = [
  'https://api.ipify.org',
  'https://ipinfo.io/ip',
  'https://api.ip.sb/ip'
];

async function checkIP(url) {
  return new Promise((resolve) => {
    const request = https.get(url, { timeout: 5000 }, (response) => {
      let data = '';
      response.on('data', chunk => data += chunk);
      response.on('end', () => {
        resolve(data.trim());
      });
    });
    
    request.on('error', () => resolve(null));
    request.setTimeout(5000);
  });
}

async function getCurrentIP() {
  console.log('🔍 查询当前公网IP...');
  
  for (const service of ipServices) {
    try {
      const ip = await checkIP(service);
      if (ip && ip.match(/^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/)) {
        console.log(`✅ 当前公网IP: ${ip} (来源: ${service})`);
        
        console.log('');
        console.log('📋 微信配置更新指南:');
        console.log('=====================================');
        console.log('1. 登录微信公众平台: https://mp.weixin.qq.com');
        console.log('2. 进入"开发 → 基本配置"');
        console.log('3. 在"IP白名单"中添加以下IP:');
        console.log(`   📍 ${ip}`);
        console.log('   📍 或使用网段: 116.7.218.0/24');
        console.log('4. 保存配置');
        console.log('5. 重新运行微信测试');
        
        console.log('');
        console.log('⚡ 快速测试命令:');
        console.log('   node scripts/final-wechat-solution-fixed.js');
        
        return ip;
      }
    } catch (error) {
      console.log(`❌ ${service}: 查询失败`);
    }
  }
  
  console.log('❌ 无法获取公网IP地址');
  console.log('💡 请手动查询: https://whatismyipaddress.com/');
  return null;
}

getCurrentIP(); 