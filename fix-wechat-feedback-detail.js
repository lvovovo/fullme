#!/usr/bin/env node

/**
 * 修复微信工单跳转页面问题
 * 问题：点击微信工单消息后出现系统错误
 * 原因：控制器中缺少Feedback模型引用，导致数据获取失败
 */

const fs = require('fs');
const path = require('path');

console.log('🔧 开始修复微信工单跳转页面问题...\n');

// 1. 检查并修复控制器文件
const controllerPath = 'controllers/wechatController.js';

if (!fs.existsSync(controllerPath)) {
  console.error('❌ 控制器文件不存在:', controllerPath);
  process.exit(1);
}

console.log('📝 读取控制器文件...');
let controllerContent = fs.readFileSync(controllerPath, 'utf8');

// 检查是否已经引入了Feedback模型
if (!controllerContent.includes("require('../models/Feedback')")) {
  console.log('🔍 检测到缺少Feedback模型引用，正在添加...');
  
  // 找到其他require语句的位置
  const requireLines = controllerContent.split('\n').filter(line => line.includes('require('));
  if (requireLines.length > 0) {
    // 在第一个require语句后添加Feedback模型引用
    const firstRequireIndex = controllerContent.indexOf(requireLines[0]);
    const lineEndIndex = controllerContent.indexOf('\n', firstRequireIndex);
    
    const beforeRequire = controllerContent.substring(0, lineEndIndex + 1);
    const afterRequire = controllerContent.substring(lineEndIndex + 1);
    
    const feedbackRequire = "const Feedback = require('../models/Feedback');\n";
    controllerContent = beforeRequire + feedbackRequire + afterRequire;
    
    console.log('✅ 已添加Feedback模型引用');
  }
}

// 2. 检查feedbackDetail方法是否正确实现
const feedbackDetailRegex = /static async feedbackDetail\(req, res\) \{[\s\S]*?\n  \}/;
const currentMethod = controllerContent.match(feedbackDetailRegex);

if (!currentMethod || !currentMethod[0].includes('Feedback.findById')) {
  console.log('🔧 修复feedbackDetail方法实现...');
  
  // 创建正确的方法实现
  const correctMethod = `  /**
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

      // 1. 使用Model获取数据
      const feedbackData = await Feedback.findById(id);

      if (!feedbackData) {
        return res.status(404).render('error', { 
          title: '页面不存在',
          message: '反馈记录不存在或已被删除。',
          error: { status: 404 }
        });
      }

      // 2. 适配视图所需的数据
      if (feedbackData.image_path) {
        feedbackData.attachment = feedbackData.image_path;
      }

      // 3. 获取用户权限
      const permission = await wechatPermissionService.getUserPermission(openid, feedbackData.store_id);
      const isHandler = permission && permission.status === 'approved';
      
      // 4. 状态控制逻辑
      const canTakeOrder = feedbackData.status === '待接单' && isHandler;
      const canComplete = feedbackData.status.includes('处理中') && isHandler;
      
      // 5. 状态映射
      const statusMap = {
        '待接单': '待接单',
        '处理中': '处理中', 
        '已完成': '已完成'
      };

      // 6. 工单号和负责人状态
      const workOrderNumber = feedbackData.phone || \`WO\${feedbackData.id}\`;
      const responsiblePersonStatus = feedbackData.status.includes('-') ? 
        feedbackData.status : feedbackData.status;

      res.render('wechat/feedback-detail', {
        feedback: feedbackData,
        openid,
        permission,
        isHandler,
        canTakeOrder,
        canComplete,
        statusText: statusMap[feedbackData.status] || feedbackData.status,
        workOrderNumber,
        responsiblePersonStatus,
        currentUserName: this.getNameByOpenId(openid),
        title: '反馈详情 - 富米内部系统'
      });
    } catch (error) {
      console.error(\`[feedbackDetail] Error for id: \${req.params.id}:\`, error);
      res.status(500).render('error', {
        title: '系统错误',
        message: '加载反馈详情页面时发生服务器内部错误。',
        error: error
      });
    }
  }`;

  // 替换或添加方法
  if (currentMethod) {
    controllerContent = controllerContent.replace(feedbackDetailRegex, correctMethod);
    console.log('✅ 已更新feedbackDetail方法');
  } else {
    // 在类的最后一个方法前添加
    const classEndIndex = controllerContent.lastIndexOf('}');
    const beforeEnd = controllerContent.substring(0, classEndIndex);
    const afterEnd = controllerContent.substring(classEndIndex);
    
    controllerContent = beforeEnd + '\n' + correctMethod + '\n' + afterEnd;
    console.log('✅ 已添加feedbackDetail方法');
  }
}

// 3. 检查并添加getNameByOpenId方法
if (!controllerContent.includes('getNameByOpenId')) {
  console.log('🔧 添加getNameByOpenId辅助方法...');
  
  const helperMethod = `
  /**
   * 根据OpenID获取用户姓名
   */
  static getNameByOpenId(openid) {
    const nameMap = {
      'opN8Q5wPFuAQeuqaPfykeMxhiGCo': '许勋翔',
      'opN8Q5_BzQt-7Muy-jtsUjpd-JSc': '罗维'
    };
    return nameMap[openid] || '未知用户';
  }`;
  
  const classEndIndex = controllerContent.lastIndexOf('}');
  const beforeEnd = controllerContent.substring(0, classEndIndex);
  const afterEnd = controllerContent.substring(classEndIndex);
  
  controllerContent = beforeEnd + helperMethod + '\n' + afterEnd;
  console.log('✅ 已添加getNameByOpenId方法');
}

// 4. 保存修复后的文件
console.log('💾 保存修复后的控制器文件...');
fs.writeFileSync(controllerPath, controllerContent);

// 5. 检查视图文件是否存在
const viewPath = 'views/wechat/feedback-detail.ejs';
if (!fs.existsSync(viewPath)) {
  console.log('❌ 视图文件不存在:', viewPath);
  console.log('📁 创建视图目录...');
  
  const viewDir = path.dirname(viewPath);
  if (!fs.existsSync(viewDir)) {
    fs.mkdirSync(viewDir, { recursive: true });
  }
  
  console.log('📝 创建基础视图文件...');
  const basicView = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><%= title %></title>
    <style>
        body { font-family: Arial, sans-serif; margin: 20px; }
        .container { max-width: 600px; margin: 0 auto; }
        .feedback-info { background: #f5f5f5; padding: 15px; margin: 10px 0; border-radius: 5px; }
        .btn { padding: 10px 20px; margin: 5px; border: none; border-radius: 3px; cursor: pointer; }
        .btn-primary { background: #007bff; color: white; }
        .btn-success { background: #28a745; color: white; }
        .btn-secondary { background: #6c757d; color: white; }
    </style>
</head>
<body>
    <div class="container">
        <h2>反馈详情</h2>
        
        <div class="feedback-info">
            <p><strong>工单号：</strong><%= workOrderNumber %></p>
            <p><strong>房间：</strong><%= feedback.store_name %>-<%= feedback.room_number %></p>
            <p><strong>联系方式：</strong><%= feedback.phone %></p>
            <p><strong>状态：</strong><%= statusText %></p>
            <p><strong>反馈时间：</strong><%= new Date(feedback.created_at).toLocaleString('zh-CN') %></p>
            <p><strong>反馈内容：</strong></p>
            <p><%= feedback.description %></p>
            
            <% if (feedback.attachment) { %>
            <p><strong>附件：</strong></p>
            <img src="<%= feedback.attachment %>" style="max-width: 100%; height: auto;" alt="反馈图片">
            <% } %>
        </div>
        
        <% if (isHandler) { %>
        <div style="margin-top: 20px;">
            <% if (canTakeOrder) { %>
            <button class="btn btn-primary" onclick="updateStatus('take')">接单处理</button>
            <% } %>
            
            <% if (canComplete) { %>
            <button class="btn btn-success" onclick="updateStatus('complete')">标记完成</button>
            <% } %>
        </div>
        <% } %>
        
        <div style="margin-top: 20px;">
            <button class="btn btn-secondary" onclick="closePage()">关闭页面</button>
        </div>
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
  
  fs.writeFileSync(viewPath, basicView);
  console.log('✅ 已创建基础视图文件');
}

console.log('\n🎉 修复完成！');
console.log('\n📋 修复内容：');
console.log('  ✅ 添加了Feedback模型引用');
console.log('  ✅ 修复了feedbackDetail方法实现');
console.log('  ✅ 添加了getNameByOpenId辅助方法');
console.log('  ✅ 确保了视图文件存在');

console.log('\n🚀 下一步操作：');
console.log('  1. 重启应用: pm2 restart app');
console.log('  2. 测试访问: http://8.138.197.23:3000/wechat/feedback-detail/703?openid=opN8Q5wPFuAQeuqaPfykeMxhiGCo');
console.log('  3. 检查微信工单跳转是否正常');

console.log('\n✨ 修复脚本执行完成！');
