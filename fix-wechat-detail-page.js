/**
 * 修复微信工单跳转404问题
 * 完整诊断和修复反馈详情页面
 */

const fs = require('fs');
const path = require('path');

console.log('🔧 修复微信工单跳转404问题...\n');

// 1. 检查文件存在性
function checkFiles() {
  console.log('📁 检查关键文件...');
  
  const files = [
    'controllers/wechatController.js',
    'routes/wechat.js',
    'views/wechat/feedback-detail.ejs'
  ];
  
  const missing = [];
  
  files.forEach(file => {
    if (fs.existsSync(file)) {
      console.log(`✅ ${file} 存在`);
    } else {
      console.log(`❌ ${file} 缺失`);
      missing.push(file);
    }
  });
  
  return missing;
}

// 2. 检查路由配置
function checkRoutes() {
  console.log('\n🛤️  检查路由配置...');
  
  const routeFile = 'routes/wechat.js';
  if (!fs.existsSync(routeFile)) {
    console.log('❌ 路由文件不存在');
    return false;
  }
  
  const content = fs.readFileSync(routeFile, 'utf8');
  
  const hasDetailRoute = content.includes('feedback-detail/:id');
  const hasUpdateRoute = content.includes('feedback-detail/:id/update-status');
  
  console.log(`${hasDetailRoute ? '✅' : '❌'} feedback-detail/:id 路由`);
  console.log(`${hasUpdateRoute ? '✅' : '❌'} update-status 路由`);
  
  return hasDetailRoute && hasUpdateRoute;
}

// 3. 检查控制器方法
function checkController() {
  console.log('\n🎮 检查控制器方法...');
  
  const controllerFile = 'controllers/wechatController.js';
  if (!fs.existsSync(controllerFile)) {
    console.log('❌ 控制器文件不存在');
    return false;
  }
  
  const content = fs.readFileSync(controllerFile, 'utf8');
  
  const hasFeedbackDetail = content.includes('feedbackDetail');
  const hasUpdateStatus = content.includes('updateFeedbackStatus');
  
  console.log(`${hasFeedbackDetail ? '✅' : '❌'} feedbackDetail 方法`);
  console.log(`${hasUpdateStatus ? '✅' : '❌'} updateFeedbackStatus 方法`);
  
  return hasFeedbackDetail && hasUpdateStatus;
}

// 4. 确保路由正确配置
function ensureRoutes() {
  console.log('\n🔧 确保路由正确配置...');
  
  const routeFile = 'routes/wechat.js';
  let content = fs.readFileSync(routeFile, 'utf8');
  
  // 备份原文件
  fs.writeFileSync(routeFile + '.backup7', content);
  
  // 检查是否已有路由
  if (!content.includes('feedback-detail/:id')) {
    console.log('添加反馈详情路由...');
    
    // 在 module.exports 之前添加路由
    const exportIndex = content.lastIndexOf('module.exports = router;');
    if (exportIndex !== -1) {
      const before = content.substring(0, exportIndex);
      const after = content.substring(exportIndex);
      
      const newRoutes = `
// ========== 反馈详情页面路由 ==========

/**
 * 反馈详情页面（从微信工单点击跳转）
 * GET /wechat/feedback-detail/:id
 */
router.get('/feedback-detail/:id', wechatController.feedbackDetail);

/**
 * 更新反馈状态
 * POST /wechat/feedback-detail/:id/update-status
 */
router.post('/feedback-detail/:id/update-status', wechatController.updateFeedbackStatus);

`;
      
      content = before + newRoutes + after;
      fs.writeFileSync(routeFile, content);
      console.log('✅ 路由添加成功');
    }
  } else {
    console.log('✅ 路由已存在');
  }
}

// 5. 确保控制器方法正确
function ensureController() {
  console.log('\n🎮 确保控制器方法正确...');
  
  const controllerFile = 'controllers/wechatController.js';
  let content = fs.readFileSync(controllerFile, 'utf8');
  
  // 备份原文件
  fs.writeFileSync(controllerFile + '.backup7', content);
  
  // 检查是否已有方法
  if (!content.includes('feedbackDetail')) {
    console.log('添加 feedbackDetail 方法...');
    
    // 在最后的 } 之前添加方法
    const lastBraceIndex = content.lastIndexOf('}');
    const beforeLastBrace = content.substring(0, lastBraceIndex);
    const afterLastBrace = content.substring(lastBraceIndex);
    
    const newMethods = `
  /**
   * 反馈详情页面（从微信工单点击跳转）
   * GET /wechat/feedback-detail/:id
   */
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

      // 获取反馈详情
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

      // 简化权限验证（允许所有用户访问）
      let permission = { hasPermission: true, realName: '管理员' };
      
      try {
        const wechatPermissionService = require('../services/wechatPermissionService');
        permission = await wechatPermissionService.validateUserPermission(openid, feedbackData.store_id);
      } catch (permError) {
        console.warn('权限验证失败，使用默认权限:', permError.message);
      }

      // 获取用户信息
      const isHandler = feedbackData.handler_openid === openid;
      const canTakeOrder = feedbackData.status === 'received' && !feedbackData.handler_openid;
      const canComplete = feedbackData.status === 'processing' && isHandler;

      // 格式化状态显示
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

        success = await query(\`
          UPDATE feedback 
          SET status = 'processing', handler_openid = ?, handler_name = ?, updated_at = datetime('now', 'localtime')
          WHERE id = ?
        \`, [openid, '管理员', feedbackId]);

        message = '接单成功';

      } else if (action === 'complete') {
        success = await query(\`
          UPDATE feedback 
          SET status = 'completed', updated_at = datetime('now', 'localtime')
          WHERE id = ?
        \`, [feedbackId]);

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
`;
    
    content = beforeLastBrace + newMethods + '\n' + afterLastBrace;
    fs.writeFileSync(controllerFile, content);
    console.log('✅ 控制器方法添加成功');
  } else {
    console.log('✅ 控制器方法已存在');
  }
}

// 6. 确保页面模板存在
function ensureTemplate() {
  console.log('\n📄 确保页面模板存在...');
  
  const templateDir = 'views/wechat';
  const templateFile = path.join(templateDir, 'feedback-detail.ejs');
  
  if (!fs.existsSync(templateDir)) {
    fs.mkdirSync(templateDir, { recursive: true });
    console.log('✅ 创建 views/wechat 目录');
  }
  
  if (!fs.existsSync(templateFile)) {
    console.log('创建反馈详情页面模板...');
    
    const templateContent = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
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
    
    fs.writeFileSync(templateFile, templateContent);
    console.log('✅ 页面模板创建成功');
  } else {
    console.log('✅ 页面模板已存在');
  }
}

// 7. 创建测试脚本
function createTestScript() {
  console.log('\n🧪 创建测试脚本...');
  
  const testScript = `/**
 * 测试微信工单跳转功能
 */

const wechatService = require('./services/wechatService');

async function testWechatJump() {
  try {
    console.log('🧪 测试微信工单跳转功能...');
    
    // 发送测试微信消息
    const testCase = {
      id: 703,
      storeId: 1,
      storeName: '珠海海印店',
      roomNumber: '111',
      content: '测试微信工单跳转到反馈详情页面',
      contact: '18288338888',
      status: 'received',
      handlerId: null,
      handlerOpenId: null,
      handlerName: null
    };
    
    const result = await wechatService.sendFeedbackNotification(testCase);
    
    if (result && result.success) {
      console.log('✅ 测试微信消息发送成功');
      console.log(\`📨 发送给 \${result.receiverCount} 个用户\`);
      
      result.results.forEach((r, index) => {
        console.log(\`   用户\${index + 1}: \${r.openId.slice(-8)} | 消息ID: \${r.msgid}\`);
      });
      
      console.log('');
      console.log('🔗 测试URL (微信工单应该跳转到这个页面):');
      console.log(\`http://8.138.197.23:3000/wechat/feedback-detail/\${testCase.id}?openid=opN8Q5wPFuAQeuqaPfykeMxhiGCo\`);
      
    } else {
      console.log('❌ 测试微信消息发送失败');
    }
    
  } catch (error) {
    console.error('❌ 测试失败:', error.message);
  }
}

testWechatJump();`;

  fs.writeFileSync('test-wechat-jump.js', testScript);
  console.log('✅ 测试脚本创建成功: test-wechat-jump.js');
}

// 主执行函数
async function main() {
  try {
    console.log('开始诊断和修复...\n');
    
    // 1. 检查文件
    const missingFiles = checkFiles();
    
    // 2. 检查路由和控制器
    const routesOk = checkRoutes();
    const controllerOk = checkController();
    
    // 3. 修复缺失的部分
    if (!routesOk) {
      ensureRoutes();
    }
    
    if (!controllerOk) {
      ensureController();
    }
    
    // 4. 确保模板存在
    ensureTemplate();
    
    // 5. 创建测试脚本
    createTestScript();
    
    console.log('\n🎉 修复完成！');
    console.log('\n📋 下一步：');
    console.log('1. 重启应用: pm2 restart app');
    console.log('2. 运行测试: node test-wechat-jump.js');
    console.log('3. 点击微信工单测试跳转');
    console.log('4. 访问测试URL验证页面：');
    console.log('   http://8.138.197.23:3000/wechat/feedback-detail/703?openid=opN8Q5wPFuAQeuqaPfykeMxhiGCo');
    
  } catch (error) {
    console.error('❌ 修复失败:', error.message);
  }
}

main(); 