const Store = require('../models/Store');
const Room = require('../models/Room');
const Feedback = require('../models/Feedback');
const QRCode = require('qrcode');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const wechatService = require('../services/wechatService');

// 文件上传配置
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = path.join(__dirname, '../public/uploads/feedback');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'feedback-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB限制
  },
  fileFilter: function (req, file, cb) {
    const allowedTypes = /jpeg|jpg|png|gif/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('只允许上传图片文件 (jpg, jpeg, png, gif)'));
    }
  }
});

// ==================== 门店管理 ====================

// 显示门店列表
const showStores = async (req, res) => {
  try {
    const stores = await Store.getAll();
    
    res.render('guest-service/stores', {
      title: '门店管理 - 富米内部系统',
      stores,
      currentPage: 'guest-service-stores'
    });
  } catch (error) {
    console.error('获取门店列表失败:', error);
    res.status(500).render('error', {
      title: '错误 - 富米内部系统',
      message: '获取门店列表失败'
    });
  }
};

// 添加门店
const addStore = async (req, res) => {
  try {
    const { name } = req.body;
    
    // 验证输入
    if (!name) {
      return res.status(400).json({
        success: false,
        message: '门店名称不能为空'
      });
    }

    const storeId = await Store.create({ name });
    
    res.json({
      success: true,
      message: '门店添加成功',
      data: { id: storeId }
    });
  } catch (error) {
    console.error('添加门店失败:', error);
    res.status(500).json({
      success: false,
      message: '添加门店失败'
    });
  }
};

// 更新门店
const updateStore = async (req, res) => {
  try {
    const { id } = req.params;
    const { name } = req.body;
    
    // 验证输入
    if (!name) {
      return res.status(400).json({
        success: false,
        message: '门店名称不能为空'
      });
    }

    const store = await Store.findById(id);
    if (!store) {
      return res.status(404).json({
        success: false,
        message: '门店不存在'
      });
    }

    await Store.update(id, { name });
    
    res.json({
      success: true,
      message: '门店更新成功'
    });
  } catch (error) {
    console.error('更新门店失败:', error);
    res.status(500).json({
      success: false,
      message: '更新门店失败'
    });
  }
};

// 删除门店
const deleteStore = async (req, res) => {
  try {
    const { id } = req.params;
    
    const store = await Store.findById(id);
    if (!store) {
      return res.status(404).json({
        success: false,
        message: '门店不存在'
      });
    }

    await Store.delete(id);
    
    res.json({
      success: true,
      message: '门店删除成功'
    });
  } catch (error) {
    console.error('删除门店失败:', error);
    res.status(500).json({
      success: false,
      message: error.message || '删除门店失败'
    });
  }
};

// ==================== 房间管理 ====================

// 显示房间列表
const showRooms = async (req, res) => {
  try {
    const { store_id, status } = req.query;
    
    const [rooms, stores] = await Promise.all([
      Room.getAll(store_id, status),
      Store.getAll()
    ]);
    
    res.render('guest-service/rooms', {
      title: '房间管理 - 富米内部系统',
      rooms,
      stores,
      filters: { store_id, status },
      currentPage: 'guest-service-rooms'
    });
  } catch (error) {
    console.error('获取房间列表失败:', error);
    res.status(500).render('error', {
      title: '错误 - 富米内部系统',
      message: '获取房间列表失败'
    });
  }
};

// 添加房间
const addRoom = async (req, res) => {
  try {
    const { store_id, room_number, status = 'available', auto_generate_qr = true } = req.body;
    
    // 验证输入
    if (!store_id || !room_number) {
      return res.status(400).json({
        success: false,
        message: '门店和房间号不能为空'
      });
    }

    // 验证门店是否存在
    const store = await Store.findById(store_id);
    if (!store) {
      return res.status(400).json({
        success: false,
        message: '门店不存在'
      });
    }

    // 创建房间
    const roomId = await Room.create({ store_id, room_number, status });
    
    let qrGenerated = false;
    // 如果启用自动生成二维码
    if (auto_generate_qr) {
      try {
        await Room.generateQRCode(roomId);
        qrGenerated = true;
      } catch (error) {
        console.error('自动生成二维码失败:', error);
        // 不阻止房间创建，只是记录错误
      }
    }
    
    res.json({
      success: true,
      message: '房间添加成功',
      data: { id: roomId },
      qr_generated: qrGenerated
    });
  } catch (error) {
    console.error('添加房间失败:', error);
    res.status(500).json({
      success: false,
      message: error.message || '添加房间失败'
    });
  }
};

// 更新房间
const updateRoom = async (req, res) => {
  try {
    const { id } = req.params;
    const { room_number, status } = req.body;
    
    // 验证输入
    if (!room_number) {
      return res.status(400).json({
        success: false,
        message: '房间号不能为空'
      });
    }

    const room = await Room.findById(id);
    if (!room) {
      return res.status(404).json({
        success: false,
        message: '房间不存在'
      });
    }

    await Room.update(id, { room_number, status });
    
    res.json({
      success: true,
      message: '房间更新成功'
    });
  } catch (error) {
    console.error('更新房间失败:', error);
    res.status(500).json({
      success: false,
      message: error.message || '更新房间失败'
    });
  }
};

// 删除房间
const deleteRoom = async (req, res) => {
  try {
    const { id } = req.params;
    
    const room = await Room.findById(id);
    if (!room) {
      return res.status(404).json({
        success: false,
        message: '房间不存在'
      });
    }

    await Room.delete(id);
    
    res.json({
      success: true,
      message: '房间删除成功'
    });
  } catch (error) {
    console.error('删除房间失败:', error);
    res.status(500).json({
      success: false,
      message: error.message || '删除房间失败'
    });
  }
};

// 批量删除房间
const batchDeleteRooms = async (req, res) => {
  try {
    const { roomIds } = req.body;
    
    if (!roomIds || !Array.isArray(roomIds) || roomIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: '请选择要删除的房间'
      });
    }

    // 删除房间
    for (const roomId of roomIds) {
      await Room.delete(roomId);
    }
    
    res.json({
      success: true,
      message: `成功删除 ${roomIds.length} 个房间`
    });
  } catch (error) {
    console.error('批量删除房间失败:', error);
    res.status(500).json({
      success: false,
      message: '批量删除失败'
    });
  }
};

// 生成房间二维码
const generateRoomQR = async (req, res) => {
  try {
    const { id } = req.params;
    
    const room = await Room.findById(id);
    if (!room) {
      return res.status(404).json({
        success: false,
        message: '房间不存在'
      });
    }

    const qrData = await Room.generateQRCode(id);
    
    res.json({
      success: true,
      message: '二维码生成成功',
      data: qrData
    });
  } catch (error) {
    console.error('生成二维码失败:', error);
    res.status(500).json({
      success: false,
      message: '生成二维码失败'
    });
  }
};

// 批量生成二维码
const generateBatchQR = async (req, res) => {
  try {
    const { roomIds } = req.body;
    
    if (!roomIds || !Array.isArray(roomIds) || roomIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: '请选择要生成二维码的房间'
      });
    }

    const results = [];
    for (const roomId of roomIds) {
      try {
        const qrData = await Room.generateQRCode(roomId);
        results.push({ roomId, success: true, data: qrData });
      } catch (error) {
        results.push({ roomId, success: false, error: error.message });
      }
    }
    
    res.json({
      success: true,
      message: `批量生成完成，成功 ${results.filter(r => r.success).length} 个`,
      data: results
    });
  } catch (error) {
    console.error('批量生成二维码失败:', error);
    res.status(500).json({
      success: false,
      message: '批量生成失败'
    });
  }
};

// ==================== 反馈管理 ====================

// 显示反馈列表
const showFeedback = async (req, res) => {
  try {
    const { store_id, status, keyword, page = 1 } = req.query;
    const limit = 20;
    const offset = (page - 1) * limit;
    
    const [feedback, stores, total] = await Promise.all([
      Feedback.getAll(store_id, status, keyword, limit, offset),
      Store.getAll(),
      Feedback.getCount(store_id, status, keyword)
    ]);
    
    const totalPages = Math.ceil(total / limit);
    
    res.render('guest-service/feedback', {
      title: '反馈管理 - 富米内部系统',
      feedback,
      stores,
      filters: { store_id, status, keyword },
      pagination: {
        current: parseInt(page),
        total: totalPages,
        totalItems: total
      },
      currentPage: 'guest-service-feedback'
    });
  } catch (error) {
    console.error('获取反馈列表失败:', error);
    res.status(500).render('error', {
      title: '错误 - 富米内部系统',
      message: '获取反馈列表失败'
    });
  }
};

// 获取反馈详情
const getFeedbackDetail = async (req, res) => {
  try {
    const { id } = req.params;
    
    const feedback = await Feedback.findById(id);
    if (!feedback) {
      return res.status(404).json({
        success: false,
        message: '反馈不存在'
      });
    }
    
    res.json({
      success: true,
      data: feedback
    });
  } catch (error) {
    console.error('获取反馈详情失败:', error);
    res.status(500).json({
      success: false,
      message: '获取反馈详情失败'
    });
  }
};

// 更新反馈状态
const updateFeedbackStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    
    // 验证状态
    const validStatuses = ['received', 'processing', 'completed'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: '无效的状态值'
      });
    }

    const feedback = await Feedback.findById(id);
    if (!feedback) {
      return res.status(404).json({
        success: false,
        message: '反馈不存在'
      });
    }

    await Feedback.updateStatus(id, status);
    
    res.json({
      success: true,
      message: '状态更新成功'
    });
  } catch (error) {
    console.error('更新反馈状态失败:', error);
    res.status(500).json({
      success: false,
      message: '更新反馈状态失败'
    });
  }
};

// 批量更新反馈状态
const batchUpdateFeedbackStatus = async (req, res) => {
  try {
    const { feedbackIds, status } = req.body;
    
    // 验证输入
    if (!feedbackIds || !Array.isArray(feedbackIds) || feedbackIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: '请选择要处理的反馈'
      });
    }

    const validStatuses = ['received', 'processing', 'completed'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: '无效的状态值'
      });
    }

    // 批量更新状态
    for (const feedbackId of feedbackIds) {
      await Feedback.updateStatus(feedbackId, status);
    }
    
    res.json({
      success: true,
      message: `成功更新 ${feedbackIds.length} 条反馈状态`
    });
  } catch (error) {
    console.error('批量更新反馈状态失败:', error);
    res.status(500).json({
      success: false,
      message: '批量更新失败'
    });
  }
};

// 批量删除反馈
const batchDeleteFeedback = async (req, res) => {
  try {
    const { feedbackIds } = req.body;
    
    if (!feedbackIds || !Array.isArray(feedbackIds) || feedbackIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: '请选择要删除的反馈'
      });
    }

    // 删除反馈
    for (const feedbackId of feedbackIds) {
      await Feedback.delete(feedbackId);
    }
    
    res.json({
      success: true,
      message: `成功删除 ${feedbackIds.length} 条反馈`
    });
  } catch (error) {
    console.error('批量删除反馈失败:', error);
    res.status(500).json({
      success: false,
      message: '批量删除失败'
    });
  }
};

// 显示反馈表单
const showFeedbackForm = async (req, res) => {
  try {
    const { qrcode } = req.params;
    
    // 验证令牌并获取房间信息
    const room = await Room.findByToken(qrcode);
    if (!room) {
      return res.status(404).render('error', {
        title: '页面不存在 - 富米内部系统',
        message: '反馈链接无效或已过期',
        error: {}
      });
    }

    res.render('public/feedback', {
      title: `${room.store_name} - ${room.room_number} 房间反馈`,
      room,
      qrcode: qrcode,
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

// 提交反馈
const submitFeedback = async (req, res) => {
  try {
    const { qrcode } = req.params;
    const { content, contact } = req.body;
    
    // 验证令牌并获取房间信息
    const room = await Room.findByToken(qrcode);
    if (!room) {
      return res.status(404).json({
        success: false,
        message: '反馈链接无效或已过期'
      });
    }

    // 验证反馈内容
    if (!content || content.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: '请填写反馈内容'
      });
    }

    // 处理上传的图片
    let imagePath = null;
    if (req.file) {
      imagePath = '/uploads/feedback/' + req.file.filename;
    }

    // 创建反馈记录
    const feedbackId = await Feedback.create({
      room_id: room.id,
      store_id: room.store_id,
      content: content.trim(),
      contact: contact ? contact.trim() : null,
      image_path: imagePath,
      status: 'received'
    });

    console.log(`收到新反馈 #${feedbackId}: 房间 ${room.room_number} (${room.store_name})`);
    
    // 发送微信通知
    try {
      const feedbackData = {
        feedbackId,
        storeName: room.store_name,
        roomNumber: room.room_number,
        content: content.trim(),
        contact: contact ? contact.trim() : null,
        imagePath
      };
      
      await wechatService.sendFeedbackNotification(feedbackData);
      console.log('微信通知发送成功');
    } catch (wechatError) {
      console.error('微信通知发送失败:', wechatError);
      // 微信通知失败不影响反馈提交成功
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
};

// 创建反馈
const createFeedback = async (req, res) => {
  try {
    const { room_id, content, contact, image_path } = req.body;
    
    // 验证必填字段
    if (!room_id || !content) {
      return res.status(400).json({
        success: false,
        message: '房间和反馈内容不能为空'
      });
    }

    // 获取房间信息和门店信息
    const room = await Room.findById(room_id);
    if (!room) {
      return res.status(404).json({
        success: false,
        message: '房间不存在'
      });
    }

    // 创建反馈记录
    const feedbackId = await Feedback.create({
      room_id,
      store_id: room.store_id,
      content,
      contact,
      image_path,
      status: 'received'
    });

    // 发送微信通知
    try {
      const store = await Store.findById(room.store_id);
      await wechatService.sendNewFeedbackNotification({
        id: feedbackId,
        storeId: room.store_id,
        storeName: store ? store.name : '未知门店',
        roomNumber: room.room_number,
        contact: contact || '未留联系方式',
        content: content
      });
    } catch (wechatError) {
      console.error('发送微信通知失败:', wechatError);
      // 微信通知失败不影响反馈创建
    }

    res.json({
      success: true,
      message: '反馈提交成功',
      feedbackId
    });
  } catch (error) {
    console.error('创建反馈失败:', error);
    res.status(500).json({
      success: false,
      message: '服务器错误'
    });
  }
};

// 更新反馈状态（新增方法）
const updateFeedbackStatusWechat = async (req, res) => {
  try {
    const feedbackId = req.params.id;
    const { status, handlerOpenid, handlerName, remarks } = req.body;

    if (!feedbackId || !status) {
      return res.status(400).json({
        success: false,
        message: '反馈ID和状态不能为空'
      });
    }

    // 获取当前反馈信息
    const currentFeedback = await Feedback.findById(feedbackId);
    if (!currentFeedback) {
      return res.status(404).json({
        success: false,
        message: '反馈记录不存在'
      });
    }

    const oldStatus = currentFeedback.status;

    // 根据状态变更类型处理
    if (status === 'processing' && handlerOpenid && handlerName) {
      // 接单处理
      await Feedback.takeOrder(feedbackId, { 
        openid: handlerOpenid, 
        name: handlerName 
      });

      // 发送进度通知
      await wechatService.sendProgressNotification({
        id: feedbackId,
        storeId: currentFeedback.store_id,
        storeName: currentFeedback.store_name,
        roomNumber: currentFeedback.room_number,
        contact: currentFeedback.contact,
        handlerName: handlerName
      });

    } else if (status === 'completed' && handlerOpenid) {
      // 完成处理
      const success = await Feedback.markCompleted(feedbackId, handlerOpenid);
      if (!success) {
        return res.status(400).json({
          success: false,
          message: '只有接单人可以完成处理'
        });
      }

      // 添加完成日志
      await Feedback.addLog(feedbackId, handlerOpenid, handlerName || '处理人', 'complete', oldStatus, 'completed', remarks);

      // 发送完成通知
      await wechatService.sendCompletionNotification({
        id: feedbackId,
        storeId: currentFeedback.store_id,
        storeName: currentFeedback.store_name,
        roomNumber: currentFeedback.room_number,
        contact: currentFeedback.contact
      });

    } else {
      // 普通状态更新
      await Feedback.updateStatus(feedbackId, status, 
        handlerOpenid && handlerName ? { openid: handlerOpenid, name: handlerName } : null
      );

      // 记录状态变更日志
      if (handlerOpenid && handlerName) {
        await Feedback.addLog(feedbackId, handlerOpenid, handlerName, 'status_change', oldStatus, status, remarks);
      }
    }

    res.json({
      success: true,
      message: '状态更新成功'
    });

  } catch (error) {
    console.error('更新反馈状态失败:', error);
    res.status(500).json({
      success: false,
      message: error.message || '状态更新失败'
    });
  }
};

// 获取反馈详情（含日志）
const getFeedbackWithLogs = async (req, res) => {
  try {
    const feedbackId = req.params.id;
    const feedback = await Feedback.findByIdWithLogs(feedbackId);
    
    if (!feedback) {
      return res.status(404).json({
        success: false,
        message: '反馈记录不存在'
      });
    }

    res.json({
      success: true,
      data: feedback
    });
  } catch (error) {
    console.error('获取反馈详情失败:', error);
    res.status(500).json({
      success: false,
      message: '获取反馈详情失败'
    });
  }
};

// 批量处理反馈
const batchProcessFeedbacks = async (req, res) => {
  try {
    const { feedbackIds, action, handlerOpenid, handlerName } = req.body;

    if (!feedbackIds || !Array.isArray(feedbackIds) || feedbackIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: '请选择要处理的反馈'
      });
    }

    let successCount = 0;
    const errors = [];

    for (const feedbackId of feedbackIds) {
      try {
        switch (action) {
          case 'take':
            if (handlerOpenid && handlerName) {
              await Feedback.takeOrder(feedbackId, { 
                openid: handlerOpenid, 
                name: handlerName 
              });
              successCount++;
            }
            break;
          
          case 'complete':
            if (handlerOpenid) {
              const success = await Feedback.markCompleted(feedbackId, handlerOpenid);
              if (success) successCount++;
            }
            break;
          
          case 'close':
            await Feedback.updateStatus(feedbackId, 'closed');
            successCount++;
            break;
          
          default:
            errors.push(`未知操作: ${action}`);
        }
      } catch (error) {
        errors.push(`处理反馈 ${feedbackId} 失败: ${error.message}`);
      }
    }

    res.json({
      success: true,
      message: `成功处理 ${successCount} 条反馈`,
      data: {
        successCount,
        totalCount: feedbackIds.length,
        errors
      }
    });

  } catch (error) {
    console.error('批量处理反馈失败:', error);
    res.status(500).json({
      success: false,
      message: '批量处理失败'
    });
  }
};

module.exports = {
  // 门店管理
  showStores,
  addStore,
  updateStore,
  deleteStore,
  
  // 房间管理
  showRooms,
  addRoom,
  updateRoom,
  deleteRoom,
  batchDeleteRooms,
  generateRoomQR,
  generateBatchQR,
  
  // 反馈管理
  showFeedback,
  getFeedbackDetail,
  updateFeedbackStatus,
  batchUpdateFeedbackStatus,
  batchDeleteFeedback,
  
  // 公共功能
  showFeedbackForm,
  submitFeedback: [upload.single('image'), submitFeedback],
  
  // 新增方法
  createFeedback,
  updateFeedbackStatusWechat,
  getFeedbackWithLogs,
  batchProcessFeedbacks
}; 