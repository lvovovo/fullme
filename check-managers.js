const { query } = require('./config/database');

async function checkManagers() {
  try {
    const result = await query('SELECT openid, real_name, store_id FROM wechat_permissions WHERE status = "approved"');
    console.log('管理员数据:');
    result.forEach(r => {
      console.log('OpenID:', r.openid);
      console.log('姓名:', r.real_name);
      console.log('门店ID:', r.store_id);
      console.log('---');
    });
  } catch (error) {
    console.error('错误:', error.message);
  }
}

checkManagers();
