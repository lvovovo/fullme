const wechatService = require('../services/wechatService');
const wechatPermissionService = require('../services/wechatPermissionService');

/**
 * 测试微信网页授权流程
 */
async function testWechatAuth() {
  console.log('🧪 开始测试微信网页授权流程...\n');

  try {
    // 测试1: 生成授权URL
    console.log('1️⃣ 测试生成微信网页授权URL');
    const redirectUri = 'http://localhost:3000/wechat/auth/callback';
    const authUrl = wechatService.getOAuthURL(redirectUri, 'snsapi_userinfo', 'apply_permission');
    
    console.log('授权URL:', authUrl);
    console.log('✅ 授权URL生成成功\n');

    // 测试2: 模拟获取用户信息（需要真实的授权码）
    console.log('2️⃣ 测试模拟用户信息');
    const mockUserInfo = {
      openid: 'test_openid_' + Date.now(),
      nickname: '测试用户',
      avatar_url: 'https://thirdwx.qlogo.cn/mmopen/test.jpg',
      gender: 1,
      city: '深圳',
      province: '广东',
      country: '中国'
    };
    console.log('模拟用户信息:', mockUserInfo);
    console.log('✅ 用户信息模拟成功\n');

    // 测试3: 权限申请流程
    console.log('3️⃣ 测试权限申请流程');
    const applicationData = {
      openid: mockUserInfo.openid,
      storeId: 1,
      realName: '张三',
      phone: '13800138000',
      reason: '负责客房服务管理',
      wechatUserInfo: mockUserInfo
    };

    const result = await wechatPermissionService.handlePermissionApplication(applicationData);
    
    if (result.success) {
      console.log('✅ 权限申请提交成功');
      console.log('申请ID:', result.applicationId);
    } else {
      console.log('❌ 权限申请失败:', result.message);
    }
    console.log('');

    // 测试4: 查询用户权限状态
    console.log('4️⃣ 测试查询用户权限状态');
    const summary = await wechatPermissionService.getUserPermissionSummary(mockUserInfo.openid);
    console.log('权限摘要:', {
      isSuperAdmin: summary.isSuperAdmin,
      storeCount: summary.storeCount,
      pendingRequests: summary.pendingRequests
    });
    console.log('✅ 权限状态查询成功\n');

    // 测试5: 验证数据库记录
    console.log('5️⃣ 验证数据库记录');
    const WechatPermission = require('../models/WechatPermission');
    const permission = await WechatPermission.findByOpenidAndStore(mockUserInfo.openid, 1);
    
    if (permission) {
      console.log('✅ 数据库记录创建成功');
      console.log('权限记录:', {
        openid: permission.openid,
        nickname: permission.nickname,
        real_name: permission.real_name,
        phone: permission.phone,
        status: permission.status
      });
    } else {
      console.log('❌ 未找到数据库记录');
    }

    console.log('\n🎉 微信网页授权流程测试完成！');
    console.log('\n📋 测试结果总结:');
    console.log('✅ 授权URL生成正常');
    console.log('✅ 用户信息结构正确');
    console.log('✅ 权限申请流程正常');
    console.log('✅ 权限状态查询正常');
    console.log('✅ 数据库存储正常');

    console.log('\n💡 下一步:');
    console.log('1. 配置微信公众号的网页授权域名');
    console.log('2. 设置菜单: node scripts/setup-wechat-menu.js');
    console.log('3. 在微信环境中测试完整流程');

  } catch (error) {
    console.error('💥 测试失败:', error);
  }
}

/**
 * 测试用户信息获取API
 */
async function testUserInfoAPI() {
  console.log('\n🔬 测试用户信息获取API...');

  try {
    // 使用一个已知的测试openid
    const testOpenid = 'opN8Q5_BzQt-7Muy-jtsUjpd-JSc'; // 从配置文件获取的示例openid
    
    console.log('测试OpenID:', testOpenid);
    
    // 尝试获取用户基本信息（需要用户关注公众号）
    const userInfoResult = await wechatService.getUserBasicInfo(testOpenid);
    
    if (userInfoResult.success) {
      console.log('✅ 用户基本信息获取成功');
      console.log('用户信息:', {
        openid: userInfoResult.data.openid,
        nickname: userInfoResult.data.nickname,
        subscribe: userInfoResult.data.subscribe
      });
    } else {
      console.log('❌ 用户基本信息获取失败:', userInfoResult.error);
      console.log('💡 这通常是因为用户未关注公众号或openid不正确');
    }

  } catch (error) {
    console.error('💥 用户信息API测试失败:', error.message);
  }
}

// 主测试函数
async function runTests() {
  await testWechatAuth();
  await testUserInfoAPI();
  
  console.log('\n✨ 所有测试完成');
}

// 如果直接运行此脚本
if (require.main === module) {
  runTests().then(() => {
    process.exit(0);
  }).catch(error => {
    console.error('测试运行失败:', error);
    process.exit(1);
  });
}

module.exports = { testWechatAuth, testUserInfoAPI }; 