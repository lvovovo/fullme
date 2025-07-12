/**
 * 修复反馈提交失败问题
 * 错误：The string did not match the expected pattern
 */

const fs = require('fs');
const path = require('path');

console.log('🔧 修复反馈提交失败问题...\n');

// 1. 检查当前的submitFeedbackFixed实现
function checkCurrentImplementation() {
  console.log('📋 检查当前实现...');
  
  const controllerFile = path.join(__dirname, 'controllers', 'guestServiceController.js');
  const content = fs.readFileSync(controllerFile, 'utf8');
  
  if (content.includes('submitFeedbackFixed')) {
    console.log('✅ submitFeedbackFixed 方法存在');
    
    // 检查是否只是模拟实现
    if (content.includes('使用相同的逻辑作为 submitFeedback')) {
      console.log('⚠️  当前是模拟实现，需要修复为完整实现');
      return false;
    } else {
      console.log('✅ 已有完整实现');
      return true;
    }
  } else {
    console.log('❌ submitFeedbackFixed 方法不存在');
    return false;
  }
}

// 2. 修复submitFeedbackFixed方法
function fixSubmitFeedbackFixed() {
  console.log('🔧 修复 submitFeedbackFixed 方法...');
  
  const controllerFile = path.join(__dirname, 'controllers', 'guestServiceController.js');
  let content = fs.readFileSync(controllerFile, 'utf8');
  
  // 备份原文件
  fs.writeFileSync(controllerFile + '.backup5', content);
  
  // 替换模拟实现为完整实现
  const oldImplementation = `const submitFeedbackFixed = async (req, res) => {
  // 使用相同的逻辑作为 submitFeedback
  const { storeId, roomNumber } = req.params;
  res.json({
    success: true,
    message: '反馈提交成功，感谢您的建议！',
    data: { id: Date.now() }
  });
};`;

  const newImplementation = `const submitFeedbackFixed = async (req, res) => {
  try {
    const { storeId, roomNumber } = req.params;
    const { content, contact } = req.body;
    
    console.log('收到反馈提交请求:', { storeId, roomNumber, content, contact });
    
    // 验证必填字段
    if (!content || content.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: '请填写反馈内容'
      });
    }
    
    // 验证联系方式格式（如果提供）
    if (contact && contact.trim().length > 0) {
      const contactValue = contact.trim();
      // 允许手机号、微信号、邮箱等格式，不做严格验证
      if (contactValue.length > 100) {
        return res.status(400).json({
          success: false,
          message: '联系方式过长'
        });
      }
    }
    
    // 查找房间信息
    const Room = require('../models/Room');
    const room = await Room.findByStoreAndRoom(storeId, roomNumber);
    
    if (!room) {
      return res.status(404).json({
        success: false,
        message: '房间信息不存在'
      });
    }
    
    // 处理上传的图片
    let imagePath = null;
    if (req.file) {
      imagePath = '/uploads/feedback/' + req.file.filename;
    }
    
    // 创建反馈记录
    const Feedback = require('../models/Feedback');
    const feedbackId = await Feedback.create({
      room_id: room.id,
      store_id: room.store_id,
      content: content.trim(),
      contact: contact ? contact.trim() : null,
      image_path: imagePath,
      status: 'received'
    });
    
    console.log(\`新反馈已创建: #\${feedbackId}, 房间: \${room.room_number} (\${room.store_name})\`);
    
    // 尝试发送微信通知（不影响主流程）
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
      if (wechatResult.success) {
        console.log('微信通知发送成功');
      } else {
        console.log('微信通知发送失败，但反馈已保存');
      }
    } catch (wechatError) {
      console.error('微信通知发送失败:', wechatError.message);
      // 不影响主流程，反馈仍然成功提交
    }
    
    res.json({
      success: true,
      message: '反馈提交成功，感谢您的建议！',
      data: { 
        id: feedbackId,
        room: {
          storeId: room.store_id,
          storeName: room.store_name,
          roomNumber: room.room_number
        }
      }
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
      message: '服务器错误，请稍后重试'
    });
  }
};`;
  
  // 替换实现
  content = content.replace(oldImplementation, newImplementation);
  
  fs.writeFileSync(controllerFile, content);
  console.log('✅ submitFeedbackFixed 方法修复完成');
}

// 3. 修复showFeedbackFormFixed方法
function fixShowFeedbackFormFixed() {
  console.log('🔧 修复 showFeedbackFormFixed 方法...');
  
  const controllerFile = path.join(__dirname, 'controllers', 'guestServiceController.js');
  let content = fs.readFileSync(controllerFile, 'utf8');
  
  const oldImplementation = `const showFeedbackFormFixed = async (req, res) => {
  const { storeId, roomNumber } = req.params;
  res.render('public/feedback', {
    title: \`房间 \${roomNumber} 反馈\`,
    room: { store_name: '测试门店', room_number: roomNumber },
    qrcode: \`store-\${storeId}-room-\${roomNumber}\`,
    currentPage: 'feedback-form'
  });
};`;

  const newImplementation = `const showFeedbackFormFixed = async (req, res) => {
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
};`;
  
  // 替换实现
  content = content.replace(oldImplementation, newImplementation);
  
  fs.writeFileSync(controllerFile, content);
  console.log('✅ showFeedbackFormFixed 方法修复完成');
}

// 4. 创建测试脚本
function createTestScript() {
  console.log('📝 创建测试脚本...');
  
  const testScript = `/**
 * 测试反馈提交功能
 */

const { query } = require('./config/database');

async function testFeedbackSubmission() {
  try {
    console.log('🧪 测试反馈提交功能...');
    
    // 1. 检查数据库连接
    const testConnection = await query('SELECT 1 as test');
    if (testConnection) {
      console.log('✅ 数据库连接正常');
    }
    
    // 2. 检查门店和房间数据
    const stores = await query('SELECT * FROM stores LIMIT 3');
    console.log(\`📊 找到 \${stores.length} 个门店:\`);
    stores.forEach(store => {
      console.log(\`   - ID: \${store.id}, 名称: \${store.name}\`);
    });
    
    const rooms = await query('SELECT r.*, s.name as store_name FROM rooms r LEFT JOIN stores s ON r.store_id = s.id LIMIT 5');
    console.log(\`📊 找到 \${rooms.length} 个房间:\`);
    rooms.forEach(room => {
      console.log(\`   - 房间: \${room.room_number}, 门店: \${room.store_name} (ID: \${room.store_id})\`);
    });
    
    // 3. 生成测试URL
    if (rooms.length > 0) {
      const testRoom = rooms[0];
      const testUrl = \`http://8.138.197.23:3000/public/feedback/store-\${testRoom.store_id}/room-\${testRoom.room_number}\`;
      console.log('');
      console.log('🔗 测试URL:');
      console.log(testUrl);
      console.log('');
      console.log('📋 测试步骤:');
      console.log('1. 访问上述URL');
      console.log('2. 填写反馈内容');
      console.log('3. 提交反馈');
      console.log('4. 检查是否成功');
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
async function fixFeedbackSubmission() {
  try {
    console.log('开始修复...\n');
    
    // 检查当前实现
    const hasFullImplementation = checkCurrentImplementation();
    
    if (!hasFullImplementation) {
      // 修复方法
      fixSubmitFeedbackFixed();
      fixShowFeedbackFormFixed();
    }
    
    // 创建测试脚本
    createTestScript();
    
    console.log('\n🎉 修复完成！');
    console.log('\n📋 下一步：');
    console.log('1. 重启应用: pm2 restart app');
    console.log('2. 运行测试: node test-feedback-fixed.js');
    console.log('3. 访问测试URL进行反馈提交测试');
    
  } catch (error) {
    console.error('❌ 修复失败:', error.message);
  }
}

fixFeedbackSubmission(); 