@echo off
chcp 65001 >nul
echo ===========================================
echo        测试反馈详情页面功能
echo ===========================================
echo.

echo 1. 检查应用运行状态...
ssh fumi@8.138.197.23 "pm2 status"

echo.
echo 2. 检查反馈详情页面模板是否存在...
ssh fumi@8.138.197.23 "ls -la /home/fumi/feedback_new/views/wechat/feedback-detail.ejs"

echo.
echo 3. 发送测试微信消息...
ssh fumi@8.138.197.23 "cd /home/fumi/feedback_new && node -e \"
const wechatService = require('./services/wechatService');
const testCase = {
  id: 702,
  storeId: 1,
  storeName: '珠海海印店',
  roomNumber: '111',
  content: '测试反馈详情页面跳转功能',
  contact: '18288338888',
  status: 'received',
  handlerId: null,
  handlerOpenId: null,
  handlerName: null
};
wechatService.sendFeedbackNotification(testCase).then(result => {
  if (result && result.success) {
    console.log('✅ 测试微信消息发送成功');
    console.log('📨 发送给', result.receiverCount, '个用户');
    result.results.forEach((r, index) => {
      console.log('用户' + (index + 1) + ':', r.openId.slice(-8), '| 消息ID:', r.msgid);
    });
  } else {
    console.log('❌ 测试失败');
  }
}).catch(err => console.error('测试出错:', err.message));
\""

echo.
echo 4. 测试反馈详情页面URL访问...
echo.
echo 📋 请手动测试以下链接：
echo 🔗 反馈详情页面: http://8.138.197.23:3000/wechat/feedback-detail/702?openid=opN8Q5wPFuAQeuqaPfykeMxhiGCo
echo.
echo 📝 验证清单：
echo ✓ 页面能正常显示反馈信息
echo ✓ 显示门店房间格式：珠海海印店-111
echo ✓ 显示反馈内容：测试反馈详情页面跳转功能
echo ✓ 显示当前状态：待接单
echo ✓ 显示操作按钮：标记为处理中、关闭
echo ✓ 点击标记为处理中按钮功能正常
echo ✓ 状态更新后显示：标记为已完成
echo.

pause 