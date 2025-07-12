#!/usr/bin/env node

/**
 * 富米内部系统 - BASE_URL 配置脚本
 * 用于在阿里云部署时快速配置公网域名
 */

const fs = require('fs');
const path = require('path');
const readline = require('readline');

console.log('🚀 富米内部系统 - BASE_URL 配置向导');
console.log('=====================================');
console.log('');
console.log('此工具帮助您配置公网域名，解决微信二维码扫描问题。');
console.log('');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

async function askQuestion(question) {
  return new Promise((resolve) => {
    rl.question(question, resolve);
  });
}

async function main() {
  try {
    console.log('请选择配置方式：');
    console.log('1. 输入完整域名 (推荐)');
    console.log('2. 输入IP地址');
    console.log('3. 查看当前配置');
    console.log('');
    
    const choice = await askQuestion('请输入选择 (1-3): ');
    
    if (choice === '3') {
      // 显示当前配置
      showCurrentConfig();
      rl.close();
      return;
    }
    
    let baseUrl = '';
    
    if (choice === '1') {
      // 域名配置
      console.log('');
      console.log('🌐 域名配置');
      console.log('请输入您的域名，例如：');
      console.log('  fumi.example.com');
      console.log('  hotel.yoursite.cn');
      console.log('');
      
      const domain = await askQuestion('请输入域名: ');
      
      if (!domain.trim()) {
        console.log('❌ 域名不能为空');
        rl.close();
        return;
      }
      
      const useHttps = await askQuestion('是否使用HTTPS? (y/N): ');
      const protocol = useHttps.toLowerCase() === 'y' ? 'https' : 'http';
      
      baseUrl = `${protocol}://${domain.trim()}`;
      
    } else if (choice === '2') {
      // IP配置
      console.log('');
      console.log('🔗 IP地址配置');
      console.log('请输入您的公网IP地址，例如：123.456.789.123');
      console.log('⚠️  注意：微信可能无法访问IP地址，建议使用域名');
      console.log('');
      
      const ip = await askQuestion('请输入IP地址: ');
      
      if (!ip.trim()) {
        console.log('❌ IP地址不能为空');
        rl.close();
        return;
      }
      
      const port = await askQuestion('端口号 (默认3000): ');
      const finalPort = port.trim() || '3000';
      
      baseUrl = `http://${ip.trim()}:${finalPort}`;
      
    } else {
      console.log('❌ 无效选择');
      rl.close();
      return;
    }
    
    // 确认配置
    console.log('');
    console.log('📋 配置预览：');
    console.log(`BASE_URL = ${baseUrl}`);
    console.log('');
    console.log('生成的微信回调地址将是：');
    console.log(`${baseUrl}/wechat/add-manager-callback`);
    console.log('');
    
    const confirm = await askQuestion('确认保存此配置? (Y/n): ');
    
    if (confirm.toLowerCase() === 'n') {
      console.log('❌ 已取消配置');
      rl.close();
      return;
    }
    
    // 保存配置
    await saveConfig(baseUrl);
    
    console.log('');
    console.log('✅ 配置保存成功！');
    console.log('');
    console.log('📋 接下来的步骤：');
    console.log('1. 重启服务：npm start');
    console.log('2. 测试二维码生成功能');
    console.log('3. 使用微信扫描二维码验证');
    console.log('');
    console.log('🔧 如需修改配置，重新运行此脚本即可');
    
  } catch (error) {
    console.error('❌ 配置失败:', error.message);
  } finally {
    rl.close();
  }
}

function showCurrentConfig() {
  const envPath = path.join(__dirname, '.env');
  
  console.log('');
  console.log('📄 当前配置：');
  console.log('=====================================');
  
  if (fs.existsSync(envPath)) {
    const envContent = fs.readFileSync(envPath, 'utf8');
    const baseUrlMatch = envContent.match(/^BASE_URL=(.*)$/m);
    
    if (baseUrlMatch) {
      console.log(`BASE_URL = ${baseUrlMatch[1]}`);
    } else {
      console.log('BASE_URL = 未配置 (将使用 http://localhost:3000)');
    }
  } else {
    console.log('BASE_URL = 未配置 (将使用 http://localhost:3000)');
    console.log('');
    console.log('💡 提示：.env 文件不存在，首次部署时会自动创建');
  }
  
  console.log('=====================================');
}

async function saveConfig(baseUrl) {
  const envPath = path.join(__dirname, '.env');
  let envContent = '';
  
  // 读取现有配置
  if (fs.existsSync(envPath)) {
    envContent = fs.readFileSync(envPath, 'utf8');
    
    // 更新 BASE_URL
    if (envContent.includes('BASE_URL=')) {
      envContent = envContent.replace(/^BASE_URL=.*$/m, `BASE_URL=${baseUrl}`);
    } else {
      envContent += `\nBASE_URL=${baseUrl}\n`;
    }
  } else {
    // 创建新的 .env 文件
    envContent = `# 富米内部系统 - 环境配置文件
# 由配置向导自动生成

# 应用基本配置
NODE_ENV=production
PORT=3000
SESSION_SECRET=fumi-guest-service-secret-key-2024

# 公网访问地址
BASE_URL=${baseUrl}

# 数据库配置
DB_TYPE=sqlite

# 微信公众号配置（如需要请修改）
WECHAT_APP_ID=your_app_id_here
WECHAT_APP_SECRET=your_app_secret_here
WECHAT_TOKEN=fumi_wechat_token_2024
WECHAT_ENCODING_AES_KEY=your_encoding_aes_key_here

# 微信模板消息配置
WECHAT_TEMPLATE_FEEDBACK=your_template_id_here
WECHAT_TEMPLATE_NEW_FEEDBACK=your_template_id_here
WECHAT_TEMPLATE_PROGRESS_UPDATE=your_template_id_here
WECHAT_TEMPLATE_COMPLETION=your_template_id_here

# 微信管理员配置
WECHAT_ADMIN_OPENIDS=your_admin_openid_here
WECHAT_NOTIFICATION_ENABLED=false
WECHAT_PERMISSION_ENABLED=true
WECHAT_AUTO_APPROVE=false
`;
  }
  
  // 写入文件
  fs.writeFileSync(envPath, envContent, 'utf8');
}

// 运行配置向导
if (require.main === module) {
  main().catch(console.error);
}

module.exports = { saveConfig, showCurrentConfig }; 