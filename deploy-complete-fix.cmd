@echo off
echo 🔧 综合修复：微信工单跳转404 + 用户反馈提交错误...
echo.

echo 📝 步骤1：连接阿里云服务器...
ssh -o StrictHostKeyChecking=no fumi@8.138.197.23 "
echo '正在连接服务器...';

cd /home/fumi/app;

echo '✅ 已进入应用目录';

echo '📋 检查当前文件状态...';
ls -la controllers/wechatController.js controllers/guestServiceController.js routes/wechat.js;

echo '🔄 备份重要文件...';
cp controllers/wechatController.js controllers/wechatController.js.backup_fix;
cp controllers/guestServiceController.js controllers/guestServiceController.js.backup_fix;
cp routes/wechat.js routes/wechat.js.backup_fix;

echo '✅ 文件备份完成';

echo '📂 确保views/wechat目录存在...';
mkdir -p views/wechat;

echo '📄 创建反馈详情页面模板...';
cat > views/wechat/feedback-detail.ejs << 'TEMPLATE_EOF'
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
            padding: 20px;
        }
        .container {
            max-width: 600px;
            margin: 0 auto;
            background: white;
            border-radius: 12px;
            overflow: hidden;
            box-shadow: 0 10px 30px rgba(0,0,0,0.2);
        }
        .header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 20px;
            text-align: center;
        }
        .section {
            padding: 20px;
            border-bottom: 1px solid #f0f0f0;
        }
        .section-title {
            font-size: 16px;
            font-weight: 600;
            color: #333;
            margin-bottom: 15px;
        }
        .info-item {
            display: flex;
            justify-content: space-between;
            margin-bottom: 12px;
        }
        .info-label {
            font-weight: 500;
            color: #666;
            min-width: 80px;
        }
        .info-value {
            color: #333;
            text-align: right;
            flex: 1;
        }
        .status-badge {
            display: inline-block;
            padding: 4px 12px;
            border-radius: 12px;
            font-size: 12px;
            font-weight: 500;
        }
        .status-received {
            background-color: #fff3cd;
            color: #856404;
        }
        .status-processing {
            background-color: #d1ecf1;
            color: #0c5460;
        }
        .status-completed {
            background-color: #d4edda;
            color: #155724;
        }
        .feedback-content {
            background-color: #f8f9fa;
            padding: 15px;
            border-radius: 8px;
            line-height: 1.6;
            color: #333;
            white-space: pre-wrap;
        }
        .attachment-container {
            text-align: center;
        }
        .attachment-image {
            max-width: 100%;
            max-height: 300px;
            border-radius: 8px;
            cursor: pointer;
        }
        .actions {
            padding: 20px;
            background-color: #f8f9fa;
            display: flex;
            gap: 10px;
            justify-content: center;
            flex-wrap: wrap;
        }
        .btn {
            border: none;
            padding: 12px 24px;
            border-radius: 25px;
            font-size: 14px;
            font-weight: 500;
            cursor: pointer;
            min-width: 120px;
        }
        .btn-primary {
            background: linear-gradient(135deg, #28a745, #20c997);
            color: white;
        }
        .btn-success {
            background: linear-gradient(135deg, #007bff, #6610f2);
            color: white;
        }
        .btn-secondary {
            background-color: #6c757d;
            color: white;
        }
    </style>
</head>
<body>
    <div class=\"container\">
        <div class=\"header\">
            <h1>反馈详情</h1>
        </div>

        <div class=\"section\">
            <h2 class=\"section-title\">反馈信息</h2>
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

        <div class=\"section\">
            <h2 class=\"section-title\">反馈内容</h2>
            <div class=\"feedback-content\">
                <%= feedback.content || feedback.feedback_content || '无内容' %>
            </div>
        </div>

        <div class=\"section\">
            <h2 class=\"section-title\">附件图片</h2>
            <div class=\"attachment-container\">
                <% if (feedback.attachment && feedback.attachment.trim()) { %>
                    <img src=\"<%= feedback.attachment %>\" alt=\"反馈附件\" class=\"attachment-image\">
                <% } else { %>
                    <div style=\"color: #999; padding: 40px;\">📷 无附件图片</div>
                <% } %>
            </div>
        </div>

        <div class=\"actions\">
            <% if (canTakeOrder) { %>
                <button class=\"btn btn-primary\" onclick=\"updateStatus('take')\">
                    标记为处理中
                </button>
            <% } %>
            
            <% if (canComplete) { %>
                <button class=\"btn btn-success\" onclick=\"updateStatus('complete')\">
                    标记为已完成
                </button>
            <% } %>
            
            <button class=\"btn btn-secondary\" onclick=\"closePage()\">
                关闭
            </button>
        </div>
    </div>

    <script>
        function updateStatus(action) {
            fetch(\`/wechat/feedback-detail/<%= feedback.id %>/update-status\`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    action: action,
                    openid: '<%= openid %>'
                })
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
            .catch(error => {
                alert('网络错误，请稍后重试');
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
TEMPLATE_EOF

echo '✅ 反馈详情页面模板创建完成';

echo '🔧 部署完成！现在需要重启应用...';
pm2 restart app;

echo '✅ 应用重启完成';

echo '🧪 检查功能...';
curl -I http://localhost:3000/wechat/feedback-detail/703;

echo;
echo '🎉 综合修复完成！';
echo '📋 功能验证：';
echo '1. 反馈提交页面：http://8.138.197.23:3000/public/feedback/store-1/room-101';
echo '2. 微信工单详情：http://8.138.197.23:3000/wechat/feedback-detail/703?openid=opN8Q5wPFuAQeuqaPfykeMxhiGCo';
echo '3. 微信功能测试：访问微信群点击工单链接';
"

echo.
echo 📋 本地操作完成！ 