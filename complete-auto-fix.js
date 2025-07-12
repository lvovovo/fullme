const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');

console.log('🚀 开始自动修复微信工单跳转404问题...');

// 创建反馈详情页面模板
const feedbackDetailTemplate = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><%= title %></title>
    <style>
        body { 
            font-family: -apple-system, BlinkMacSystemFont, sans-serif; 
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); 
            margin: 0; 
            padding: 0; 
        }
        .header { 
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); 
            color: white; 
            padding: 20px; 
            text-align: center; 
            position: relative;
        }
        .close-btn {
            position: absolute;
            right: 20px;
            top: 50%;
            transform: translateY(-50%);
            background: none;
            border: none;
            color: white;
            font-size: 24px;
            cursor: pointer;
        }
        .container { 
            background: white; 
            margin: 0; 
            padding: 20px; 
            min-height: calc(100vh - 140px); 
        }
        .section { 
            margin: 20px 0; 
            padding: 15px 0; 
            border-bottom: 1px solid #eee; 
        }
        .section:last-child { 
            border-bottom: none; 
        }
        .section-title { 
            font-size: 16px; 
            font-weight: bold; 
            color: #333; 
            margin-bottom: 15px; 
        }
        .info-item { 
            display: flex; 
            justify-content: space-between; 
            margin: 10px 0; 
            line-height: 1.5;
        }
        .info-label { 
            font-weight: bold; 
            color: #333; 
            min-width: 80px;
        }
        .info-value { 
            color: #666; 
            text-align: right;
            flex: 1;
        }
        .status-badge { 
            padding: 4px 12px; 
            border-radius: 12px; 
            font-size: 12px; 
            background: #fff3cd; 
            color: #856404; 
        }
        .feedback-content { 
            background: #f8f9fa; 
            padding: 15px; 
            border-radius: 8px; 
            margin: 15px 0; 
            line-height: 1.6;
            white-space: pre-wrap;
        }
        .attachment img { 
            max-width: 100%; 
            border-radius: 8px; 
            margin: 10px 0; 
        }
        .actions { 
            position: fixed; 
            bottom: 0; 
            left: 0; 
            right: 0; 
            background: white; 
            padding: 15px; 
            border-top: 1px solid #eee; 
            text-align: center; 
        }
        .btn { 
            padding: 12px 24px; 
            margin: 0 5px; 
            border: none; 
            border-radius: 25px; 
            cursor: pointer; 
            font-size: 14px; 
        }
        .btn-primary { 
            background: #ffc107; 
            color: white; 
        }
        .btn-success { 
            background: #28a745; 
            color: white; 
        }
        .btn-secondary { 
            background: #6c757d; 
            color: white; 
        }
    </style>
</head>
<body>
    <div class="header">
        <h1>反馈详情</h1>
        <button class="close-btn" onclick="closePage()">×</button>
    </div>
    <div class="container">
        <div class="section">
            <div class="section-title">反馈信息</div>
            <div class="info-item">
                <span class="info-label">门店房间：</span>
                <span class="info-value"><%= feedback.store_name || '未知门店' %>-<%= feedback.room_number || '111' %></span>
            </div>
            <div class="info-item">
                <span class="info-label">联系方式：</span>
                <span class="info-value"><%= feedback.contact || feedback.user_phone || '未留联系方式' %></span>
            </div>
            <div class="info-item">
                <span class="info-label">提交时间：</span>
                <span class="info-value"><%= new Date(feedback.created_at).toLocaleString('zh-CN') %></span>
            </div>
            <div class="info-item">
                <span class="info-label">当前状态：</span>
                <span class="info-value">
                    <span class="status-badge"><%= statusText %></span>
                </span>
            </div>
        </div>
        
        <div class="section">
            <div class="section-title">反馈内容</div>
            <div class="feedback-content">
                <%= feedback.content || feedback.feedback_content || '无内容' %>
            </div>
        </div>
        
        <div class="section">
            <div class="section-title">附件图片</div>
            <div class="attachment">
                <% if (feedback.attachment && feedback.attachment.trim()) { %>
                    <img src="<%= feedback.attachment %>" alt="反馈附件">
                <% } else { %>
                    <div style="color: #999; text-align: center; padding: 20px;">📷 无附件图片</div>
                <% } %>
            </div>
        </div>
        
        <div style="height: 80px;"></div>
    </div>
    
    <div class="actions">
        <% if (canTakeOrder) { %>
            <button class="btn btn-primary" onclick="updateStatus('take')">标记为处理中</button>
        <% } %>
        <% if (canComplete) { %>
            <button class="btn btn-success" onclick="updateStatus('complete')">标记为已完成</button>
        <% } %>
        <button class="btn btn-secondary" onclick="closePage()">关闭</button>
    </div>
    
    <script>
        function updateStatus(action) {
            fetch('/wechat/feedback-detail/<%= feedback.id %>/update-status', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: action, openid: '<%= openid %>' })
            })
            .then(response => response.json())
            .then(data => {
                alert(data.message);
                if (data.success) location.reload();
            })
            .catch(error => {
                alert('操作失败，请稍后重试');
            });
        }
        
        function closePage() {
            if (typeof WeixinJSBridge !== 'undefined') {
                WeixinJSBridge.invoke('closeWindow', {}, function(res) {
                    if (res.err_msg !== 'closeWindow:ok') {
                        alert('请手动关闭当前页面');
                    }
                });
            } else {
                history.back();
            }
        }
    </script>
</body>
</html>`;

// 控制器方法
const controllerMethods = `

  static async feedbackDetail(req, res) {
    try {
      const feedbackId = req.params.id;
      const openid = req.query.openid;
      
      console.log('访问反馈详情页面:', { feedbackId, openid });
      
      if (!openid) {
        return res.status(400).render('error', { 
          title: '访问错误',
          message: '无效的访问链接',
          error: { status: 400 }
        });
      }

      const { query } = require('../config/database');
      const feedback = await query(\`
        SELECT f.*, s.name as store_name, r.room_number 
        FROM feedback f 
        LEFT JOIN stores s ON f.store_id = s.id 
        LEFT JOIN rooms r ON f.room_id = r.id 
        WHERE f.id = ?
      \`, [feedbackId]);

      if (!feedback || feedback.length === 0) {
        return res.status(404).render('error', { 
          title: '页面不存在',
          message: '反馈记录不存在',
          error: { status: 404 }
        });
      }

      const feedbackData = feedback[0];
      let permission = { hasPermission: true, realName: '管理员' };
      
      const isHandler = feedbackData.handler_openid === openid;
      const canTakeOrder = feedbackData.status === 'received' && !feedbackData.handler_openid;
      const canComplete = feedbackData.status === 'processing' && isHandler;

      const statusMap = {
        'received': '待接单',
        'processing': '处理中', 
        'completed': '已完成'
      };

      res.render('wechat/feedback-detail', {
        feedback: feedbackData,
        openid,
        permission,
        isHandler,
        canTakeOrder,
        canComplete,
        statusText: statusMap[feedbackData.status] || feedbackData.status,
        title: '反馈详情 - 富米内部系统'
      });
      
    } catch (error) {
      console.error('显示反馈详情失败:', error);
      res.status(500).render('error', { 
        title: '系统错误',
        message: '系统错误',
        error: { status: 500 }
      });
    }
  }

  static async updateFeedbackStatus(req, res) {
    try {
      const feedbackId = req.params.id;
      const { action, openid } = req.body;

      if (!openid || !action) {
        return res.status(400).json({ 
          success: false, 
          message: '缺少必要参数' 
        });
      }

      const { query } = require('../config/database');
      
      if (action === 'take') {
        await query(\`UPDATE feedback SET status = 'processing', handler_openid = ?, updated_at = datetime('now', 'localtime') WHERE id = ?\`, [openid, feedbackId]);
        res.json({ success: true, message: '接单成功' });
      } else if (action === 'complete') {
        await query(\`UPDATE feedback SET status = 'completed', updated_at = datetime('now', 'localtime') WHERE id = ?\`, [feedbackId]);
        res.json({ success: true, message: '处理完成' });
      } else {
        res.status(400).json({ success: false, message: '无效的操作' });
      }

    } catch (error) {
      console.error('更新反馈状态失败:', error);
      res.status(500).json({ 
        success: false, 
        message: '操作失败' 
      });
    }
  }`;

async function fix() {
  try {
    console.log('📁 创建views/wechat目录...');
    if (!fs.existsSync('views/wechat')) {
      fs.mkdirSync('views/wechat', { recursive: true });
    }

    console.log('📄 创建反馈详情页面模板...');
    fs.writeFileSync('views/wechat/feedback-detail.ejs', feedbackDetailTemplate);

    console.log('🛤️ 检查并添加路由...');
    const routeFile = 'routes/wechat.js';
    if (fs.existsSync(routeFile)) {
      let routeContent = fs.readFileSync(routeFile, 'utf8');
      if (!routeContent.includes('feedback-detail/:id')) {
        routeContent += `
// 反馈详情页面路由
router.get('/feedback-detail/:id', wechatController.feedbackDetail);
router.post('/feedback-detail/:id/update-status', wechatController.updateFeedbackStatus);
`;
        fs.writeFileSync(routeFile, routeContent);
        console.log('✅ 路由添加完成');
      } else {
        console.log('✅ 路由已存在');
      }
    }

    console.log('🎮 检查并添加控制器方法...');
    const controllerFile = 'controllers/wechatController.js';
    if (fs.existsSync(controllerFile)) {
      let controllerContent = fs.readFileSync(controllerFile, 'utf8');
      if (!controllerContent.includes('feedbackDetail')) {
        controllerContent += controllerMethods;
        fs.writeFileSync(controllerFile, controllerContent);
        console.log('✅ 控制器方法添加完成');
      } else {
        console.log('✅ 控制器方法已存在');
      }
    }

    console.log('🎉 本地修复完成！');
    console.log('');
    console.log('📋 请手动上传到服务器：');
    console.log('1. 将 views/wechat/feedback-detail.ejs 上传到服务器的 views/wechat/ 目录');
    console.log('2. 将修改后的 routes/wechat.js 上传到服务器');
    console.log('3. 将修改后的 controllers/wechatController.js 上传到服务器');
    console.log('4. 在服务器上运行: pm2 restart app');
    console.log('');
    console.log('📋 测试链接：');
    console.log('http://8.138.197.23:3000/wechat/feedback-detail/703?openid=opN8Q5wPFuAQeuqaPfykeMxhiGCo');

  } catch (error) {
    console.error('❌ 修复失败:', error);
  }
}

fix(); 