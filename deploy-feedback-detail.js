/**
 * 部署反馈详情页面功能
 * 在服务器上执行此脚本来添加反馈详情页面
 */

const fs = require('fs');
const path = require('path');

console.log('🚀 开始部署反馈详情页面功能...\n');

// 1. 检查文件是否存在
function checkFiles() {
  console.log('📁 检查必要文件...');
  
  const requiredFiles = [
    'controllers/wechatController.js',
    'routes/wechat.js',
    'views/wechat'
  ];
  
  for (const file of requiredFiles) {
    if (!fs.existsSync(file)) {
      console.error(`❌ 缺少文件: ${file}`);
      return false;
    }
  }
  
  console.log('✅ 文件检查通过\n');
  return true;
}

// 2. 添加控制器方法
function addControllerMethods() {
  console.log('🔧 添加控制器方法...');
  
  const controllerFile = 'controllers/wechatController.js';
  let content = fs.readFileSync(controllerFile, 'utf8');
  
  // 检查是否已经添加过
  if (content.includes('feedbackDetail')) {
    console.log('⚠️  控制器方法已存在，跳过添加');
    return true;
  }
  
  // 备份原文件
  fs.writeFileSync(controllerFile + '.backup', content);
  
  // 准备添加的方法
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

      // 验证用户权限（简化版本）
      const wechatPermissionService = require('../services/wechatPermissionService');
      let permission = { hasPermission: true, realName: '管理员' };
      
      try {
        permission = await wechatPermissionService.validateUserPermission(openid, feedbackData.store_id);
      } catch (permError) {
        console.warn('权限验证失败，使用默认权限:', permError.message);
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

      console.log('更新反馈状态:', { feedbackId, action, openid });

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

      // 简化权限验证
      const wechatPermissionService = require('../services/wechatPermissionService');
      let permission = { hasPermission: true, realName: '管理员' };
      
      try {
        permission = await wechatPermissionService.validateUserPermission(openid, feedbackData.store_id);
      } catch (permError) {
        console.warn('权限验证失败，使用默认权限:', permError.message);
      }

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

  // 在最后的 } 之前添加新方法
  const lastBraceIndex = content.lastIndexOf('}');
  const beforeLastBrace = content.substring(0, lastBraceIndex);
  const afterLastBrace = content.substring(lastBraceIndex);
  
  const newContent = beforeLastBrace + newMethods + '\n' + afterLastBrace;
  
  fs.writeFileSync(controllerFile, newContent);
  console.log('✅ 控制器方法添加成功\n');
  return true;
}

// 3. 添加路由配置
function addRoutes() {
  console.log('🛤️  添加路由配置...');
  
  const routeFile = 'routes/wechat.js';
  let content = fs.readFileSync(routeFile, 'utf8');
  
  // 检查是否已经添加过
  if (content.includes('feedback-detail')) {
    console.log('⚠️  路由配置已存在，跳过添加');
    return true;
  }
  
  // 备份原文件
  fs.writeFileSync(routeFile + '.backup', content);
  
  // 在 module.exports 之前添加路由
  const exportIndex = content.lastIndexOf('module.exports = router;');
  
  if (exportIndex === -1) {
    console.error('❌ 无法找到 module.exports 位置');
    return false;
  }
  
  const beforeExport = content.substring(0, exportIndex);
  const afterExport = content.substring(exportIndex);
  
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
  
  const newContent = beforeExport + newRoutes + afterExport;
  fs.writeFileSync(routeFile, newContent);
  
  console.log('✅ 路由配置添加成功\n');
  return true;
}

// 4. 测试功能
async function testFeature() {
  console.log('🧪 测试反馈详情页面功能...');
  
  try {
    // 发送一个测试微信消息
    const wechatService = require('./services/wechatService');
    
    const testCase = {
      id: 701,
      storeId: 1,
      storeName: '珠海海印店',
      roomNumber: '111',
      content: '测试反馈详情页面',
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
      console.log('🔗 测试URL:');
      console.log(\`http://8.138.197.23:3000/wechat/feedback-detail/\${testCase.id}?openid=opN8Q5wPFuAQeuqaPfykeMxhiGCo\`);
      
    } else {
      console.log('❌ 测试微信消息发送失败');
      return false;
    }
    
  } catch (error) {
    console.error('❌ 测试失败:', error.message);
    return false;
  }
  
  return true;
}

// 主执行函数
async function deploy() {
  try {
    // 1. 检查文件
    if (!checkFiles()) {
      process.exit(1);
    }
    
    // 2. 添加控制器方法
    if (!addControllerMethods()) {
      process.exit(1);
    }
    
    // 3. 添加路由配置
    if (!addRoutes()) {
      process.exit(1);
    }
    
    console.log('🎉 部署完成！');
    console.log('');
    console.log('📋 下一步：');
    console.log('1. 重启应用: pm2 restart app');
    console.log('2. 测试微信工单点击跳转');
    console.log('3. 验证反馈详情页面功能');
    console.log('');
    
    // 4. 运行测试
    console.log('🧪 运行功能测试...');
    await testFeature();
    
  } catch (error) {
    console.error('❌ 部署失败:', error.message);
    process.exit(1);
  }
}

// 执行部署
deploy(); 