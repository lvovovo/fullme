const { exec } = require('child_process');
const util = require('util');
const execAsync = util.promisify(exec);

async function checkWhitelistConfig() {
  console.log('🔍 查看当前白名单配置...\n');
  
  try {
    // 1. 检查环境变量中的管理员OpenID
    console.log('📋 1. 环境变量配置:');
    const envResult = await execAsync('ssh -i public/fullme-zhfumi-key.pem root@8.138.197.23 "cd /opt/feedback_new && grep -E \\"WECHAT_ADMIN_OPENIDS|ADMIN\\" .env"');
    console.log(envResult.stdout);
    
    // 2. 检查数据库中的权限配置
    console.log('\n📋 2. 数据库权限配置:');
    const dbResult = await execAsync('ssh -i public/fullme-zhfumi-key.pem root@8.138.197.23 "cd /opt/feedback_new && sqlite3 data/fumi.db \\"SELECT openid, real_name, phone, store_id, status FROM wechat_permissions WHERE status = \'approved\';\\" 2>/dev/null || echo \'权限表不存在或为空\'"');
    console.log(dbResult.stdout);
    
    // 3. 检查门店信息
    console.log('\n📋 3. 门店信息:');
    const storeResult = await execAsync('ssh -i public/fullme-zhfumi-key.pem root@8.138.197.23 "cd /opt/feedback_new && sqlite3 data/fumi.db \\"SELECT id, name FROM stores;\\" 2>/dev/null || echo \'门店表不存在或为空\'"');
    console.log(storeResult.stdout);
    
    // 4. 检查微信配置文件
    console.log('\n📋 4. 微信配置文件:');
    const configResult = await execAsync('ssh -i public/fullme-zhfumi-key.pem root@8.138.197.23 "cd /opt/feedback_new && ls -la config/wechat.js && head -20 config/wechat.js" 2>/dev/null || echo "配置文件不存在"');
    console.log(configResult.stdout);
    
    // 5. 解析并显示白名单信息
    console.log('\n📊 白名单配置总结:');
    console.log('='.repeat(50));
    
    // 从环境变量提取OpenID
    const envMatch = envResult.stdout.match(/WECHAT_ADMIN_OPENIDS=(.+)/);
    if (envMatch) {
      const adminOpenIds = envMatch[1].trim().split(',');
      console.log('🔑 环境变量中的管理员OpenID:');
      adminOpenIds.forEach((openid, index) => {
        console.log(`   ${index + 1}. ${openid.trim()}`);
      });
    } else {
      console.log('❌ 未找到环境变量中的管理员OpenID配置');
    }
    
    // 从数据库结果提取权限信息
    if (dbResult.stdout && !dbResult.stdout.includes('权限表不存在')) {
      console.log('\n👥 数据库中的已授权用户:');
      const lines = dbResult.stdout.trim().split('\n');
      lines.forEach((line, index) => {
        if (line.trim()) {
          const parts = line.split('|');
          if (parts.length >= 5) {
            console.log(`   ${index + 1}. OpenID: ${parts[0]}`);
            console.log(`      姓名: ${parts[1] || '未设置'}`);
            console.log(`      电话: ${parts[2] || '未设置'}`);
            console.log(`      门店ID: ${parts[3]} (${parts[3] === '0' ? '所有门店' : '特定门店'})`);
            console.log(`      状态: ${parts[4]}`);
            console.log('');
          }
        }
      });
    } else {
      console.log('\n❌ 数据库中没有已授权的用户');
    }
    
    // 门店信息
    if (storeResult.stdout && !storeResult.stdout.includes('门店表不存在')) {
      console.log('\n🏪 系统中的门店:');
      const storeLines = storeResult.stdout.trim().split('\n');
      storeLines.forEach((line, index) => {
        if (line.trim()) {
          const parts = line.split('|');
          if (parts.length >= 2) {
            console.log(`   ${parts[0]}. ${parts[1]}`);
          }
        }
      });
    }
    
    console.log('\n' + '='.repeat(50));
    console.log('💡 说明:');
    console.log('- 环境变量中的OpenID是超级管理员，拥有所有权限');
    console.log('- 数据库中store_id=0表示对所有门店有权限');
    console.log('- 数据库中store_id>0表示只对特定门店有权限');
    
  } catch (error) {
    console.error('❌ 查看配置失败:', error.message);
  }
}

checkWhitelistConfig();
