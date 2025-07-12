/**
 * 修复反馈提交失败问题
 * 错误：The string did not match the expected pattern
 */

const fs = require('fs');
const path = require('path');

console.log('🔧 修复反馈提交失败问题...\n');

// 修复submitFeedbackFixed方法
function fixSubmitFeedbackFixed() {
  console.log('🔧 修复 submitFeedbackFixed 方法...');
  
  const controllerFile = path.join(__dirname, 'controllers', 'guestServiceController.js');
  let content = fs.readFileSync(controllerFile, 'utf8');
  
  // 备份原文件
  fs.writeFileSync(controllerFile + '.backup6', content);
  
  // 查找并替换submitFeedbackFixed方法
  const methodStart = content.indexOf('const submitFeedbackFixed = async (req, res) => {');
  const methodEnd = content.indexOf('};', methodStart);
  
  if (methodStart !== -1 && methodEnd !== -1) {
    const before = content.substring(0, methodStart);
    const after = content.substring(methodEnd + 2);
    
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
      
      if (!wechatResult.success) {
        console.log('微信推送失败，但反馈已保存');
      } else {
        console.log('微信通知发送成功');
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
    
    const newContent = before + newMethod + after;
    fs.writeFileSync(controllerFile, newContent);
    console.log('✅ submitFeedbackFixed 方法修复完成');
    return true;
  } else {
    console.log('❌ 找不到 submitFeedbackFixed 方法');
    return false;
  }
}

// 修复showFeedbackFormFixed方法
function fixShowFeedbackFormFixed() {
  console.log('🔧 修复 showFeedbackFormFixed 方法...');
  
  const controllerFile = path.join(__dirname, 'controllers', 'guestServiceController.js');
  let content = fs.readFileSync(controllerFile, 'utf8');
  
  // 查找并替换showFeedbackFormFixed方法
  const methodStart = content.indexOf('const showFeedbackFormFixed = async (req, res) => {');
  const nextMethodStart = content.indexOf('const submitFeedbackFixed = async (req, res) => {');
  
  if (methodStart !== -1 && nextMethodStart !== -1) {
    const before = content.substring(0, methodStart);
    const after = content.substring(nextMethodStart);
    
    const newMethod = `const showFeedbackFormFixed = async (req, res) => {
  try {
    const { storeId, roomNumber } = req.params;
    
    console.log('显示固定格式反馈表单:', { storeId, roomNumber });
    
    // 查找对应的房间和门店信息
    const { query } = require('../config/database');
    const rooms = await query(\`
      SELECT r.*, s.name as store_name 
      FROM rooms r 
      LEFT JOIN stores s ON r.store_id = s.id 
      WHERE r.store_id = ? AND r.room_number = ?
    \`, [storeId, roomNumber]);
    
    if (!rooms || rooms.length === 0) {
      return res.status(404).render('error', {
        title: '页面不存在 - 富米内部系统',
        message: '找不到指定的房间',
        error: {}
      });
    }
    
    const room = rooms[0];
    
    res.render('public/feedback', {
      title: \`\${room.store_name} - \${room.room_number} 房间反馈\`,
      room: {
        store_name: room.store_name,
        room_number: room.room_number,
        id: room.id,
        store_id: room.store_id
      },
      qrcode: \`store-\${storeId}-room-\${roomNumber}\`,
      currentPage: 'feedback-form'
    });
    
  } catch (error) {
    console.error('显示反馈表单失败:', error);
    res.status(500).render('error', {
      title: '错误 - 富米内部系统',
      message: '页面加载失败',
      error: {}
    });
  }
};

`;
    
    const newContent = before + newMethod + after;
    fs.writeFileSync(controllerFile, newContent);
    console.log('✅ showFeedbackFormFixed 方法修复完成');
    return true;
  } else {
    console.log('❌ 找不到 showFeedbackFormFixed 方法');
    return false;
  }
}

// 创建测试脚本
function createTestScript() {
  console.log('📝 创建测试脚本...');
  
  const testScript = `/**
 * 测试反馈提交功能
 */

const { query } = require('./config/database');

async function testFeedbackSubmission() {
  try {
    console.log('🧪 测试反馈提交功能...');
    
    // 检查门店和房间数据
    const rooms = await query(\`
      SELECT r.*, s.name as store_name 
      FROM rooms r 
      LEFT JOIN stores s ON r.store_id = s.id 
      LIMIT 3
    \`);
    
    console.log(\`📊 找到 \${rooms.length} 个房间:\`);
    rooms.forEach(room => {
      console.log(\`   - 房间: \${room.room_number}, 门店: \${room.store_name} (ID: \${room.store_id})\`);
    });
    
    // 生成测试URL
    if (rooms.length > 0) {
      const testRoom = rooms[0];
      const testUrl = \`http://8.138.197.23:3000/public/feedback/store-\${testRoom.store_id}/room-\${testRoom.room_number}\`;
      console.log('');
      console.log('🔗 测试URL:');
      console.log(testUrl);
    }
    
  } catch (error) {
    console.error('❌ 测试失败:', error.message);
  }
}

testFeedbackSubmission();`;

  fs.writeFileSync('test-feedback-fixed.js', testScript);
  console.log('✅ 测试脚本创建完成: test-feedback-fixed.js');
}

// 主执行函数
async function main() {
  try {
    console.log('开始修复...\n');
    
    const success1 = fixShowFeedbackFormFixed();
    const success2 = fixSubmitFeedbackFixed();
    
    if (success1 && success2) {
      createTestScript();
      
      console.log('\n🎉 修复完成！');
      console.log('\n📋 下一步：');
      console.log('1. 重启应用: pm2 restart app');
      console.log('2. 运行测试: node test-feedback-fixed.js');
      console.log('3. 访问测试URL进行反馈提交测试');
    } else {
      console.log('\n❌ 修复未完全成功，请检查文件');
    }
    
  } catch (error) {
    console.error('❌ 修复失败:', error.message);
  }
}

main(); 