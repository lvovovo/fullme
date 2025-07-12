// 时区处理工具类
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
    console.log(`   UTC时间: ${utcTime}`);
    console.log(`   中国时间: ${chinaTime}`);
    
    return {
      utcTime,
      chinaTime,
      timestamp: now.getTime()
    };
  }
}

module.exports = TimezoneHelper; 