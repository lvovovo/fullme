
// 模拟微信推送模块
const fs = require('fs');
const path = require('path');

class MockWechatService {
  static simulateNotification(feedbackData) {
    const timestamp = new Date().toLocaleString('zh-CN');
    const logEntry = {
      timestamp,
      type: '投诉建议通知',
      data: {
        投诉人: `${feedbackData.storeName}-${feedbackData.roomNumber}`,
        联系方式: feedbackData.contact || '未留联系方式',
        提交时间: timestamp,
        投诉内容: feedbackData.content,
        处理链接: `${process.env.BASE_URL || 'http://localhost:3000'}/wechat/feedback/${feedbackData.id}`,
        反馈ID: feedbackData.id
      },
      status: '模拟发送成功'
    };

    // 确保日志目录存在
    const logDir = path.join(__dirname, 'logs');
    if (!fs.existsSync(logDir)) {
      fs.mkdirSync(logDir, { recursive: true });
    }

    // 写入日志文件
    const logFile = path.join(logDir, 'wechat-notifications.log');
    const logLine = JSON.stringify(logEntry, null, 2) + '\n' + '='.repeat(80) + '\n';
    fs.appendFileSync(logFile, logLine);

    // 控制台输出
    console.log('\n📱 微信工单通知 (模拟发送):');
    console.log('┌─────────────────────────────────────────┐');
    console.log('│ 📢 投诉建议通知                          │');
    console.log('├─────────────────────────────────────────┤');
    console.log(`│ 投诉人: ${logEntry.data.投诉人.padEnd(25, ' ')} │`);
    console.log(`│ 联系方式: ${logEntry.data.联系方式.padEnd(23, ' ')} │`);
    console.log(`│ 提交时间: ${logEntry.data.提交时间.padEnd(23, ' ')} │`);
    console.log(`│ 投诉内容: ${logEntry.data.投诉内容.substring(0, 23).padEnd(23, ' ')} │`);
    console.log('├─────────────────────────────────────────┤');
    console.log('│ [点击处理] [查看详情]                     │');
    console.log('│ 请尽快处理客户反馈                        │');
    console.log('└─────────────────────────────────────────┘');
    console.log(`🔗 处理链接: ${logEntry.data.处理链接}`);
    console.log('');

    return {
      success: true,
      message: '模拟推送成功',
      logFile: logFile,
      data: logEntry
    };
  }
}

module.exports = MockWechatService;
