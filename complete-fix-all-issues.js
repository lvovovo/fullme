/**
 * 综合修复脚本 - 同时解决微信工单跳转404和用户反馈提交错误
 */

const fs = require('fs');
const path = require('path');

console.log('🔧 综合修复：微信工单跳转404 + 用户反馈提交错误...\n');

// 1. 修复用户反馈提交功能
function fixFeedbackSubmission() {
  console.log('📝 修复用户反馈提交功能...');
  
  const controllerFile = 'controllers/guestServiceController.js';
  let content = fs.readFileSync(controllerFile, 'utf8');
  
  // 备份原文件
  fs.writeFileSync(controllerFile + '.backup_complete', content);
  
  // 查找并替换submitFeedbackFixed方法
  const methodStart = content.indexOf('const submitFeedbackFixed = async (req, res) => {');
  
  if (methodStart !== -1) {
    console.log('找到submitFeedbackFixed方法，正在修复...');
    
    // 找到方法结束位置
    let braceCount = 0;
    let methodEnd = methodStart;
    let inMethod = false;
    
    for (let i = methodStart; i < content.length; i++) {
      if (content[i] === '{') {
        braceCount++;
        inMethod = true;
      } else if (content[i] === '}') {
        braceCount--;
        if (inMethod && braceCount === 0) {
          methodEnd = i + 1;
          break;
        }
      }
    }
    
    const before = content.substring(0, methodStart);
    const after = content.substring(methodEnd);
    
    const newMethod = `const submitFeedbackFixed = async (req, res) => {
  try {
    const { storeId, roomNumber } = req.params;
    const { content, contact } = req.body;
    
    console.log('固定格式反馈提交:', { storeId, roomNumber, content, contact });
    
    // 验证参数
    if (!storeId || !roomNumber) {
      return res.status(400).json({
        success: false,
        message: '门店ID和房间号不能为空'
      });
    }
    
    // 验证反馈内容
    if (!content || content.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: '请填写反馈内容'
      });
    }
    
    // 查找对应的房间
    const { query } = require('../config/database');
    const rooms = await query(\`
      SELECT r.*, s.name as store_name 
      FROM rooms r 
      LEFT JOIN stores s ON r.store_id = s.id 
      WHERE r.store_id = ? AND r.room_number = ?
    \`, [storeId, roomNumber]);
    
    if (!rooms || rooms.length === 0) {
      return res.status(404).json({
        success: false,
        message: '找不到指定的房间'
      });
    }
    
    const room = rooms[0];
    
    // 处理上传的图片
    let imagePath = null;
    if (req.file) {
      imagePath = '/uploads/feedback/' + req.file.filename;
    }
    
    // 创建反馈记录
    const result = await query(\`
      INSERT INTO feedback (room_id, store_id, content, contact, attachment, status, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, 'received', datetime('now', 'localtime'), datetime('now', 'localtime'))
    \`, [room.id, room.store_id, content.trim(), contact ? contact.trim() : null, imagePath]);
    
    const feedbackId = result.lastID || result.insertId || Date.now();
    
    console.log(\`收到新反馈 #\${feedbackId}: 房间 \${room.room_number} (\${room.store_name})\`);
    
    // 发送微信通知
    try {
      const wechatService = require('../services/wechatService');
      const feedbackData = {
        id: feedbackId,
        feedbackId,
        storeId: room.store_id,
        storeName: room.store_name,
        roomNumber: room.room_number,
        content: content.trim(),
        contact: contact ? contact.trim() : null,
        imagePath
      };
      
      const wechatResult = await wechatService.sendFeedbackNotification(feedbackData);
      
      if (wechatResult && wechatResult.success) {
        console.log('微信通知发送成功');
      } else {
        console.log('微信推送失败，但反馈已保存');
      }
    } catch (wechatError) {
      console.error('微信通知发送失败:', wechatError.message);
    }
    
    res.json({
      success: true,
      message: '反馈提交成功，感谢您的建议！',
      data: { id: feedbackId }
    });
    
  } catch (error) {
    console.error('提交反馈失败:', error);
    
    // 如果有上传的文件，删除它
    if (req.file) {
      try {
        const fs = require('fs');
        fs.unlinkSync(req.file.path);
      } catch (unlinkError) {
        console.error('删除上传文件失败:', unlinkError);
      }
    }
    
    res.status(500).json({
      success: false,
      message: '提交失败，请稍后重试'
    });
  }
}`;
    
    content = before + newMethod + after;
    fs.writeFileSync(controllerFile, content);
    console.log('✅ submitFeedbackFixed 方法修复完成');
  } else {
    console.log('⚠️  未找到submitFeedbackFixed方法');
  }
}

// 2. 修复微信工单跳转功能
function fixWechatJump() {
  console.log('\n🔗 修复微信工单跳转功能...');
  
  // 2.1 修复路由
  fixWechatRoutes();
  
  // 2.2 修复控制器
  fixWechatController();
  
  // 2.3 确保模板存在
  ensureWechatTemplate();
}

function fixWechatRoutes() {
  console.log('🛤️  修复微信路由...');
  
  const routeFile = 'routes/wechat.js';
  let content = fs.readFileSync(routeFile, 'utf8');
  
  // 备份
  fs.writeFileSync(routeFile + '.backup_complete', content);
  
  if (!content.includes('feedback-detail/:id')) {
    console.log('添加反馈详情路由...');
    
    const exportIndex = content.lastIndexOf('module.exports = router;');
    if (exportIndex !== -1) {
      const before = content.substring(0, exportIndex);
      const after = content.substring(exportIndex);
      
      const newRoutes = \`
// ========== 反馈详情页面路由 ==========
router.get('/feedback-detail/:id', wechatController.feedbackDetail);
router.post('/feedback-detail/:id/update-status', wechatController.updateFeedbackStatus);

\`;
      
      content = before + newRoutes + after;
      fs.writeFileSync(routeFile, content);
      console.log('✅ 微信路由添加成功');
    }
  } else {
    console.log('✅ 微信路由已存在');
  }
}

function fixWechatController() {
  console.log('🎮 修复微信控制器...');
  
  const controllerFile = 'controllers/wechatController.js';
  let content = fs.readFileSync(controllerFile, 'utf8');
  
  // 备份
  fs.writeFileSync(controllerFile + '.backup_complete', content);
  
  if (!content.includes('static async feedbackDetail')) {
    console.log('添加feedbackDetail方法...');
    
    const lastBraceIndex = content.lastIndexOf('}');
    const beforeLastBrace = content.substring(0, lastBraceIndex);
    const afterLastBrace = content.substring(lastBraceIndex);
    
    const newMethods = \`
  /**
   * 反馈详情页面（从微信工单点击跳转）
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

      // 简化权限验证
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
\`;
    
    content = beforeLastBrace + newMethods + '\n' + afterLastBrace;
    fs.writeFileSync(controllerFile, content);
    console.log('✅ 微信控制器方法添加成功');
  } else {
    console.log('✅ 微信控制器方法已存在');
  }
}

function ensureWechatTemplate() {
  console.log('📄 确保微信页面模板存在...');
  
  const templateDir = 'views/wechat';
  const templateFile = path.join(templateDir, 'feedback-detail.ejs');
  
  if (!fs.existsSync(templateDir)) {
    fs.mkdirSync(templateDir, { recursive: true });
    console.log('✅ 创建 views/wechat 目录');
  }
  
  if (!fs.existsSync(templateFile)) {
    console.log('创建反馈详情页面模板...');
    
    // 使用字符串拼接而不是模板字符串来避免复杂的转义
    const templateContent = '<!DOCTYPE html>\n' +
      '<html lang="zh-CN">\n' +
      '<head>\n' +
      '    <meta charset="UTF-8">\n' +
      '    <meta name="viewport" content="width=device-width, initial-scale=1.0">\n' +
      '    <title><%= title %></title>\n' +
      '    <style>\n' +
      '        * { margin: 0; padding: 0; box-sizing: border-box; }\n' +
      '        body {\n' +
      '            font-family: -apple-system, BlinkMacSystemFont, \'Segoe UI\', sans-serif;\n' +
      '            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);\n' +
      '            min-height: 100vh;\n' +
      '            padding: 20px;\n' +
      '        }\n' +
      '        .container {\n' +
      '            max-width: 600px;\n' +
      '            margin: 0 auto;\n' +
      '            background: white;\n' +
      '            border-radius: 12px;\n' +
      '            overflow: hidden;\n' +
      '            box-shadow: 0 10px 30px rgba(0,0,0,0.2);\n' +
      '        }\n' +
      '        .header {\n' +
      '            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);\n' +
      '            color: white;\n' +
      '            padding: 20px;\n' +
      '            text-align: center;\n' +
      '        }\n' +
      '        .section {\n' +
      '            padding: 20px;\n' +
      '            border-bottom: 1px solid #f0f0f0;\n' +
      '        }\n' +
      '        .section-title {\n' +
      '            font-size: 16px;\n' +
      '            font-weight: 600;\n' +
      '            color: #333;\n' +
      '            margin-bottom: 15px;\n' +
      '        }\n' +
      '        .info-item {\n' +
      '            display: flex;\n' +
      '            justify-content: space-between;\n' +
      '            margin-bottom: 12px;\n' +
      '        }\n' +
      '        .info-label {\n' +
      '            font-weight: 500;\n' +
      '            color: #666;\n' +
      '            min-width: 80px;\n' +
      '        }\n' +
      '        .info-value {\n' +
      '            color: #333;\n' +
      '            text-align: right;\n' +
      '            flex: 1;\n' +
      '        }\n' +
      '        .status-badge {\n' +
      '            display: inline-block;\n' +
      '            padding: 4px 12px;\n' +
      '            border-radius: 12px;\n' +
      '            font-size: 12px;\n' +
      '            font-weight: 500;\n' +
      '        }\n' +
      '        .status-received {\n' +
      '            background-color: #fff3cd;\n' +
      '            color: #856404;\n' +
      '        }\n' +
      '        .status-processing {\n' +
      '            background-color: #d1ecf1;\n' +
      '            color: #0c5460;\n' +
      '        }\n' +
      '        .status-completed {\n' +
      '            background-color: #d4edda;\n' +
      '            color: #155724;\n' +
      '        }\n' +
      '        .feedback-content {\n' +
      '            background-color: #f8f9fa;\n' +
      '            padding: 15px;\n' +
      '            border-radius: 8px;\n' +
      '            line-height: 1.6;\n' +
      '            color: #333;\n' +
      '            white-space: pre-wrap;\n' +
      '        }\n' +
      '        .attachment-container {\n' +
      '            text-align: center;\n' +
      '        }\n' +
      '        .attachment-image {\n' +
      '            max-width: 100%;\n' +
      '            max-height: 300px;\n' +
      '            border-radius: 8px;\n' +
      '            cursor: pointer;\n' +
      '        }\n' +
      '        .actions {\n' +
      '            padding: 20px;\n' +
      '            background-color: #f8f9fa;\n' +
      '            display: flex;\n' +
      '            gap: 10px;\n' +
      '            justify-content: center;\n' +
      '            flex-wrap: wrap;\n' +
      '        }\n' +
      '        .btn {\n' +
      '            border: none;\n' +
      '            padding: 12px 24px;\n' +
      '            border-radius: 25px;\n' +
      '            font-size: 14px;\n' +
      '            font-weight: 500;\n' +
      '            cursor: pointer;\n' +
      '            min-width: 120px;\n' +
      '        }\n' +
      '        .btn-primary {\n' +
      '            background: linear-gradient(135deg, #28a745, #20c997);\n' +
      '            color: white;\n' +
      '        }\n' +
      '        .btn-success {\n' +
      '            background: linear-gradient(135deg, #007bff, #6610f2);\n' +
      '            color: white;\n' +
      '        }\n' +
      '        .btn-secondary {\n' +
      '            background-color: #6c757d;\n' +
      '            color: white;\n' +
      '        }\n' +
      '    </style>\n' +
      '</head>\n' +
      '<body>\n' +
      '    <div class="container">\n' +
      '        <div class="header">\n' +
      '            <h1>反馈详情</h1>\n' +
      '        </div>\n\n' +
      '        <div class="section">\n' +
      '            <h2 class="section-title">反馈信息</h2>\n' +
      '            <div class="info-item">\n' +
      '                <span class="info-label">门店房间：</span>\n' +
      '                <span class="info-value"><%= feedback.store_name || \'未知门店\' %>-<%= feedback.room_number || \'111\' %></span>\n' +
      '            </div>\n' +
      '            <div class="info-item">\n' +
      '                <span class="info-label">联系方式：</span>\n' +
      '                <span class="info-value"><%= feedback.contact || feedback.user_phone || \'未留联系方式\' %></span>\n' +
      '            </div>\n' +
      '            <div class="info-item">\n' +
      '                <span class="info-label">提交时间：</span>\n' +
      '                <span class="info-value"><%= new Date(feedback.created_at).toLocaleString(\'zh-CN\') %></span>\n' +
      '            </div>\n' +
      '            <div class="info-item">\n' +
      '                <span class="info-label">当前状态：</span>\n' +
      '                <span class="info-value">\n' +
      '                    <span class="status-badge status-<%= feedback.status %>">\n' +
      '                        <%= statusText %>\n' +
      '                    </span>\n' +
      '                </span>\n' +
      '            </div>\n' +
      '        </div>\n\n' +
      '        <div class="section">\n' +
      '            <h2 class="section-title">反馈内容</h2>\n' +
      '            <div class="feedback-content">\n' +
      '                <%= feedback.content || feedback.feedback_content || \'无内容\' %>\n' +
      '            </div>\n' +
      '        </div>\n\n' +
      '        <div class="section">\n' +
      '            <h2 class="section-title">附件图片</h2>\n' +
      '            <div class="attachment-container">\n' +
      '                <% if (feedback.attachment && feedback.attachment.trim()) { %>\n' +
      '                    <img src="<%= feedback.attachment %>" alt="反馈附件" class="attachment-image">\n' +
      '                <% } else { %>\n' +
      '                    <div style="color: #999; padding: 40px;">📷 无附件图片</div>\n' +
      '                <% } %>\n' +
      '            </div>\n' +
      '        </div>\n\n' +
      '        <div class="actions">\n' +
      '            <% if (canTakeOrder) { %>\n' +
      '                <button class="btn btn-primary" onclick="updateStatus(\'take\')">\n' +
      '                    标记为处理中\n' +
      '                </button>\n' +
      '            <% } %>\n' +
      '            \n' +
      '            <% if (canComplete) { %>\n' +
      '                <button class="btn btn-success" onclick="updateStatus(\'complete\')">\n' +
      '                    标记为已完成\n' +
      '                </button>\n' +
      '            <% } %>\n' +
      '            \n' +
      '            <button class="btn btn-secondary" onclick="closePage()">\n' +
      '                关闭\n' +
      '            </button>\n' +
      '        </div>\n' +
      '    </div>\n\n' +
      '    <script>\n' +
      '        function updateStatus(action) {\n' +
      '            fetch(`/wechat/feedback-detail/<%= feedback.id %>/update-status`, {\n' +
      '                method: \'POST\',\n' +
      '                headers: {\n' +
      '                    \'Content-Type\': \'application/json\',\n' +
      '                },\n' +
      '                body: JSON.stringify({\n' +
      '                    action: action,\n' +
      '                    openid: \'<%= openid %>\'\n' +
      '                })\n' +
      '            })\n' +
      '            .then(response => response.json())\n' +
      '            .then(data => {\n' +
      '                if (data.success) {\n' +
      '                    alert(data.message);\n' +
      '                    location.reload();\n' +
      '                } else {\n' +
      '                    alert(data.message || \'操作失败\');\n' +
      '                }\n' +
      '            })\n' +
      '            .catch(error => {\n' +
      '                alert(\'网络错误，请稍后重试\');\n' +
      '            });\n' +
      '        }\n\n' +
      '        function closePage() {\n' +
      '            if (typeof WeixinJSBridge !== \'undefined\') {\n' +
      '                WeixinJSBridge.invoke(\'closeWindow\', {}, function(res) {\n' +
      '                    if (res.err_msg !== \'closeWindow:ok\') {\n' +
      '                        alert(\'请手动关闭当前页面\');\n' +
      '                    }\n' +
      '                });\n' +
      '            } else {\n' +
      '                history.back();\n' +
      '            }\n' +
      '        }\n' +
      '    </script>\n' +
      '</body>\n' +
      '</html>';
    
    fs.writeFileSync(templateFile, templateContent);
    console.log('✅ 页面模板创建成功');
  } else {
    console.log('✅ 页面模板已存在');
  }
}

// 主执行函数
async function main() {
  try {
    console.log('开始综合修复...\n');
    
    // 1. 修复用户反馈提交功能
    fixFeedbackSubmission();
    
    // 2. 修复微信工单跳转功能
    fixWechatJump();
    
    console.log('\n🎉 综合修复完成！');
    console.log('\n📋 下一步：');
    console.log('1. 重启应用: pm2 restart app');
    console.log('2. 测试反馈提交功能');
    console.log('3. 测试微信工单跳转功能');
    
  } catch (error) {
    console.error('❌ 综合修复失败:', error.message);
  }
}

main(); 