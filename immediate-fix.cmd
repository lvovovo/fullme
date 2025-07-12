@echo off
echo 🚀 立即修复微信工单跳转404问题
echo.

echo 正在连接服务器并执行修复...

ssh fumi@8.138.197.23 "
cd /home/fumi/app &&
mkdir -p views/wechat &&
echo '创建反馈详情页面...' &&
cat > views/wechat/feedback-detail.ejs << 'EOF'
<!DOCTYPE html>
<html lang=\"zh-CN\">
<head>
    <meta charset=\"UTF-8\">
    <meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\">
    <title><%= title %></title>
    <style>
        body { 
            font-family: sans-serif; 
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); 
            margin: 0; 
            padding: 0; 
        }
        .header { 
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); 
            color: white; 
            padding: 20px; 
            text-align: center; 
        }
        .container { 
            background: white; 
            margin: 0; 
            padding: 20px; 
            min-height: 80vh; 
        }
        .info-item { 
            margin: 15px 0; 
            padding: 10px 0; 
            border-bottom: 1px solid #eee; 
        }
        .label { 
            font-weight: bold; 
            color: #333; 
        }
        .value { 
            color: #666; 
            margin-left: 10px; 
        }
        .content { 
            background: #f8f9fa; 
            padding: 15px; 
            border-radius: 8px; 
            margin: 20px 0; 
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
            padding: 10px 20px; 
            margin: 0 5px; 
            border: none; 
            border-radius: 20px; 
            cursor: pointer; 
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
    <div class=\"header\">
        <h1>反馈详情</h1>
    </div>
    <div class=\"container\">
        <div class=\"info-item\">
            <span class=\"label\">门店房间：</span>
            <span class=\"value\"><%= feedback.store_name || '未知门店' %>-<%= feedback.room_number || '111' %></span>
        </div>
        <div class=\"info-item\">
            <span class=\"label\">联系方式：</span>
            <span class=\"value\"><%= feedback.contact || '未留联系方式' %></span>
        </div>
        <div class=\"info-item\">
            <span class=\"label\">提交时间：</span>
            <span class=\"value\"><%= new Date(feedback.created_at).toLocaleString('zh-CN') %></span>
        </div>
        <div class=\"info-item\">
            <span class=\"label\">当前状态：</span>
            <span class=\"value\"><%= statusText %></span>
        </div>
        <div class=\"content\">
            <h3>反馈内容</h3>
            <p><%= feedback.content || '无内容' %></p>
        </div>
        <% if (feedback.attachment) { %>
        <div class=\"content\">
            <h3>附件图片</h3>
            <img src=\"<%= feedback.attachment %>\" style=\"max-width: 100%; border-radius: 8px;\">
        </div>
        <% } %>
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
            fetch('/wechat/feedback-detail/<%= feedback.id %>/update-status', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: action, openid: '<%= openid %>' })
            })
            .then(response => response.json())
            .then(data => {
                alert(data.message);
                if (data.success) location.reload();
            });
        }
        function closePage() {
            if (typeof WeixinJSBridge !== 'undefined') {
                WeixinJSBridge.invoke('closeWindow', {});
            } else {
                history.back();
            }
        }
    </script>
</body>
</html>
EOF
echo '✅ 页面创建完成' &&
echo 'router.get(\"/feedback-detail/:id\", wechatController.feedbackDetail);' >> routes/wechat.js &&
echo 'router.post(\"/feedback-detail/:id/update-status\", wechatController.updateFeedbackStatus);' >> routes/wechat.js &&
echo '✅ 路由添加完成' &&
pm2 restart app &&
echo '✅ 应用重启完成' &&
curl -I http://localhost:3000/wechat/feedback-detail/703 &&
echo '🎉 修复完成！'
"

echo.
echo 修复完成！请测试：
echo http://8.138.197.23:3000/wechat/feedback-detail/703?openid=opN8Q5wPFuAQeuqaPfykeMxhiGCo 