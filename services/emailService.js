const nodemailer = require('nodemailer');

/**
 * 邮件推送服务
 * 最简单的推送方案，无需申请任何服务
 */
class EmailService {
  constructor() {
    this.transporter = null;
  }

  /**
   * 初始化邮件发送器
   */
  async initTransporter() {
    if (this.transporter) {
      return this.transporter;
    }

    // 根据邮箱类型自动配置
    const emailConfig = this.getEmailConfig();
    
    this.transporter = nodemailer.createTransporter(emailConfig);
    
    // 验证连接
    try {
      await this.transporter.verify();
      console.log('邮件服务配置成功');
      return this.transporter;
    } catch (error) {
      console.error('邮件服务配置失败:', error.message);
      throw error;
    }
  }

  /**
   * 根据邮箱类型获取配置
   */
  getEmailConfig() {
    const email = process.env.EMAIL_USER;
    
    if (email.includes('@qq.com')) {
      return {
        service: 'qq',
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASSWORD // QQ邮箱需要使用授权码
        }
      };
    } else if (email.includes('@163.com')) {
      return {
        service: '163',
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASSWORD
        }
      };
    } else if (email.includes('@126.com')) {
      return {
        service: '126',
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASSWORD
        }
      };
    } else if (email.includes('@gmail.com')) {
      return {
        service: 'gmail',
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASSWORD
        }
      };
    } else {
      // 自定义SMTP服务器
      return {
        host: process.env.EMAIL_HOST,
        port: process.env.EMAIL_PORT || 587,
        secure: false,
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASSWORD
        }
      };
    }
  }

  /**
   * 发送HTML邮件
   * @param {string} to - 收件人
   * @param {string} subject - 邮件主题
   * @param {string} html - HTML内容
   */
  async sendEmail(to, subject, html) {
    try {
      const transporter = await this.initTransporter();
      
      const mailOptions = {
        from: `富米酒店系统 <${process.env.EMAIL_USER}>`,
        to,
        subject,
        html
      };

      const result = await transporter.sendMail(mailOptions);
      console.log('邮件发送成功:', result.messageId);
      
      return {
        success: true,
        messageId: result.messageId
      };
    } catch (error) {
      console.error('邮件发送失败:', error.message);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * 生成反馈通知邮件HTML
   * @param {Object} feedbackData - 反馈数据
   */
  generateFeedbackHTML(feedbackData) {
    return `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="UTF-8">
        <title>客房反馈通知</title>
        <style>
            body { font-family: 'Microsoft YaHei', Arial, sans-serif; margin: 0; padding: 20px; background-color: #f5f5f5; }
            .container { max-width: 600px; margin: 0 auto; background: white; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
            .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; border-radius: 8px 8px 0 0; text-align: center; }
            .content { padding: 30px; }
            .field { margin-bottom: 15px; padding: 15px; background: #f8f9fa; border-left: 4px solid #667eea; border-radius: 4px; }
            .label { font-weight: bold; color: #333; margin-bottom: 5px; }
            .value { color: #666; }
            .time { text-align: center; color: #999; font-size: 12px; margin-top: 20px; padding-top: 20px; border-top: 1px solid #eee; }
            .icon { font-size: 24px; margin-right: 10px; }
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <h1><span class="icon">🏨</span>富米酒店 - 客房反馈通知</h1>
            </div>
            <div class="content">
                <div class="field">
                    <div class="label">🏠 房间号</div>
                    <div class="value">${feedbackData.roomNumber}</div>
                </div>
                
                <div class="field">
                    <div class="label">📝 反馈内容</div>
                    <div class="value">${feedbackData.content}</div>
                </div>
                
                <div class="field">
                    <div class="label">👤 客人信息</div>
                    <div class="value">${feedbackData.name || '未留姓名'}</div>
                </div>
                
                <div class="field">
                    <div class="label">📞 联系方式</div>
                    <div class="value">${feedbackData.contact || '未留联系方式'}</div>
                </div>
                
                <div class="field">
                    <div class="label">🏢 门店</div>
                    <div class="value">${feedbackData.storeName}</div>
                </div>
                
                <div class="time">
                    📅 反馈时间：${new Date().toLocaleString('zh-CN')}
                </div>
            </div>
        </div>
    </body>
    </html>
    `;
  }

  /**
   * 发送反馈通知邮件
   * @param {Object} feedbackData - 反馈数据
   */
  async sendFeedbackNotification(feedbackData) {
    try {
      if (!process.env.EMAIL_ENABLED || process.env.EMAIL_ENABLED !== 'true') {
        console.log('邮件推送未启用');
        return { success: false, message: '邮件推送未启用' };
      }

      const recipients = process.env.EMAIL_RECIPIENTS;
      if (!recipients) {
        console.log('未配置邮件接收人');
        return { success: false, message: '未配置邮件接收人' };
      }

      const subject = `🏨 ${feedbackData.storeName} - ${feedbackData.roomNumber}房客房反馈`;
      const html = this.generateFeedbackHTML(feedbackData);

      // 发送给多个接收人
      const recipientList = recipients.split(',').map(email => email.trim());
      const results = [];

      for (const recipient of recipientList) {
        const result = await this.sendEmail(recipient, subject, html);
        results.push({ recipient, ...result });
      }

      return {
        success: true,
        results
      };
    } catch (error) {
      console.error('发送反馈通知邮件失败:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }
}

module.exports = new EmailService(); 