/**
 * 手动部署反馈详情页面功能
 * 直接在服务器上运行此脚本
 */

const fs = require('fs');
const path = require('path');

console.log('🚀 开始在服务器上添加反馈详情页面功能...\n');

// 1. 创建反馈详情页面模板
function createFeedbackDetailTemplate() {
  console.log('📄 创建反馈详情页面模板...');
  
  const viewsDir = path.join(__dirname, 'views', 'wechat');
  if (!fs.existsSync(viewsDir)) {
    fs.mkdirSync(viewsDir, { recursive: true });
  }
  
  const templateContent = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><%= title %></title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', 'Helvetica Neue', Helvetica, Arial, sans-serif;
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
        
        .header h1 {
            font-size: 18px;
            font-weight: 500;
        }
        
        .section {
            padding: 20px;
            border-bottom: 1px solid #f0f0f0;
        }
        
        .section:last-child {
            border-bottom: none;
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
    <div class="container">
        <div class="header">
            <h1>反馈详情</h1>
        </div>

        <div class="section">
            <h2 class="section-title">反馈信息</h2>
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
                    <span class="status-badge status-<%= feedback.status %>">
                        <%= statusText %>
                    </span>
                </span>
            </div>
        </div>

        <div class="section">
            <h2 class="section-title">反馈内容</h2>
            <div class="feedback-content">
                <%= feedback.content || feedback.feedback_content || '无内容' %>
            </div>
        </div>

        <div class="section">
            <h2 class="section-title">附件图片</h2>
            <div class="attachment-container">
                <% if (feedback.attachment && feedback.attachment.trim()) { %>
                    <img src="<%= feedback.attachment %>" alt="反馈附件" class="attachment-image">
                <% } else { %>
                    <div style="color: #999; padding: 40px;">📷 无附件图片</div>
                <% } %>
            </div>
        </div>

        <div class="actions">
            <% if (canTakeOrder) { %>
                <button class="btn btn-primary" onclick="updateStatus('take')">
                    标记为处理中
                </button>
            <% } %>
            
            <% if (canComplete) { %>
                <button class="btn btn-success" onclick="updateStatus('complete')">
                    标记为已完成
                </button>
            <% } %>
            
            <button class="btn btn-secondary" onclick="closePage()">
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
</html>`;

  const templatePath = path.join(viewsDir, 'feedback-detail.ejs');
  fs.writeFileSync(templatePath, templateContent);
  console.log('✅ 反馈详情页面模板创建成功');
}

// 2. 添加控制器方法
function addControllerMethods() {
  console.log('🔧 添加控制器方法...');
  
  const controllerFile = path.join(__dirname, 'controllers', 'wechatController.js');
  let content = fs.readFileSync(controllerFile, 'utf8');
  
  if (content.includes('feedbackDetail')) {
    console.log('⚠️  控制器方法已存在，跳过添加');
    return true;
  }
  
  // 备份
  fs.writeFileSync(controllerFile + '.backup3', content);
  
  const newMethods = \`
  /**
   * 反馈详情页面
   */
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
      const feedback = await query(\\\`
        SELECT f.*, s.name as store_name, r.room_number 
        FROM feedback f 
        LEFT JOIN stores s ON f.store_id = s.id 
        LEFT JOIN rooms r ON f.room_id = r.id 
        WHERE f.id = ?
      \\\`, [feedbackId]);

      if (!feedback || feedback.length === 0) {
        return res.status(404).render('error', { 
          title: '页面不存在',
          message: '反馈记录不存在',
          error: { status: 404 }
        });
      }

      const feedbackData = feedback[0];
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
      const feedback = await query('SELECT * FROM feedback WHERE id = ?', [feedbackId]);
      
      if (!feedback || feedback.length === 0) {
        return res.status(404).json({ 
          success: false, 
          message: '反馈记录不存在' 
        });
      }

      const feedbackData = feedback[0];
      let success = false;
      let message = '';

      if (action === 'take') {
        if (feedbackData.status !== 'received' || feedbackData.handler_openid) {
          return res.status(400).json({ 
            success: false, 
            message: '该工单不可接单' 
          });
        }

        success = await query(\\\`
          UPDATE feedback 
          SET status = 'processing', handler_openid = ?, handler_name = ?, updated_at = datetime('now', 'localtime')
          WHERE id = ?
        \\\`, [openid, '管理员', feedbackId]);

        message = '接单成功';

      } else if (action === 'complete') {
        success = await query(\\\`
          UPDATE feedback 
          SET status = 'completed', updated_at = datetime('now', 'localtime')
          WHERE id = ?
        \\\`, [feedbackId]);

        message = '处理完成';
      }

      if (success) {
        res.json({ success: true, message: message });
      } else {
        res.status(400).json({ success: false, message: '操作失败' });
      }

    } catch (error) {
      console.error('更新反馈状态失败:', error);
      res.status(500).json({ 
        success: false, 
        message: error.message || '操作失败' 
      });
    }
  }
\`;

  const lastBraceIndex = content.lastIndexOf('}');
  const beforeLastBrace = content.substring(0, lastBraceIndex);
  const afterLastBrace = content.substring(lastBraceIndex);
  
  const newContent = beforeLastBrace + newMethods + '\\n' + afterLastBrace;
  
  fs.writeFileSync(controllerFile, newContent);
  console.log('✅ 控制器方法添加成功');
}

// 3. 添加路由
function addRoutes() {
  console.log('🛤️  添加路由配置...');
  
  const routeFile = path.join(__dirname, 'routes', 'wechat.js');
  let content = fs.readFileSync(routeFile, 'utf8');
  
  if (content.includes('feedback-detail')) {
    console.log('⚠️  路由配置已存在，跳过添加');
    return true;
  }
  
  fs.writeFileSync(routeFile + '.backup3', content);
  
  const exportIndex = content.lastIndexOf('module.exports = router;');
  const beforeExport = content.substring(0, exportIndex);
  const afterExport = content.substring(exportIndex);
  
  const newRoutes = \`
// 反馈详情页面路由
router.get('/feedback-detail/:id', wechatController.feedbackDetail);
router.post('/feedback-detail/:id/update-status', wechatController.updateFeedbackStatus);

\`;
  
  const newContent = beforeExport + newRoutes + afterExport;
  fs.writeFileSync(routeFile, newContent);
  
  console.log('✅ 路由配置添加成功');
}

// 主函数
async function deploy() {
  try {
    console.log('开始部署...\n');
    
    createFeedbackDetailTemplate();
    addControllerMethods();
    addRoutes();
    
    console.log('\n🎉 部署完成！');
    console.log('\n📋 下一步：');
    console.log('1. 重启应用: pm2 restart app');
    console.log('2. 测试URL: http://8.138.197.23:3000/wechat/feedback-detail/701?openid=opN8Q5wPFuAQeuqaPfykeMxhiGCo');
    
  } catch (error) {
    console.error('❌ 部署失败:', error.message);
  }
}

deploy(); 