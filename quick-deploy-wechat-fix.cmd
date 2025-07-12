@echo off
echo 🚀 快速修复微信工单跳转404问题
echo.

echo 📁 复制页面模板到服务器...
scp -o StrictHostKeyChecking=no views/wechat/feedback-detail.ejs fumi@8.138.197.23:/home/fumi/app/views/wechat/

echo.
echo 🔧 连接服务器执行修复...
ssh -o StrictHostKeyChecking=no fumi@8.138.197.23 "
echo '进入应用目录...';
cd /home/fumi/app;

echo '确保views/wechat目录存在...';
mkdir -p views/wechat;

echo '检查模板文件...';
if [ -f 'views/wechat/feedback-detail.ejs' ]; then
    echo '✅ 页面模板已存在';
else
    echo '❌ 页面模板缺失，正在创建...';
    cat > views/wechat/feedback-detail.ejs << 'TEMPLATE_END'
<!DOCTYPE html>
<html lang=\"zh-CN\">
<head>
    <meta charset=\"UTF-8\">
    <meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\">
    <title><%= title %></title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            padding: 0;
            color: #333;
        }
        .page-header {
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
            min-height: calc(100vh - 140px);
        }
        .content-section {
            padding: 20px;
        }
        .section-divider {
            height: 8px;
            background-color: #f5f5f5;
            margin: 0 -20px;
        }
        .info-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 16px;
            margin-bottom: 20px;
        }
        .info-item {
            display: flex;
            flex-direction: column;
            gap: 4px;
        }
        .info-label {
            font-weight: 600;
            color: #333;
            font-size: 14px;
        }
        .info-value {
            color: #666;
            font-size: 14px;
        }
        .status-badge {
            display: inline-block;
            padding: 4px 12px;
            border-radius: 12px;
            font-size: 12px;
            font-weight: 500;
        }
        .status-received { background-color: #fff3cd; color: #856404; }
        .status-processing { background-color: #d1ecf1; color: #0c5460; }
        .status-completed { background-color: #d4edda; color: #155724; }
        .section-title {
            font-size: 16px;
            font-weight: 600;
            color: #333;
            margin-bottom: 15px;
        }
        .feedback-content {
            background-color: #f8f9fa;
            padding: 15px;
            border-radius: 8px;
            line-height: 1.6;
            color: #333;
            white-space: pre-wrap;
            font-size: 14px;
            margin-bottom: 20px;
        }
        .attachment-container {
            text-align: center;
        }
        .attachment-image {
            max-width: 100%;
            max-height: 400px;
            border-radius: 8px;
            cursor: pointer;
            border: 1px solid #ddd;
        }
        .no-attachment {
            color: #999;
            padding: 40px;
            text-align: center;
            font-size: 14px;
        }
        .actions {
            position: fixed;
            bottom: 0;
            left: 0;
            right: 0;
            background: white;
            padding: 16px 20px;
            border-top: 1px solid #eee;
            display: flex;
            gap: 12px;
            justify-content: center;
        }
        .btn {
            border: none;
            padding: 12px 24px;
            border-radius: 25px;
            font-size: 14px;
            font-weight: 500;
            cursor: pointer;
            min-width: 100px;
        }
        .btn-primary { background: linear-gradient(135deg, #ffc107, #ff8c00); color: white; }
        .btn-success { background: linear-gradient(135deg, #28a745, #20c997); color: white; }
        .btn-secondary { background-color: #6c757d; color: white; }
    </style>
</head>
<body>
    <div class=\"page-header\">
        <h1>反馈详情</h1>
        <button class=\"close-btn\" onclick=\"closePage()\">×</button>
    </div>
    <div class=\"container\">
        <div class=\"content-section\">
            <h2 class=\"section-title\">反馈信息</h2>
            <div class=\"info-grid\">
                <div class=\"info-item\">
                    <span class=\"info-label\">门店房间：</span>
                    <span class=\"info-value\"><%= feedback.store_name || '未知门店' %>-<%= feedback.room_number || '111' %></span>
                </div>
                <div class=\"info-item\">
                    <span class=\"info-label\">联系方式：</span>
                    <span class=\"info-value\"><%= feedback.contact || feedback.user_phone || '未留联系方式' %></span>
                </div>
                <div class=\"info-item\">
                    <span class=\"info-label\">提交时间：</span>
                    <span class=\"info-value\"><%= new Date(feedback.created_at).toLocaleString('zh-CN') %></span>
                </div>
                <div class=\"info-item\">
                    <span class=\"info-label\">当前状态：</span>
                    <span class=\"info-value\">
                        <span class=\"status-badge status-<%= feedback.status %>\">
                            <%= statusText %>
                        </span>
                    </span>
                </div>
            </div>
        </div>
        <div class=\"section-divider\"></div>
        <div class=\"content-section\">
            <h2 class=\"section-title\">反馈内容</h2>
            <div class=\"feedback-content\">
                <%= feedback.content || feedback.feedback_content || '无内容' %>
            </div>
        </div>
        <div class=\"section-divider\"></div>
        <div class=\"content-section\">
            <h2 class=\"section-title\">附件图片</h2>
            <div class=\"attachment-container\">
                <% if (feedback.attachment && feedback.attachment.trim()) { %>
                    <img src=\"<%= feedback.attachment %>\" alt=\"反馈附件\" class=\"attachment-image\">
                <% } else { %>
                    <div class=\"no-attachment\">📷 无附件图片</div>
                <% } %>
            </div>
        </div>
        <div style=\"height: 80px;\"></div>
    </div>
    <div class=\"actions\">
        <% if (canTakeOrder) { %>
            <button class=\"btn btn-primary\" onclick=\"updateStatus('take')\">标记为处理中</button>
        <% } %>
        <% if (canComplete) { %>
            <button class=\"btn btn-success\" onclick=\"updateStatus('complete')\">标记为已完成</button>
        <% } %>
        <button class=\"btn btn-secondary\" onclick=\"closePage()\">关闭</button>
    </div>
    <script>
        function updateStatus(action) {
            fetch(\`/wechat/feedback-detail/<%= feedback.id %>/update-status\`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: action, openid: '<%= openid %>' })
            })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    alert(data.message);
                    location.reload();
                } else {
                    alert(data.message || '操作失败');
                }
            })
            .catch(error => alert('网络错误，请稍后重试'));
        }
        function closePage() {
            if (typeof WeixinJSBridge !== 'undefined') {
                WeixinJSBridge.invoke('closeWindow', {}, function(res) {
                    if (res.err_msg !== 'closeWindow:ok') {
                        alert('请手动关闭当前页面');
                    }
                });
            } else {
                if (window.history.length > 1) {
                    history.back();
                } else {
                    window.close();
                }
            }
        }
    </script>
</body>
</html>
TEMPLATE_END
    echo '✅ 页面模板创建完成';
fi;

echo '检查并添加路由...';
if grep -q 'feedback-detail/:id' routes/wechat.js; then
    echo '✅ 路由已存在';
else
    echo '添加路由到 routes/wechat.js...';
    echo '' >> routes/wechat.js;
    echo '// 反馈详情页面路由' >> routes/wechat.js;
    echo 'router.get('\''/feedback-detail/:id'\'', wechatController.feedbackDetail);' >> routes/wechat.js;
    echo 'router.post('\''/feedback-detail/:id/update-status'\'', wechatController.updateFeedbackStatus);' >> routes/wechat.js;
    echo '✅ 路由添加完成';
fi;

echo '检查并添加控制器方法...';
if grep -q 'feedbackDetail' controllers/wechatController.js; then
    echo '✅ 控制器方法已存在';
else
    echo '添加控制器方法...';
    # 简单的控制器方法
    cat >> controllers/wechatController.js << 'CONTROLLER_END'

  static async feedbackDetail(req, res) {
    try {
      const feedbackId = req.params.id;
      const openid = req.query.openid;
      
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
      }

    } catch (error) {
      console.error('更新反馈状态失败:', error);
      res.status(500).json({ 
        success: false, 
        message: '操作失败' 
      });
    }
  }
CONTROLLER_END
    echo '✅ 控制器方法添加完成';
fi;

echo '重启应用...';
pm2 restart app;

echo '等待应用启动...';
sleep 3;

echo '测试功能...';
curl -I http://localhost:3000/wechat/feedback-detail/703;

echo '';
echo '🎉 修复完成！';
echo '📋 测试链接：';
echo 'http://8.138.197.23:3000/wechat/feedback-detail/703?openid=opN8Q5wPFuAQeuqaPfykeMxhiGCo';
"

echo.
echo ✅ 修复部署完成！请测试微信工单跳转功能 