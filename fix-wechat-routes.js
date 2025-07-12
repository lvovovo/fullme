const fs = require('fs');
const path = require('path');

console.log('🔧 修复微信路由配置...');

// 读取当前的微信路由文件
const routeFile = path.join(__dirname, 'routes/wechat.js');
let routeContent = fs.readFileSync(routeFile, 'utf8');

console.log('📄 当前路由文件长度:', routeContent.length);

// 检查是否已有反馈详情路由
if (routeContent.includes('feedback-detail')) {
  console.log('✅ 反馈详情路由已存在');
} else {
  console.log('❌ 缺少反馈详情路由，正在添加...');
  
  // 找到最后的 module.exports = router; 位置
  const exportIndex = routeContent.lastIndexOf('module.exports = router;');
  
  if (exportIndex !== -1) {
    // 在 module.exports 之前插入新路由
    const beforeExport = routeContent.substring(0, exportIndex);
    const afterExport = routeContent.substring(exportIndex);
    
    const newRoutes = `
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
    
    routeContent = beforeExport + newRoutes + afterExport;
    
    // 备份原文件
    fs.writeFileSync(routeFile + '.backup', fs.readFileSync(routeFile));
    
    // 写入新内容
    fs.writeFileSync(routeFile, routeContent);
    
    console.log('✅ 路由添加成功！');
  } else {
    console.log('❌ 无法找到 module.exports 位置');
  }
}

// 检查控制器方法
const controllerFile = path.join(__dirname, 'controllers/wechatController.js');
let controllerContent = fs.readFileSync(controllerFile, 'utf8');

if (controllerContent.includes('feedbackDetail')) {
  console.log('✅ 控制器方法已存在');
} else {
  console.log('❌ 缺少控制器方法，正在添加...');
  
  // 在最后的 } 和 module.exports 之间添加方法
  const beforeExport = controllerContent.lastIndexOf('  }');
  const afterExport = controllerContent.substring(controllerContent.lastIndexOf('module.exports'));
  const beforeLastBrace = controllerContent.substring(0, beforeExport + 3);
  
  const newMethods = `

  /**
   * 反馈详情页面（从微信工单点击跳转）
   * GET /wechat/feedback-detail/:id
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

      // 验证用户权限（检查是否有权访问该门店的反馈）
      const wechatPermissionService = require('../services/wechatPermissionService');
      const permission = await wechatPermissionService.validateUserPermission(openid, feedbackData.store_id);
      if (!permission.hasPermission) {
        return res.status(403).render('wechat/no-permission', { 
          message: permission.message 
        });
      }

      // 获取用户信息（判断是否为处理人）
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

  /**
   * 更新反馈状态
   * POST /wechat/feedback-detail/:id/update-status
   */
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

      // 获取反馈信息
      const { query } = require('../config/database');
      const feedback = await query('SELECT * FROM feedback WHERE id = ?', [feedbackId]);
      
      if (!feedback || feedback.length === 0) {
        return res.status(404).json({ 
          success: false, 
          message: '反馈记录不存在' 
        });
      }

      const feedbackData = feedback[0];

      // 验证用户权限
      const wechatPermissionService = require('../services/wechatPermissionService');
      const permission = await wechatPermissionService.validateUserPermission(openid, feedbackData.store_id);
      if (!permission.hasPermission) {
        return res.status(403).json({ 
          success: false, 
          message: '您没有权限处理该门店的反馈' 
        });
      }

      let success = false;
      let message = '';

      if (action === 'take') {
        // 接单处理
        if (feedbackData.status !== 'received' || feedbackData.handler_openid) {
          return res.status(400).json({ 
            success: false, 
            message: '该工单不可接单' 
          });
        }

        success = await query(\`
          UPDATE feedback 
          SET status = 'processing', handler_openid = ?, handler_name = ?, updated_at = datetime('now', 'localtime')
          WHERE id = ? AND status = 'received' AND handler_openid IS NULL
        \`, [openid, permission.realName, feedbackId]);

        message = '接单成功';

      } else if (action === 'complete') {
        // 完成处理
        if (feedbackData.handler_openid !== openid) {
          return res.status(403).json({ 
            success: false, 
            message: '只有接单人可以完成处理' 
          });
        }

        success = await query(\`
          UPDATE feedback 
          SET status = 'completed', updated_at = datetime('now', 'localtime')
          WHERE id = ? AND handler_openid = ?
        \`, [feedbackId, openid]);

        message = '处理完成';
      }

      if (success) {
        res.json({ 
          success: true, 
          message: message 
        });
      } else {
        res.status(400).json({ 
          success: false, 
          message: '操作失败' 
        });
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

  const newContent = beforeLastBrace + newMethods + '\n' + afterExport;
  
  // 备份原文件
  fs.writeFileSync(controllerFile + '.backup', fs.readFileSync(controllerFile));
  
  // 写入新内容
  fs.writeFileSync(controllerFile, newContent);
  
  console.log('✅ 控制器方法添加成功！');
}

console.log('');
console.log('🎉 路由修复完成！');
console.log('请重启应用: pm2 restart app');
console.log('');
console.log('测试URL:');
console.log('http://8.138.197.23:3000/wechat/feedback-detail/401?openid=opN8Q5wPFuAQeuqaPfykeMxhiGCo'); 