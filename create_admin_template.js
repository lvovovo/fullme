const fs = require('fs');
const path = require('path');

const templateContent = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>反馈详情</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            padding: 0;
        }

        .header {
            background: rgba(255, 255, 255, 0.15);
            backdrop-filter: blur(10px);
            padding: 15px 20px;
            display: flex;
            justify-content: space-between;
            align-items: center;
            border-bottom: 1px solid rgba(255, 255, 255, 0.2);
        }

        .header h1 {
            color: white;
            font-size: 18px;
            font-weight: 600;
        }

        .close-btn {
            color: white;
            font-size: 24px;
            cursor: pointer;
            text-decoration: none;
            opacity: 0.8;
            transition: opacity 0.3s;
        }

        .close-btn:hover {
            opacity: 1;
        }

        .container {
            max-width: 800px;
            margin: 0 auto;
            background: white;
            min-height: calc(100vh - 60px);
            position: relative;
        }

        .content-wrapper {
            display: flex;
            padding: 20px;
            gap: 20px;
        }

        .left-section {
            flex: 1;
        }

        .right-section {
            flex: 1;
        }

        .section-title {
            font-size: 16px;
            font-weight: 600;
            color: #333;
            margin-bottom: 15px;
            padding-bottom: 8px;
            border-bottom: 1px solid #eee;
        }

        .info-group {
            margin-bottom: 20px;
        }

        .info-item {
            display: flex;
            margin-bottom: 12px;
            align-items: flex-start;
        }

        .info-label {
            min-width: 80px;
            font-size: 14px;
            color: #666;
            padding-right: 10px;
        }

        .info-value {
            flex: 1;
            font-size: 14px;
            color: #333;
            word-break: break-all;
        }

        .status-badge {
            display: inline-block;
            padding: 4px 12px;
            border-radius: 12px;
            font-size: 12px;
            font-weight: 500;
            color: white;
        }

        .status-received { background: #ff6b6b; }
        .status-processing { background: #4ecdc4; }
        .status-completed { background: #45b7d1; }
        .status-closed { background: #96ceb4; }

        .content-text {
            background: #f8f9fa;
            border-radius: 8px;
            padding: 12px;
            margin-top: 5px;
            font-size: 14px;
            line-height: 1.5;
            color: #333;
        }

        .image-section {
            margin-top: 20px;
        }

        .image-container {
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 10px;
        }

        .feedback-image {
            max-width: 100%;
            max-height: 400px;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
            cursor: pointer;
            transition: transform 0.3s;
        }

        .feedback-image:hover {
            transform: scale(1.02);
        }

        .image-caption {
            font-size: 12px;
            color: #666;
            text-align: center;
        }

        .action-buttons {
            position: fixed;
            bottom: 20px;
            left: 50%;
            transform: translateX(-50%);
            display: flex;
            gap: 12px;
            z-index: 100;
        }

        .btn {
            padding: 12px 24px;
            border: none;
            border-radius: 25px;
            font-size: 14px;
            font-weight: 500;
            cursor: pointer;
            text-decoration: none;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            transition: all 0.3s;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
        }

        .btn-processing {
            background: linear-gradient(45deg, #ff9a56, #ff6b6b);
            color: white;
        }

        .btn-completed {
            background: linear-gradient(45deg, #4ecdc4, #44a08d);
            color: white;
        }

        .btn-closed {
            background: linear-gradient(45deg, #b7b7b7, #8e8e8e);
            color: white;
        }

        .btn:hover {
            transform: translateY(-2px);
            box-shadow: 0 6px 16px rgba(0, 0, 0, 0.2);
        }

        .modal {
            display: none;
            position: fixed;
            z-index: 1000;
            left: 0;
            top: 0;
            width: 100%;
            height: 100%;
            background-color: rgba(0, 0, 0, 0.5);
            backdrop-filter: blur(5px);
        }

        .modal-content {
            background-color: white;
            margin: 10% auto;
            padding: 25px;
            border-radius: 15px;
            width: 90%;
            max-width: 500px;
            box-shadow: 0 10px 30px rgba(0, 0, 0, 0.3);
        }

        .modal h3 {
            margin-bottom: 15px;
            color: #333;
            text-align: center;
        }

        .form-group {
            margin-bottom: 20px;
        }

        .form-group label {
            display: block;
            margin-bottom: 8px;
            color: #666;
            font-weight: 500;
        }

        .form-control {
            width: 100%;
            padding: 12px;
            border: 1px solid #ddd;
            border-radius: 8px;
            font-size: 14px;
            transition: border-color 0.3s;
        }

        .form-control:focus {
            outline: none;
            border-color: #667eea;
            box-shadow: 0 0 0 2px rgba(102, 126, 234, 0.2);
        }

        .modal-actions {
            display: flex;
            gap: 12px;
            justify-content: center;
            margin-top: 25px;
        }

        .loading-overlay {
            display: none;
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(255, 255, 255, 0.9);
            backdrop-filter: blur(5px);
            z-index: 9999;
            align-items: center;
            justify-content: center;
            flex-direction: column;
        }

        .spinner {
            width: 50px;
            height: 50px;
            border: 4px solid #f3f3f3;
            border-top: 4px solid #667eea;
            border-radius: 50%;
            animation: spin 1s linear infinite;
        }

        @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
        }

        /* 响应式设计 */
        @media (max-width: 768px) {
            .content-wrapper {
                flex-direction: column;
                padding: 15px;
            }

            .action-buttons {
                position: relative;
                bottom: auto;
                left: auto;
                transform: none;
                margin-top: 30px;
                justify-content: center;
                flex-wrap: wrap;
            }

            .btn {
                flex: 1;
                min-width: 120px;
            }
        }
    </style>
</head>
<body>
    <div class="container">
        <!-- 页面头部 -->
        <div class="header">
            <h1>反馈详情</h1>
            <a href="javascript:history.back()" class="close-btn">×</a>
        </div>

        <div class="content-wrapper">
            <!-- 左侧：反馈信息 -->
            <div class="left-section">
                <h2 class="section-title">反馈信息</h2>
                
                <div class="info-group">
                    <div class="info-item">
                        <span class="info-label">门店房间:</span>
                        <span class="info-value"><%= feedback.store_name %>-<%= feedback.room_number %></span>
                    </div>
                    
                    <div class="info-item">
                        <span class="info-label">联系方式:</span>
                        <span class="info-value"><%= feedback.contact || '未留联系方式' %></span>
                    </div>
                    
                    <div class="info-item">
                        <span class="info-label">提交时间:</span>
                        <span class="info-value"><%= new Date(feedback.created_at).toLocaleString('zh-CN', { 
                            year: 'numeric',
                            month: '2-digit', 
                            day: '2-digit',
                            hour: '2-digit',
                            minute: '2-digit',
                            second: '2-digit',
                            timeZone: 'Asia/Shanghai'
                        }) %></span>
                    </div>
                    
                    <div class="info-item">
                        <span class="info-label">当前状态:</span>
                        <span class="info-value">
                            <span class="status-badge status-<%= feedback.status %>">
                                <%= feedback.status === 'received' ? '已接收' : 
                                    feedback.status === 'processing' ? '处理中' : 
                                    feedback.status === 'completed' ? '已完成' : '已关闭' %>
                            </span>
                        </span>
                    </div>
                </div>
            </div>

            <!-- 右侧：反馈内容 -->
            <div class="right-section">
                <h2 class="section-title">反馈内容</h2>
                
                <div class="content-text">
                    <%= feedback.content %>
                </div>

                <!-- 附件图片 -->
                <% if (feedback.image_path) { %>
                <div class="image-section">
                    <h3 class="section-title">附件图片</h3>
                    <div class="image-container">
                        <img src="<%= feedback.image_path %>" 
                             alt="反馈图片" 
                             class="feedback-image" 
                             onclick="previewImage(this.src)">
                        <div class="image-caption">点击查看大图</div>
                    </div>
                </div>
                <% } %>
            </div>
        </div>

        <!-- 操作按钮 -->
        <div class="action-buttons">
            <% if (feedback.status === 'received') { %>
            <button class="btn btn-processing" onclick="updateStatus('processing')">
                标记为处理中
            </button>
            <% } %>
            
            <% if (feedback.status === 'processing') { %>
            <button class="btn btn-completed" onclick="updateStatus('completed')">
                标记为已完成
            </button>
            <% } %>
            
            <% if (feedback.status !== 'closed') { %>
            <button class="btn btn-closed" onclick="showCloseModal()">
                关闭
            </button>
            <% } %>
        </div>
    </div>

    <!-- 状态更新确认弹窗 -->
    <div id="statusModal" class="modal">
        <div class="modal-content">
            <h3 id="statusModalTitle">确认状态变更</h3>
            <p id="statusModalMessage">确认要更新反馈状态吗？</p>
            <div class="form-group">
                <label for="handlerName">处理人姓名:</label>
                <input type="text" id="handlerName" class="form-control" placeholder="请输入您的姓名">
            </div>
            <div class="form-group">
                <label for="remarks">备注说明:</label>
                <textarea id="remarks" class="form-control" rows="3" placeholder="请输入处理备注..."></textarea>
            </div>
            <div class="modal-actions">
                <button class="btn btn-closed" onclick="closeModal('statusModal')">取消</button>
                <button class="btn btn-processing" id="confirmStatusBtn" onclick="confirmStatusUpdate()">确认</button>
            </div>
        </div>
    </div>

    <!-- 图片预览弹窗 -->
    <div id="imageModal" class="modal">
        <div class="modal-content" style="max-width: 90%; width: auto;">
            <div style="text-align: right; margin-bottom: 10px;">
                <span style="cursor: pointer; font-size: 24px; color: #999;" onclick="closeModal('imageModal')">×</span>
            </div>
            <img id="previewImage" src="" alt="图片预览" style="width: 100%; height: auto; border-radius: 8px;">
        </div>
    </div>

    <!-- 加载遮罩 -->
    <div id="loadingOverlay" class="loading-overlay">
        <div class="spinner"></div>
        <p style="margin-top: 20px; color: #666;">处理中...</p>
    </div>

    <script>
        // 页面数据
        const pageData = {
            feedbackId: '<%= feedback.id %>',
            openid: '<%= openid || "" %>',
            currentStatus: '<%= feedback.status %>'
        };

        let targetStatus = '';

        // 更新状态
        function updateStatus(status) {
            targetStatus = status;
            
            const statusTexts = {
                'processing': { title: '标记为处理中', message: '确认要将此反馈标记为处理中吗？', btnText: '确认处理' },
                'completed': { title: '标记为已完成', message: '确认要将此反馈标记为已完成吗？', btnText: '确认完成' },
                'closed': { title: '关闭反馈', message: '确认要关闭此反馈吗？', btnText: '确认关闭' }
            };

            const config = statusTexts[status];
            document.getElementById('statusModalTitle').textContent = config.title;
            document.getElementById('statusModalMessage').textContent = config.message;
            document.getElementById('confirmStatusBtn').textContent = config.btnText;
            
            showModal('statusModal');
        }

        function showCloseModal() {
            updateStatus('closed');
        }

        // 确认状态更新
        function confirmStatusUpdate() {
            const handlerName = document.getElementById('handlerName').value.trim();
            const remarks = document.getElementById('remarks').value.trim();

            if (!handlerName) {
                alert('请输入处理人姓名');
                return;
            }

            showLoading();

            const requestData = {
                status: targetStatus,
                handlerName: handlerName,
                handlerOpenid: pageData.openid,
                remarks: remarks
            };

            fetch(\`/api/feedback/\${pageData.feedbackId}/status\`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(requestData)
            })
            .then(response => response.json())
            .then(data => {
                hideLoading();
                if (data.success) {
                    alert('状态更新成功！');
                    location.reload();
                } else {
                    alert(data.message || '状态更新失败');
                }
            })
            .catch(error => {
                hideLoading();
                console.error('状态更新失败:', error);
                alert('状态更新失败，请重试');
            });

            closeModal('statusModal');
        }

        // 图片预览
        function previewImage(src) {
            document.getElementById('previewImage').src = src;
            showModal('imageModal');
        }

        // 模态窗口控制
        function showModal(modalId) {
            document.getElementById(modalId).style.display = 'flex';
        }

        function closeModal(modalId) {
            document.getElementById(modalId).style.display = 'none';
        }

        // 加载状态控制
        function showLoading() {
            document.getElementById('loadingOverlay').style.display = 'flex';
        }

        function hideLoading() {
            document.getElementById('loadingOverlay').style.display = 'none';
        }

        // 点击模态窗口背景关闭
        window.onclick = function(event) {
            const modals = document.querySelectorAll('.modal');
            modals.forEach(modal => {
                if (event.target === modal) {
                    modal.style.display = 'none';
                }
            });
        }
    </script>
</body>
</html>`;

// 确保admin目录存在
const adminDir = path.join(__dirname, 'views', 'admin');
if (!fs.existsSync(adminDir)) {
    fs.mkdirSync(adminDir, { recursive: true });
}

// 写入模板文件
const templatePath = path.join(adminDir, 'feedback-detail.ejs');
fs.writeFileSync(templatePath, templateContent, 'utf8');

console.log('✅ 管理员反馈详情页面模板已创建:', templatePath); 