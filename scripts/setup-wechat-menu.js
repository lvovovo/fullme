// 设置微信公众号配置 (来自WECHAT_PERMISSION_GUIDE.md)
process.env.WECHAT_APPID = 'wx87977770524c8d03';
process.env.WECHAT_SECRET = '8197cb9a017a5b0d0991c61b4ddca599';
process.env.WECHAT_TOKEN = 'zhhyzs582';
process.env.WECHAT_BASE_URL = 'https://fumi-service-2025.loca.lt';
process.env.WECHAT_ADMIN_OPENIDS = 'opN8Q5_BzQt-7Muy-jtsUjpd-JSc';

const wechatService = require('../services/wechatService');

/**
 * 配置微信公众号菜单
 */
async function setupWechatMenu() {
  try {
    console.log('🚀 开始配置微信公众号菜单...');

    // 菜单配置
    const menuConfig = {
      "button": [
        {
          "name": "客房服务",
          "sub_button": [
            {
              "type": "view",
              "name": "申请权限",
              "url": `${process.env.WECHAT_BASE_URL || 'https://your-domain.com'}/wechat/apply`
            },
            {
              "type": "view", 
              "name": "配置指南",
              "url": `${process.env.WECHAT_BASE_URL || 'https://your-domain.com'}/wechat/openid`
            }
          ]
        },
        {
          "name": "我的权限",
          "type": "view",
          "url": `${process.env.WECHAT_BASE_URL || 'https://your-domain.com'}/wechat/apply`
        },
        {
          "name": "关于",
          "sub_button": [
            {
              "type": "click",
              "name": "获取OpenID", 
              "key": "GET_OPENID"
            },
            {
              "type": "click",
              "name": "联系客服",
              "key": "CONTACT_SERVICE"
            }
          ]
        }
      ]
    };

    // 获取access token
    const accessToken = await wechatService.getAccessToken();
    console.log('✅ 获取access token成功');

    // 发送菜单创建请求
    const axios = require('axios');
    const response = await axios.post(
      `https://api.weixin.qq.com/cgi-bin/menu/create?access_token=${accessToken}`,
      menuConfig,
      {
        headers: {
          'Content-Type': 'application/json; charset=utf-8'
        }
      }
    );

    if (response.data.errcode === 0) {
      console.log('🎉 微信菜单配置成功！');
      console.log('\n📋 菜单结构:');
      console.log('├── 客房服务');
      console.log('│   ├── 申请权限 (权限申请页面)');
      console.log('│   └── 配置指南 (OpenID获取指南)');
      console.log('├── 我的权限 (权限状态查看)');
      console.log('└── 关于');
      console.log('    ├── 获取OpenID (点击事件)');
      console.log('    └── 联系客服 (点击事件)');
      
      console.log('\n💡 提示:');
      console.log('- 用户现在可以通过"客房服务 → 申请权限"进入权限申请流程');
      console.log('- 点击"我的权限"可以查看当前权限状态');
      console.log('- 菜单更新可能需要24小时生效，或取消关注后重新关注立即生效');
    } else {
      console.error('❌ 菜单配置失败:', response.data);
    }

  } catch (error) {
    console.error('💥 配置微信菜单失败:', error.message);
    
    // 提供手动配置指导
    console.log('\n🔧 手动配置指南:');
    console.log('1. 登录微信公众平台 https://mp.weixin.qq.com');
    console.log('2. 进入"自定义菜单"功能');
    console.log('3. 创建以下菜单结构:');
    console.log('   - 客房服务 → 申请权限 (网页链接)');
    console.log('   - 我的权限 (网页链接)');
    console.log('   - 关于 → 获取OpenID (点击事件)');
    console.log('4. 对应的URL和事件key请参考上面的配置');
  }
}

// 如果直接运行此脚本
if (require.main === module) {
  setupWechatMenu().then(() => {
    console.log('\n✨ 脚本执行完毕');
    process.exit(0);
  }).catch(error => {
    console.error('脚本执行失败:', error);
    process.exit(1);
  });
}

module.exports = setupWechatMenu; 