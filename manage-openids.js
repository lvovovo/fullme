require('dotenv').config();
const fs = require('fs');
const path = require('path');

/**
 * OpenID管理工具
 * 用于添加、删除、查看微信推送接收者
 */

// 读取当前的.env文件
function readEnvFile() {
  const envPath = path.join(__dirname, '.env');
  if (!fs.existsSync(envPath)) {
    console.log('⚠️ .env文件不存在，将创建新文件');
    return {};
  }
  
  const content = fs.readFileSync(envPath, 'utf8');
  const env = {};
  
  content.split('\n').forEach(line => {
    const [key, value] = line.split('=');
    if (key && value) {
      env[key.trim()] = value.trim();
    }
  });
  
  return env;
}

// 写入.env文件
function writeEnvFile(envData) {
  const envPath = path.join(__dirname, '.env');
  const content = Object.entries(envData)
    .map(([key, value]) => `${key}=${value}`)
    .join('\n');
  
  fs.writeFileSync(envPath, content);
  console.log('✅ .env文件已更新');
}

// 显示当前配置的OpenID列表
function showCurrentOpenIDs() {
  const env = readEnvFile();
  const openIds = env.WECHAT_ADMIN_OPENIDS || '';
  
  console.log('\n📋 当前配置的管理员OpenID：');
  console.log('='.repeat(50));
  
  if (!openIds) {
    console.log('❌ 还没有配置任何OpenID');
    return [];
  }
  
  const idList = openIds.split(',').map(id => id.trim()).filter(id => id);
  idList.forEach((id, index) => {
    console.log(`${index + 1}. ${id}`);
  });
  
  console.log(`\n总计：${idList.length} 个管理员`);
  return idList;
}

// 添加新的OpenID
function addOpenID(newOpenId, name = '') {
  if (!newOpenId || newOpenId.length < 20) {
    console.log('❌ OpenID格式不正确，请检查');
    return false;
  }
  
  const env = readEnvFile();
  const currentIds = env.WECHAT_ADMIN_OPENIDS || '';
  const idList = currentIds.split(',').map(id => id.trim()).filter(id => id);
  
  if (idList.includes(newOpenId)) {
    console.log('⚠️ 该OpenID已经存在');
    return false;
  }
  
  idList.push(newOpenId);
  env.WECHAT_ADMIN_OPENIDS = idList.join(',');
  
  writeEnvFile(env);
  console.log(`✅ 已添加OpenID: ${newOpenId} ${name ? `(${name})` : ''}`);
  return true;
}

// 删除OpenID
function removeOpenID(targetOpenId) {
  const env = readEnvFile();
  const currentIds = env.WECHAT_ADMIN_OPENIDS || '';
  const idList = currentIds.split(',').map(id => id.trim()).filter(id => id);
  
  const newList = idList.filter(id => id !== targetOpenId);
  
  if (newList.length === idList.length) {
    console.log('❌ 找不到该OpenID');
    return false;
  }
  
  env.WECHAT_ADMIN_OPENIDS = newList.join(',');
  writeEnvFile(env);
  console.log(`✅ 已删除OpenID: ${targetOpenId}`);
  return true;
}

// 测试推送到所有管理员
async function testPushToAll() {
  console.log('\n🚀 测试推送到所有管理员...');
  
  try {
    const wechatService = require('./services/wechatService');
    const result = await wechatService.sendFeedbackNotification({
      roomNumber: '测试房间',
      content: '这是一条测试推送消息',
      contact: '测试联系方式',
      storeName: '富米酒店测试'
    });
    
    console.log('📱 推送结果:', JSON.stringify(result, null, 2));
    
    if (result.success) {
      console.log('✅ 推送测试成功！请检查所有管理员的微信');
    } else {
      console.log('❌ 推送测试失败:', result.error);
    }
  } catch (error) {
    console.log('💥 测试出错:', error.message);
  }
}

// 主菜单
function showMenu() {
  console.log('\n🎯 微信OpenID管理工具');
  console.log('='.repeat(50));
  console.log('1. 查看当前配置的OpenID');
  console.log('2. 添加新的管理员OpenID');
  console.log('3. 删除管理员OpenID');
  console.log('4. 测试推送到所有管理员');
  console.log('5. 退出');
  console.log('='.repeat(50));
}

// 命令行参数处理
const args = process.argv.slice(2);

if (args.length === 0) {
  showMenu();
  showCurrentOpenIDs();
  console.log('\n💡 使用方法：');
  console.log('查看OpenID: node manage-openids.js show');
  console.log('添加OpenID: node manage-openids.js add <OpenID> [姓名]');
  console.log('删除OpenID: node manage-openids.js remove <OpenID>');
  console.log('测试推送: node manage-openids.js test');
} else {
  const command = args[0];
  
  switch (command) {
    case 'show':
      showCurrentOpenIDs();
      break;
      
    case 'add':
      if (args[1]) {
        addOpenID(args[1], args[2]);
        showCurrentOpenIDs();
      } else {
        console.log('❌ 请提供OpenID');
        console.log('用法: node manage-openids.js add <OpenID> [姓名]');
      }
      break;
      
    case 'remove':
      if (args[1]) {
        removeOpenID(args[1]);
        showCurrentOpenIDs();
      } else {
        console.log('❌ 请提供要删除的OpenID');
        console.log('用法: node manage-openids.js remove <OpenID>');
      }
      break;
      
    case 'test':
      testPushToAll();
      break;
      
    default:
      console.log('❌ 未知命令:', command);
      showMenu();
  }
} 