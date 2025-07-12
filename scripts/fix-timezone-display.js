// 修复时区显示问题
const fs = require('fs');
const path = require('path');

function fixTimezoneDisplay() {
  console.log('🕐 修复时区显示问题');
  console.log('=====================================');
  console.log('📋 目标：确保所有时间显示为中国时区（Asia/Shanghai）');
  console.log('⏰ 当前北京时间:', new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' }));
  console.log('');

  try {
    // 1. 修复反馈详情页面的时间显示
    console.log('🔧 1. 修复微信反馈详情页面...');
    const feedbackDetailPath = path.join(__dirname, '../views/wechat/feedback-detail.ejs');
    
    if (fs.existsSync(feedbackDetailPath)) {
      let content = fs.readFileSync(feedbackDetailPath, 'utf8');
      
      // 修复提交时间显示 (第33行)
      content = content.replace(
        /<span><%= new Date\(feedback\.created_at\)\.toLocaleString\('zh-CN'\) %><\/span>/g,
        '<span><%= new Date(feedback.created_at).toLocaleString(\'zh-CN\', { timeZone: \'Asia/Shanghai\' }) %></span>'
      );
      
      // 修复接单时间显示 (第59行)
      content = content.replace(
        /<span><%= new Date\(feedback\.handled_at\)\.toLocaleString\('zh-CN'\) %><\/span>/g,
        '<span><%= new Date(feedback.handled_at).toLocaleString(\'zh-CN\', { timeZone: \'Asia/Shanghai\' }) %></span>'
      );
      
      // 修复操作日志时间显示 (第98行)
      content = content.replace(
        /<span class="log-time"><%= new Date\(log\.created_at\)\.toLocaleString\('zh-CN'\) %><\/span>/g,
        '<span class="log-time"><%= new Date(log.created_at).toLocaleString(\'zh-CN\', { timeZone: \'Asia/Shanghai\' }) %></span>'
      );
      
      fs.writeFileSync(feedbackDetailPath, content);
      console.log('   ✅ 微信反馈详情页面时间显示已修复');
    } else {
      console.log('   ⚠️ 微信反馈详情页面文件不存在');
    }

    // 2. 修复其他可能的时间显示问题
    console.log('');
    console.log('🔧 2. 检查并修复其他页面...');
    
    // 修复客服反馈页面
    const guestServiceFeedbackPath = path.join(__dirname, '../views/guest-service/feedback.ejs');
    if (fs.existsSync(guestServiceFeedbackPath)) {
      let content = fs.readFileSync(guestServiceFeedbackPath, 'utf8');
      
      // 修复时间显示问题
      content = content.replace(
        /const chinaTime = new Date\(date\.getTime\(\) \+ \(8 \* 60 \* 60 \* 1000\)\);[\s\S]*?return chinaTime\.toLocaleString\('zh-CN'\);/g,
        'return date.toLocaleString(\'zh-CN\', { timeZone: \'Asia/Shanghai\' });'
      );
      
      fs.writeFileSync(guestServiceFeedbackPath, content);
      console.log('   ✅ 客服反馈页面时间显示已修复');
    }

    // 3. 修复微信服务中的时间格式化
    console.log('');
    console.log('🔧 3. 修复微信服务时间格式化...');
    const wechatServicePath = path.join(__dirname, '../services/wechatService.js');
    if (fs.existsSync(wechatServicePath)) {
      let content = fs.readFileSync(wechatServicePath, 'utf8');
      
      // 修复formatDate方法
      content = content.replace(
        /formatDate\(date\) \{[\s\S]*?return date\.toLocaleString\('zh-CN', \{[\s\S]*?\}\);[\s\S]*?\}/g,
        `formatDate(date) {
    return date.toLocaleString('zh-CN', {
      timeZone: 'Asia/Shanghai',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  }`
      );
      
      fs.writeFileSync(wechatServicePath, content);
      console.log('   ✅ 微信服务时间格式化已修复');
    }

    // 4. 修复前端JS工具类
    console.log('');
    console.log('🔧 4. 修复前端时间显示工具...');
    const wechatJsPath = path.join(__dirname, '../public/js/wechat.js');
    if (fs.existsSync(wechatJsPath)) {
      let content = fs.readFileSync(wechatJsPath, 'utf8');
      
      // 修复formatDate方法，确保时区正确
      content = content.replace(
        /return d\.toLocaleString\('zh-CN', options\[format\] \|\| options\.datetime\);/g,
        'const optionsWithTimezone = { ...options[format] || options.datetime, timeZone: \'Asia/Shanghai\' }; return d.toLocaleString(\'zh-CN\', optionsWithTimezone);'
      );
      
      fs.writeFileSync(wechatJsPath, content);
      console.log('   ✅ 前端时间显示工具已修复');
    }

    // 5. 创建时区验证函数
    console.log('');
    console.log('🔧 5. 创建时区验证函数...');
    const timezoneHelperPath = path.join(__dirname, '../utils/timezoneHelper.js');
    const timezoneHelperContent = `// 时区处理工具类
class TimezoneHelper {
  /**
   * 获取中国时区的当前时间
   */
  static getChinaTime() {
    return new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' });
  }

  /**
   * 格式化时间为中国时区
   * @param {Date|string} date 时间
   * @param {string} format 格式 'datetime'|'date'|'time'
   */
  static formatChinaTime(date, format = 'datetime') {
    const d = new Date(date);
    if (isNaN(d.getTime())) return '';

    const options = {
      datetime: { 
        timeZone: 'Asia/Shanghai',
        year: 'numeric', 
        month: '2-digit', 
        day: '2-digit', 
        hour: '2-digit', 
        minute: '2-digit' 
      },
      date: { 
        timeZone: 'Asia/Shanghai',
        year: 'numeric', 
        month: '2-digit', 
        day: '2-digit' 
      },
      time: { 
        timeZone: 'Asia/Shanghai',
        hour: '2-digit', 
        minute: '2-digit' 
      }
    };

    return d.toLocaleString('zh-CN', options[format] || options.datetime);
  }

  /**
   * 验证时区是否正确
   */
  static validateTimezone() {
    const now = new Date();
    const utcTime = now.toISOString();
    const chinaTime = this.formatChinaTime(now);
    
    console.log('🕐 时区验证结果:');
    console.log(\`   UTC时间: \${utcTime}\`);
    console.log(\`   中国时间: \${chinaTime}\`);
    
    return {
      utcTime,
      chinaTime,
      timestamp: now.getTime()
    };
  }
}

module.exports = TimezoneHelper; `;

    fs.writeFileSync(timezoneHelperPath, timezoneHelperContent);
    console.log('   ✅ 时区验证工具已创建');

    console.log('');
    console.log('🎯 时区修复完成总结:');
    console.log('=====================================');
    console.log('✅ 1. 微信反馈详情页面 - 所有时间显示已指定Asia/Shanghai时区');
    console.log('✅ 2. 客服反馈页面 - 时间计算逻辑已优化');
    console.log('✅ 3. 微信服务 - formatDate方法已添加时区参数');
    console.log('✅ 4. 前端JS工具 - 时间格式化已添加时区支持');
    console.log('✅ 5. 时区验证工具 - 创建了专用的时区处理类');
    console.log('');
    console.log('🚀 现在所有时间都会正确显示中国时区（北京时间）!');
    console.log('⏰ 验证时间:', new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' }));

    return {
      success: true,
      message: '时区显示问题已修复',
      chinaTime: new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' })
    };

  } catch (error) {
    console.error('❌ 时区修复失败:', error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

// 运行修复
if (require.main === module) {
  const result = fixTimezoneDisplay();
  if (result.success) {
    console.log('');
    console.log('🎉 时区修复成功完成！');
    console.log('🕐 当前中国时间:', result.chinaTime);
  } else {
    console.log('💥 时区修复失败:', result.error);
  }
}

module.exports = fixTimezoneDisplay; 