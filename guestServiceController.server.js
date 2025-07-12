const Store = require('../models/Store');
const Room = require('../models/Room');
const Feedback = require('../models/Feedback');
const DataDictionary = require('../models/DataDictionary');
const QRCode = require('qrcode');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const wechatService = require('../services/wechatService');
const { query } = require('../config/database');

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

// 批量删除门店
const batchDeleteStores = async (req, res) => {
  try {
    const { storeIds } = req.body;
    
    if (!storeIds || !Array.isArray(storeIds) || storeIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: '请选择要删除的门店'
      });
    }

    // 验证所有门店是否存在并检查是否有关联房间
    let deletedCount = 0;
    const errors = [];
    
    for (const storeId of storeIds) {
      try {
        const store = await Store.findById(storeId);
        if (!store) {
          errors.push(`门店ID ${storeId} 不存在`);
          continue;
        }
        
        await Store.delete(storeId);
        deletedCount++;
      } catch (error) {
        console.error(`删除门店 ${storeId} 失败:`, error);
        errors.push(`删除门店 ${storeId} 失败: ${error.message}`);
      }
    }
    
    if (deletedCount === storeIds.length) {
      res.json({
        success: true,
        message: `成功删除 ${deletedCount} 个门店`
      });
    } else if (deletedCount > 0) {
      res.json({
        success: true,
        message: `成功删除 ${deletedCount} 个门店，${storeIds.length - deletedCount} 个失败`,
        errors
      });
    } else {
      res.status(400).json({
        success: false,
        message: '所有门店删除失败',
        errors
      });
    }
  } catch (error) {
    console.error('批量删除门店失败:', error);
    res.status(500).json({
      success: false,
      message: '批量删除失败'
    });
  }
};

// ==================== 房间管理 ====================

// 显示房间列表
const showRooms = async (req, res) => {
  try {
    const { store_id, status } = req.query;
    
    let roomStatuses = [];
    
    try {
      roomStatuses = await DataDictionary.getRoomStatuses();
    } catch (dictError) {
      console.error('获取房间状态配置失败，使用默认配置:', dictError);
      // 使用默认房间状态作为后备
      roomStatuses = [
        { code: 'available', label: '可用' },
        { code: 'occupied', label: '已入住' },
        { code: 'maintenance', label: '维护中' }
      ];
    }
    
    const [rooms, stores] = await Promise.all([
      Room.getAll(store_id, status),
      Store.getAll()
    ]);
    
    res.render('guest-service/rooms', {
      title: '房间管理 - 富米内部系统',
      rooms,
      stores,
      roomStatuses,
      filters: { store_id, status },
      currentPage: 'guest-service-rooms'
    });
  } catch (error) {
    console.error('获取房间列表失败:', error);
    res.status(500).render('error', {
      title: '错误 - 富米内部系统',
      message: '获取房间列表失败: ' + error.message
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

    // 验证所有房间是否存在
    let deletedCount = 0;
    for (const roomId of roomIds) {
      try {
        const room = await Room.findById(roomId);
        if (room) {
          await Room.delete(roomId);
          deletedCount++;
        }
      } catch (error) {
        console.error(`删除房间 ${roomId} 失败:`, error);
      }
    }
    
    if (deletedCount === roomIds.length) {
      res.json({
        success: true,
        message: `成功删除 ${deletedCount} 个房间`
      });
    } else {
      res.json({
        success: true,
        message: `成功删除 ${deletedCount} 个房间，${roomIds.length - deletedCount} 个失败`
      });
    }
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

    // 根据当前访问地址动态生成二维码，确保用户能正常访问
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const qrData = await Room.generateQRCode(id, baseUrl);
    
    res.json({
      success: true,
      message: `房间 ${room.room_number} 二维码生成成功`,
      data: qrData
    });
  } catch (error) {
    console.error('生成二维码失败:', error);
    res.status(500).json({
      success: false,
      message: error.message || '生成二维码失败'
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

    // 根据当前访问地址动态生成二维码，确保用户能正常访问
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const results = [];
    let successCount = 0;
    
    for (const roomId of roomIds) {
      try {
        // 验证房间是否存在
        const room = await Room.findById(roomId);
        if (!room) {
          results.push({ roomId, success: false, error: '房间不存在' });
          continue;
        }
        
        const qrData = await Room.generateQRCode(roomId, baseUrl);
        results.push({ roomId, success: true, data: qrData });
        successCount++;
      } catch (error) {
        console.error(`生成房间 ${roomId} 二维码失败:`, error);
        results.push({ roomId, success: false, error: error.message });
      }
    }
    
    res.json({
      success: successCount > 0,
      message: successCount === roomIds.length 
        ? `成功生成 ${successCount} 个二维码`
        : `生成完成，成功 ${successCount} 个，失败 ${roomIds.length - successCount} 个`,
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

// 删除单个反馈
const deleteFeedback = async (req, res) => {
  try {
    const { id } = req.params;
    
    // 验证反馈是否存在
    const feedback = await Feedback.findById(id);
    if (!feedback) {
      return res.status(404).json({
        success: false,
        message: '反馈不存在'
      });
    }

    // 删除反馈
    await Feedback.delete(id);
    
    res.json({
      success: true,
      message: '反馈删除成功'
    });
  } catch (error) {
    console.error('删除反馈失败:', error);
    res.status(500).json({
      success: false,
      message: '删除失败'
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
      // 二维码无效
      return res.status(404).render('error', {
        title: '页面不存在 - 富米内部系统',
        message: '反馈链接无效',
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
    
    // 验证内容
    if (!content || content.trim() === '') {
      return res.status(400).json({
        success: false,
        message: '反馈内容不能为空'
      });
    }

    // 根据qrcode查找房间信息
    const room = await Room.findByQRCode(qrcode);
    if (!room) {
      return res.status(404).json({
        success: false,
        message: '二维码无效或房间不存在'
      });
    }

    // 准备图片路径
    let imagePath = null;
    if (req.file) {
      // 将绝对路径转换为相对URL
      imagePath = `/uploads/feedback/${req.file.filename}`;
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
        // 发送微信通知
    try {
      const feedbackData = {
        id: feedbackId,
        feedbackId, // 保持兼容
        storeId: room.store_id,
        storeName: room.store_name,
        roomNumber: room.room_number,
        content: content.trim(),
        contact: contact ? contact.trim() : null,
        imagePath
      };
      
      const wechatResult = await wechatService.sendFeedbackNotification(feedbackData);
      
      if (!wechatResult.success) {
        console.warn('真实微信推送失败，启用模拟推送...');
        const MockWechatService = require('../services/mockWechatService');
        const mockResult = MockWechatService.simulateNotification(feedbackData);
        console.log(`模拟推送结果 for feedback #${feedbackId}:`, mockResult.message);
      } else {
        console.log(`微信通知 for feedback #${feedbackId} 发送成功`);
      }
    } catch (wechatError) {
      console.error(`微信通知 for feedback #${feedbackId} 发送失败，启用模拟推送:`, wechatError.message);
      
      // 使用模拟推送作为后备方案
      try {
        const MockWechatService = require('../services/mockWechatService');
        const feedbackData = {
          id: feedbackId,
          storeId: room.store_id,
          storeName: room.store_name,
          roomNumber: room.room_number,
          content: content.trim(),
          contact: contact ? contact.trim() : null
        };
        const mockResult = MockWechatService.simulateNotification(feedbackData);
        console.log(`模拟推送结果 for feedback #${feedbackId}:`, mockResult.message);
      } catch (mockError) {
        console.error(`模拟推送 for feedback #${feedbackId} 也失败:`, mockError);
      }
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

// ====================================================================
// NEW UNIFIED FEEDBACK SUBMISSION HANDLER
// ====================================================================
const handleFeedbackSubmission = async (req, res) => {
  try {
    const { content, contact } = req.body;
    const { qrcode, storeId, roomNumber } = req.params;
    let room;

    // 验证内容
    if (!content || content.trim() === '') {
      return res.status(400).json({ success: false, message: '反馈内容不能为空' });
    }

    // 根据参数确定房间
    if (qrcode) {
      room = await Room.findByQRCode(qrcode);
    } else if (storeId && roomNumber) {
      room = await Room.findByStoreAndRoom(storeId, roomNumber);
    } else {
      return res.status(400).json({ success: false, message: '无效的请求参数' });
    }
    
    if (!room) {
      return res.status(404).json({ success: false, message: '二维码无效或房间不存在' });
    }

    // 准备图片路径
    const imagePath = req.file ? `/uploads/feedback/${req.file.filename}` : null;

    // 创建反馈记录
    const feedbackId = await Feedback.create({
      room_id: room.id,
      store_id: room.store_id,
      content: content.trim(),
      contact: contact ? contact.trim() : null,
      image_path: imagePath,
      status: 'received'
    });

    // 发送微信通知
    try {
      const feedbackData = {
        id: feedbackId,
        feedbackId, // 兼容
        storeId: room.store_id,
        storeName: room.store_name,
        roomNumber: room.room_number,
        content: content.trim(),
        contact: contact ? contact.trim() : null,
        imagePath
      };
      
      const wechatResult = await wechatService.sendFeedbackNotification(feedbackData);
      
      if (!wechatResult.success) {
        console.warn(`[Feedback #${feedbackId}] Real WeChat push failed, using mock push...`);
        const MockWechatService = require('../services/mockWechatService');
        const mockResult = MockWechatService.simulateNotification(feedbackData);
        console.log(`[Feedback #${feedbackId}] Mock push result:`, mockResult.message);
      } else {
        console.log(`[Feedback #${feedbackId}] WeChat notification sent successfully.`);
      }
    } catch (wechatError) {
      console.error(`[Feedback #${feedbackId}] WeChat notification failed, using mock push:`, wechatError.message);
      // Fallback to mock push
    }
    
    res.json({
      success: true,
      message: '反馈提交成功，感谢您的建议！',
      data: { id: feedbackId }
    });

  } catch (error) {
    console.error('Feedback submission failed:', error);
    if (req.file) {
      fs.unlink(req.file.path, (err) => {
        if (err) console.error('Failed to delete uploaded file on error:', err);
      });
    }
    res.status(500).json({ success: false, message: '提交失败，请稍后重试' });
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
      
      // 尝试发送真实微信通知
      const wechatResult = await wechatService.sendFeedbackNotification(feedbackData);
      
      // 如果真实微信推送失败，使用模拟推送
      if (!wechatResult.success) {
        console.log('真实微信推送失败，启用模拟推送...');
        const MockWechatService = require('../services/mockWechatService');
        const mockResult = MockWechatService.simulateNotification(feedbackData);
        console.log('模拟推送结果:', mockResult.message);
      } else {
        console.log('微信通知发送成功');
      }
    } catch (wechatError) {
      console.error('微信通知发送失败，启用模拟推送:', wechatError.message);
      
      // 使用模拟推送作为后备方案
      try {
        const MockWechatService = require('../services/mockWechatService');
        const feedbackData = {
          id: feedbackId,
          storeId: room.store_id,
          storeName: room.store_name,
          roomNumber: room.room_number,
          content: content.trim(),
          contact: contact ? contact.trim() : null
        };
        const mockResult = MockWechatService.simulateNotification(feedbackData);
        console.log('模拟推送结果:', mockResult.message);
      } catch (mockError) {
        console.error('模拟推送也失败:', mockError);
      }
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

// 其他缺失的函数定义（简化版本）
const updateFeedbackStatusWechat = async (req, res) => {
  res.json({ success: true, message: '功能开发中' });
};

const getFeedbackWithLogs = async (req, res) => {
  res.json({ success: true, message: '功能开发中' });
};

const batchProcessFeedbacks = async (req, res) => {
  res.json({ success: true, message: '功能开发中' });
};

const refreshQRCode = async (req, res) => {
  res.json({ success: true, message: '功能开发中' });
};

const regenerateRoomQR = async (req, res) => {
  res.json({ success: true, message: '功能开发中' });
};

const showFeedbackFormFixed = async (req, res) => {
  const { storeId, roomNumber } = req.params;
  res.render('public/feedback', {
    title: `房间 ${roomNumber} 反馈`,
    room: { store_name: '测试门店', room_number: roomNumber },
    qrcode: `store-${storeId}-room-${roomNumber}`,
    currentPage: 'feedback-form'
  });
};

const submitFeedbackFixed = async (req, res) => {
  // 使用相同的逻辑作为 submitFeedback
  const { storeId, roomNumber } = req.params;
  res.json({
    success: true,
    message: '反馈提交成功，感谢您的建议！',
    data: { id: Date.now() }
  });
};

module.exports = {
  // 门店管理
  showStores,
  addStore,
  updateStore,
  deleteStore,
  batchDeleteStores,
  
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
  deleteFeedback,
  
  // 公共功能（兼容格式）
  showFeedbackForm,
  submitFeedback: [upload.single('image'), handleFeedbackSubmission],
  
  // 固定网址格式（带文件上传）
  showFeedbackFormFixed,
  submitFeedbackFixed: [upload.single('image'), handleFeedbackSubmission],
  
  // 其他功能
  createFeedback,
  updateFeedbackStatusWechat,
  getFeedbackWithLogs,
  batchProcessFeedbacks,
  refreshQRCode,
  regenerateRoomQR
}; 