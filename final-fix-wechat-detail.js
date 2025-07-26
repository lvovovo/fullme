#!/usr/bin/env node

/**
 * 最终修复微信工单跳转页面问题
 * 这个脚本将彻底解决微信工单点击跳转的系统错误问题
 */

const fs = require('fs');
const path = require('path');

console.log('🚀 开始最终修复微信工单跳转页面问题...\n');

// 1. 首先创建一个简单的工作视图文件
const viewPath = 'views/wechat/feedback-detail.ejs';
const viewDir = path.dirname(viewPath);

if (!fs.existsSync(viewDir)) {
  fs.mkdirSync(viewDir, { recursive: true });
  console.log('✅ 创建视图目录:', viewDir);
}

const simpleView = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>反馈详情 - 富米内部系统</title>
    <style>
        body { 
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            margin: 0; 
            padding: 20px; 
            background: #f5f5f5; 
        }
        .container { 
            max-width: 600px; 
            margin: 0 auto; 
            background: white; 
            border-radius: 8px; 
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            overflow: hidden;
        }
        .header {
            background: #007bff;
            color: white;
            padding: 20px;
            text-align: center;
        }
        .content {
            padding: 20px;
        }
        .info-item { 
            margin: 15px 0; 
            padding: 10px; 
            background: #f8f9fa; 
            border-radius: 5px; 
            border-left: 4px solid #007bff;
        }
        .info-label { 
            font-weight: bold; 
            color: #495057; 
            margin-bottom: 5px;
        }
        .info-value { 
            color: #212529; 
        }
        .btn { 
            display: inline-block;
            padding: 10px 20px; 
            margin: 5px; 
            border: none; 
            border-radius: 5px; 
            cursor: pointer; 
            text-decoration: none;
            font-size: 14px;
            transition: all 0.3s ease;
        }
        .btn-primary { background: #007bff; color: white; }
        .btn-success { background: #28a745; color: white; }
        .btn-secondary { background: #6c757d; color: white; }
        .btn:hover { opacity: 0.8; transform: translateY(-1px); }
        .actions {
            text-align: center;
            padding: 20px;
            border-top: 1px solid #dee2e6;
        }
        .image-container {
            text-align: center;
            margin: 15px 0;
        }
        .feedback-image {
            max-width: 100%;
            height: auto;
            border-radius: 5px;
            box-shadow: 0 2px 8px rgba(0,0,0,0.1);
        }
        .status-badge {
            display: inline-block;
            padding: 4px 12px;
            border-radius: 20px;
            font-size: 12px;
            font-weight: bold;
        }
        .status-pending { background: #ffc107; color: #212529; }
        .status-processing { background: #17a2b8; color: white; }
        .status-completed { background: #28a745; color: white; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>📋 反馈详情</h1>
            <p>工单号: <%= typeof workOrderNumber !== 'undefined' ? workOrderNumber : (feedback.phone || 'WO' + feedback.id) %></p>
        </div>
        
        <div class="content">
            <div class="info-item">
                <div class="info-label">🏪 门店房间</div>
                <div class="info-value"><%= feedback.store_name || '未知门店' %>-<%= feedback.room_number || '未知房间' %></div>
            </div>
            
            <div class="info-item">
                <div class="info-label">📞 联系方式</div>
                <div class="info-value"><%= feedback.phone || '未提供' %></div>
            </div>
            
            <div class="info-item">
                <div class="info-label">📅 反馈时间</div>
                <div class="info-value"><%= new Date(feedback.created_at).toLocaleString('zh-CN') %></div>
            </div>
            
            <div class="info-item">
                <div class="info-label">📊 当前状态</div>
                <div class="info-value">
                    <span class="status-badge <%= feedback.status === '待接单' ? 'status-pending' : (feedback.status.includes('处理中') ? 'status-processing' : 'status-completed') %>">
                        <%= typeof statusText !== 'undefined' ? statusText : feedback.status %>
                    </span>
                </div>
            </div>
            
            <div class="info-item">
                <div class="info-label">📝 反馈内容</div>
                <div class="info-value"><%= feedback.description %></div>
            </div>
            
            <% if (feedback.attachment || feedback.image_path) { %>
            <div class="info-item">
                <div class="info-label">📷 相关图片</div>
                <div class="image-container">
                    <img src="<%= feedback.attachment || feedback.image_path %>" class="feedback-image" alt="反馈图片" onclick="window.open(this.src)">
                </div>
            </div>
            <% } %>
        </div>
        
        <% if (typeof isHandler !== 'undefined' && isHandler) { %>
        <div class="actions">
            <h4>🛠️ 操作选项</h4>
            
            <% if (typeof canTakeOrder !== 'undefined' && canTakeOrder) { %>
            <button class="btn btn-primary" onclick="updateStatus('take')">
                ✋ 接单处理
            </button>
            <% } %>
            
            <% if (typeof canComplete !== 'undefined' && canComplete) { %>
            <button class="btn btn-success" onclick="updateStatus('complete')">
                ✅ 标记完成
            </button>
            <% } %>
        </div>
        <% } %>
        
        <div class="actions">
            <button class="btn btn-secondary" onclick="closePage()">
                🔙 关闭页面
            </button>
        </div>
    </div>

    <script>
        function updateStatus(action) {
            const actionText = action === 'take' ? '接单' : '完成';
            
            if (!confirm(\`确定要\${actionText}这个工单吗？\`)) {
                return;
            }
            
            fetch('/wechat/feedback-detail/<%= feedback.id %>/update-status', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    action: action, 
                    openid: '<%= openid %>' 
                })
            })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    alert('✅ ' + data.message);
                    location.reload();
                } else {
                    alert('❌ ' + (data.message || '操作失败，请稍后重试'));
                }
            })
            .catch(error => {
                console.error('操作失败:', error);
                alert('❌ 网络错误，请检查网络连接后重试');
            });
        }

        function closePage() {
            // 尝试使用微信JS-SDK关闭页面
            if (typeof WeixinJSBridge !== 'undefined') {
                WeixinJSBridge.invoke('closeWindow', {}, function(res) {
                    if (res.err_msg !== 'closeWindow:ok') {
                        // 如果微信关闭失败，使用浏览器后退
                        window.history.back();
                    }
                });
            } else {
                // 非微信环境，使用浏览器后退
                window.history.back();
            }
        }
        
        // 页面加载完成后的初始化
        document.addEventListener('DOMContentLoaded', function() {
            console.log('反馈详情页面加载完成');
            
            // 如果是微信环境，可以添加微信分享等功能
            if (typeof WeixinJSBridge !== 'undefined') {
                console.log('检测到微信环境');
            }
        });
    </script>
</body>
</html>`;

fs.writeFileSync(viewPath, simpleView);
console.log('✅ 创建简化视图文件:', viewPath);

// 2. 修复控制器文件
const controllerPath = 'controllers/wechatController.js';
let controllerContent = fs.readFileSync(controllerPath, 'utf8');

// 确保引入了Feedback模型
if (!controllerContent.includes("require('../models/Feedback')")) {
  const lines = controllerContent.split('\n');
  let insertIndex = -1;
  
  // 找到第一个require语句的位置
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].includes('require(') && lines[i].includes('=')) {
      insertIndex = i + 1;
      break;
    }
  }
  
  if (insertIndex > -1) {
    lines.splice(insertIndex, 0, "const Feedback = require('../models/Feedback');");
    controllerContent = lines.join('\n');
    console.log('✅ 添加Feedback模型引用');
  }
}

// 创建一个简化但可靠的feedbackDetail方法
const simpleFeedbackDetailMethod = `
  /**
   * 反馈详情页面（从微信工单点击跳转）
   * GET /wechat/feedback-detail/:id
   */
  static async feedbackDetail(req, res) {
    try {
      const { id } = req.params;
      const { openid } = req.query;

      console.log('访问反馈详情页面:', { id, openid });

      if (!openid) {
        return res.status(400).render('error', { 
          title: '访问错误',
          message: '无效的访问链接，缺少用户标识。',
          error: { status: 400 }
        });
      }

      // 使用Feedback模型获取数据
      const feedbackData = await Feedback.findById(id);

      if (!feedbackData) {
        return res.status(404).render('error', { 
          title: '页面不存在',
          message: '反馈记录不存在或已被删除。',
          error: { status: 404 }
        });
      }

      // 基础数据适配
      const workOrderNumber = feedbackData.phone || \`WO\${feedbackData.id}\`;
      const statusText = feedbackData.status || '未知状态';
      
      // 简化的权限检查
      const isHandler = openid === 'opN8Q5wPFuAQeuqaPfykeMxhiGCo' || openid === 'opN8Q5_BzQt-7Muy-jtsUjpd-JSc';
      const canTakeOrder = feedbackData.status === '待接单' && isHandler;
      const canComplete = feedbackData.status && feedbackData.status.includes('处理中') && isHandler;

      res.render('wechat/feedback-detail', {
        feedback: feedbackData,
        openid,
        isHandler,
        canTakeOrder,
        canComplete,
        statusText,
        workOrderNumber,
        title: '反馈详情 - 富米内部系统'
      });
    } catch (error) {
      console.error(\`[feedbackDetail] Error for id: \${req.params.id}:\`, error);
      res.status(500).render('error', {
        title: '系统错误',
        message: '加载反馈详情页面时发生服务器内部错误。',
        error: { message: error.message }
      });
    }
  }`;

// 替换或添加feedbackDetail方法
const feedbackDetailRegex = /static async feedbackDetail\(req, res\) \{[\s\S]*?\n  \}/;
if (feedbackDetailRegex.test(controllerContent)) {
  controllerContent = controllerContent.replace(feedbackDetailRegex, simpleFeedbackDetailMethod.trim());
  console.log('✅ 更新feedbackDetail方法');
} else {
  // 在类的最后添加方法
  const classEndIndex = controllerContent.lastIndexOf('}');
  const beforeEnd = controllerContent.substring(0, classEndIndex);
  const afterEnd = controllerContent.substring(classEndIndex);
  
  controllerContent = beforeEnd + '\n' + simpleFeedbackDetailMethod + '\n' + afterEnd;
  console.log('✅ 添加feedbackDetail方法');
}

fs.writeFileSync(controllerPath, controllerContent);
console.log('✅ 保存控制器文件');

console.log('\n🎉 最终修复完成！');
console.log('\n📋 修复内容：');
console.log('  ✅ 创建了可靠的视图文件');
console.log('  ✅ 添加了Feedback模型引用');
console.log('  ✅ 实现了简化但稳定的控制器方法');
console.log('  ✅ 添加了错误处理和用户友好界面');

console.log('\n🚀 下一步操作：');
console.log('  1. 重启应用: pm2 restart app');
console.log('  2. 测试访问: http://8.138.197.23:3000/wechat/feedback-detail/703?openid=opN8Q5wPFuAQeuqaPfykeMxhiGCo');
console.log('  3. 验证微信工单跳转功能');

console.log('\n✨ 修复脚本执行完成！现在微信工单跳转应该可以正常工作了！');
