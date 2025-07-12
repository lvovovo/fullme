@echo off
echo 🚀 部署新的反馈详情页面
echo.

echo 正在连接服务器...
ssh fumi@8.138.197.23 "
cd /home/fumi/app
echo '备份文件...'
cp routes/wechat.js routes/wechat.js.bak
echo '创建views/wechat目录...'
mkdir -p views/wechat
echo '创建反馈详情页面...'
cat > views/wechat/feedback-detail.ejs << 'PAGE_END'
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
        }
        .info-label { 
            font-weight: bold; 
            color: #333; 
        }
        .info-value { 
            color: #666; 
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
    <div class=\"header\">
        <h1>反馈详情</h1>
    </div>
    <div class=\"container\">
        <div class=\"section\">
            <div class=\"section-title\">反馈信息</div>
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
                    <span class=\"status-badge\"><%= statusText %></span>
                </span>
            </div>
        </div>
        
        <div class=\"section\">
            <div class=\"section-title\">反馈内容</div>
            <div class=\"feedback-content\">
                <%= feedback.content || feedback.feedback_content || '无内容' %>
            </div>
        </div>
        
        <div class=\"section\">
            <div class=\"section-title\">附件图片</div>
            <div class=\"attachment\">
                <% if (feedback.attachment && feedback.attachment.trim()) { %>
                    <img src=\"<%= feedback.attachment %>\" alt=\"反馈附件\">
                <% } else { %>
                    <div style=\"color: #999; text-align: center; padding: 20px;\">📷 无附件图片</div>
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
</html>
PAGE_END

echo '✅ 页面模板创建完成'

echo '添加路由...'
if ! grep -q 'feedback-detail/:id' routes/wechat.js; then
    echo '' >> routes/wechat.js
    echo '// 反馈详情页面路由' >> routes/wechat.js  
    echo 'router.get(\"/feedback-detail/:id\", wechatController.feedbackDetail);' >> routes/wechat.js
    echo 'router.post(\"/feedback-detail/:id/update-status\", wechatController.updateFeedbackStatus);' >> routes/wechat.js
    echo '✅ 路由添加完成'
else
    echo '✅ 路由已存在'
fi

echo '重启应用...'
pm2 restart app
sleep 3

echo '测试功能...'
curl -I http://localhost:3000/wechat/feedback-detail/703

echo ''
echo '🎉 部署完成！'
echo '测试链接：http://8.138.197.23:3000/wechat/feedback-detail/703?openid=opN8Q5wPFuAQeuqaPfykeMxhiGCo'
"

echo.
echo 部署完成！请测试功能 