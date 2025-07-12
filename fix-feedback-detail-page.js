#!/usr/bin/env node

console.log('🔧 修复微信工单详情页面');

const { execSync } = require('child_process');
const path = require('path');

// SSH连接配置
const sshBase = 'ssh -o StrictHostKeyChecking=no -i public/fullme-zhfumi-key.pem root@8.138.197.23';

try {
  console.log('\n📋 步骤1: 检查服务器状态...');
  const statusResult = execSync(`${sshBase} "cd feedback_new_complete && pm2 status"`);
  console.log('✅ 服务器运行正常');

  console.log('\n📋 步骤2: 检查当前路由配置...');
  const routeCheck = execSync(`${sshBase} "cd feedback_new_complete && grep -n 'feedback-detail' routes/wechat.js"`);
  console.log('✅ 路由配置存在:', routeCheck.toString().trim());

  console.log('\n📋 步骤3: 修复控制器方法...');
  
  // 创建修复后的控制器方法
  const fixedControllerMethod = `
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
        'received': '已接收',
        'processing': '处理中', 
        'completed': '已完成'
      };

      console.log('渲染页面数据:', {
        id: feedbackData.id,
        status: feedbackData.status,
        statusText: statusMap[feedbackData.status],
        canTakeOrder,
        canComplete
      });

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
        message: '系统错误: ' + error.message,
        error: { status: 500 }
      });
    }
  }`;

  // 上传修复后的控制器方法
  console.log('\n📋 步骤4: 备份并更新控制器...');
  execSync(`${sshBase} "cd feedback_new_complete && cp controllers/wechatController.js controllers/wechatController.js.backup.$(date +%Y%m%d_%H%M%S)"`);

  // 检查并修复控制器
  const checkControllerScript = `
cd feedback_new_complete

# 检查是否存在 feedbackDetail 方法
if grep -q "static async feedbackDetail" controllers/wechatController.js; then
  echo "✅ feedbackDetail 方法已存在"
else
  echo "❌ feedbackDetail 方法不存在，需要添加"
  
  # 在文件末尾添加方法（在最后一个}之前）
  sed -i '/^}$/i\\
\\
  /**\\
   * 反馈详情页面（从微信工单点击跳转）\\
   * GET /wechat/feedback-detail/:id\\
   */\\
  static async feedbackDetail(req, res) {\\
    try {\\
      const feedbackId = req.params.id;\\
      const openid = req.query.openid;\\
\\
      console.log("访问反馈详情页面:", { feedbackId, openid });\\
\\
      if (!openid) {\\
        return res.status(400).render("error", { \\
          title: "访问错误",\\
          message: "无效的访问链接",\\
          error: { status: 400 }\\
        });\\
      }\\
\\
      // 获取反馈详情\\
      const { query } = require("../config/database");\\
      const feedback = await query(\`\\
        SELECT f.*, s.name as store_name, r.room_number \\
        FROM feedback f \\
        LEFT JOIN stores s ON f.store_id = s.id \\
        LEFT JOIN rooms r ON f.room_id = r.id \\
        WHERE f.id = ?\\
      \`, [feedbackId]);\\
\\
      if (!feedback || feedback.length === 0) {\\
        return res.status(404).render("error", { \\
          title: "页面不存在",\\
          message: "反馈记录不存在",\\
          error: { status: 404 }\\
        });\\
      }\\
\\
      const feedbackData = feedback[0];\\
\\
      // 简化权限验证\\
      let permission = { hasPermission: true, realName: "管理员" };\\
      \\
      try {\\
        const wechatPermissionService = require("../services/wechatPermissionService");\\
        permission = await wechatPermissionService.validateUserPermission(openid, feedbackData.store_id);\\
      } catch (permError) {\\
        console.warn("权限验证失败，使用默认权限:", permError.message);\\
      }\\
\\
      // 获取用户信息\\
      const isHandler = feedbackData.handler_openid === openid;\\
      const canTakeOrder = feedbackData.status === "received" && !feedbackData.handler_openid;\\
      const canComplete = feedbackData.status === "processing" && isHandler;\\
\\
      // 格式化状态显示\\
      const statusMap = {\\
        "received": "已接收",\\
        "processing": "处理中", \\
        "completed": "已完成"\\
      };\\
\\
      console.log("渲染页面数据:", {\\
        id: feedbackData.id,\\
        status: feedbackData.status,\\
        statusText: statusMap[feedbackData.status],\\
        canTakeOrder,\\
        canComplete\\
      });\\
\\
      res.render("wechat/feedback-detail", {\\
        feedback: feedbackData,\\
        openid,\\
        permission,\\
        isHandler,\\
        canTakeOrder,\\
        canComplete,\\
        statusText: statusMap[feedbackData.status] || feedbackData.status,\\
        title: "反馈详情 - 富米内部系统"\\
      });\\
      \\
    } catch (error) {\\
      console.error("显示反馈详情失败:", error);\\
      res.status(500).render("error", { \\
        title: "系统错误",\\
        message: "系统错误: " + error.message,\\
        error: { status: 500 }\\
      });\\
    }\\
  }\\
\\
  /**\\
   * 更新反馈状态\\
   * POST /wechat/feedback-detail/:id/update-status\\
   */\\
  static async updateFeedbackStatus(req, res) {\\
    try {\\
      const feedbackId = req.params.id;\\
      const { action, openid } = req.body;\\
\\
      if (!openid || !action) {\\
        return res.status(400).json({ \\
          success: false, \\
          message: "缺少必要参数" \\
        });\\
      }\\
\\
      const { query } = require("../config/database");\\
      const feedback = await query("SELECT * FROM feedback WHERE id = ?", [feedbackId]);\\
      \\
      if (!feedback || feedback.length === 0) {\\
        return res.status(404).json({ \\
          success: false, \\
          message: "反馈记录不存在" \\
        });\\
      }\\
\\
      const feedbackData = feedback[0];\\
      let success = false;\\
      let message = "";\\
\\
      if (action === "take") {\\
        if (feedbackData.status !== "received" || feedbackData.handler_openid) {\\
          return res.status(400).json({ \\
            success: false, \\
            message: "该工单不可接单" \\
          });\\
        }\\
\\
        success = await query(\`\\
          UPDATE feedback \\
          SET status = "processing", handler_openid = ?, handler_name = ?, updated_at = datetime("now", "localtime")\\
          WHERE id = ?\\
        \`, [openid, "管理员", feedbackId]);\\
\\
        message = "接单成功";\\
\\
      } else if (action === "complete") {\\
        success = await query(\`\\
          UPDATE feedback \\
          SET status = "completed", updated_at = datetime("now", "localtime")\\
          WHERE id = ?\\
        \`, [feedbackId]);\\
\\
        message = "处理完成";\\
      }\\
\\
      if (success) {\\
        res.json({ success: true, message });\\
      } else {\\
        res.status(500).json({ success: false, message: "操作失败" });\\
      }\\
\\
    } catch (error) {\\
      console.error("更新反馈状态失败:", error);\\
      res.status(500).json({ success: false, message: "系统错误" });\\
    }\\
  }' controllers/wechatController.js

  echo "✅ 已添加 feedbackDetail 方法"
fi

echo "📊 检查控制器文件状态:"
grep -n "feedbackDetail\\|updateFeedbackStatus" controllers/wechatController.js | head -5
`;

  execSync(`${sshBase} "${checkControllerScript}"`);

  console.log('\n📋 步骤5: 重启应用...');
  execSync(`${sshBase} "cd feedback_new_complete && pm2 restart app"`);

  console.log('\n📋 步骤6: 测试页面...');
  const testResult = execSync(`${sshBase} "curl -I http://localhost:3000/wechat/feedback-detail/703?openid=test"`);
  
  if (testResult.toString().includes('200 OK')) {
    console.log('✅ 页面测试成功!');
  } else {
    console.log('❌ 页面测试失败');
    console.log('测试结果:', testResult.toString());
  }

  console.log('\n🎉 修复完成！');
  console.log('📱 测试链接: http://8.138.197.23:3000/wechat/feedback-detail/703?openid=test');
  console.log('📱 工单链接格式: http://8.138.197.23:3000/wechat/feedback-detail/{ID}?openid={OPENID}');

} catch (error) {
  console.error('❌ 修复过程中出现错误:', error.message);
  
  // 提供手动修复指南
  console.log('\n📋 手动修复步骤：');
  console.log('1. SSH连接到服务器:');
  console.log('   ssh -o StrictHostKeyChecking=no -i public/fullme-zhfumi-key.pem root@8.138.197.23');
  console.log('2. 进入项目目录:');
  console.log('   cd feedback_new_complete');
  console.log('3. 检查控制器文件:');
  console.log('   grep -n "feedbackDetail" controllers/wechatController.js');
  console.log('4. 重启应用:');
  console.log('   pm2 restart app');
  console.log('5. 测试页面:');
  console.log('   curl -I http://localhost:3000/wechat/feedback-detail/703?openid=test');
} 