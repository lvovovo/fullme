const Store = require('../models/store');
const Room = require('../models/room');
const Feedback = require('../models/feedback');

/**
 * 门店管理控制器
 */
exports.store = {
  // 获取所有门店
  getAll: (req, res) => {
    try {
      const stores = Store.getAll();
      res.render('guest-service/stores', {
        title: '门店管理',
        user: req.session.user,
        stores
      });
    } catch (err) {
      console.error('获取门店列表错误:', err);
      req.flash('error_msg', '获取门店列表失败');
      res.redirect('/');
    }
  },

  // 获取门店详情
  getOne: (req, res) => {
    try {
      const storeId = parseInt(req.params.id);
      const store = Store.getById(storeId);
      
      if (!store) {
        req.flash('error_msg', '门店不存在');
        return res.redirect('/guest-service/stores');
      }
      
      // 获取门店的房间
      const rooms = Room.getByStoreId(storeId);
      
      // 获取门店统计信息
      const stats = Store.getStats(storeId);
      
      res.render('guest-service/store-detail', {
        title: store.name,
        user: req.session.user,
        store,
        rooms,
        stats
      });
    } catch (err) {
      console.error('获取门店详情错误:', err);
      req.flash('error_msg', '获取门店详情失败');
      res.redirect('/guest-service/stores');
    }
  },

  // 创建门店表单
  createForm: (req, res) => {
    res.render('guest-service/store-form', {
      title: '添加门店',
      user: req.session.user,
      store: null
    });
  },

  // 创建门店
  create: (req, res) => {
    try {
      const { name, address, phone, manager } = req.body;
      
      // 验证输入
      if (!name) {
        req.flash('error_msg', '门店名称不能为空');
        return res.redirect('/guest-service/stores/create');
      }
      
      // 创建门店
      const result = Store.create({
        name,
        address,
        phone,
        manager
      });
      
      if (result.success) {
        req.flash('success_msg', '门店创建成功');
        res.redirect('/guest-service/stores');
      } else {
        req.flash('error_msg', '门店创建失败: ' + result.error);
        res.redirect('/guest-service/stores/create');
      }
    } catch (err) {
      console.error('创建门店错误:', err);
      req.flash('error_msg', '创建门店失败');
      res.redirect('/guest-service/stores/create');
    }
  },

  // 编辑门店表单
  editForm: (req, res) => {
    try {
      const storeId = parseInt(req.params.id);
      const store = Store.getById(storeId);
      
      if (!store) {
        req.flash('error_msg', '门店不存在');
        return res.redirect('/guest-service/stores');
      }
      
      res.render('guest-service/store-form', {
        title: '编辑门店',
        user: req.session.user,
        store
      });
    } catch (err) {
      console.error('获取编辑门店表单错误:', err);
      req.flash('error_msg', '获取编辑表单失败');
      res.redirect('/guest-service/stores');
    }
  },

  // 更新门店
  update: (req, res) => {
    try {
      const storeId = parseInt(req.params.id);
      const { name, address, phone, manager } = req.body;
      
      // 验证输入
      if (!name) {
        req.flash('error_msg', '门店名称不能为空');
        return res.redirect(`/guest-service/stores/${storeId}/edit`);
      }
      
      // 更新门店
      const result = Store.update(storeId, {
        name,
        address,
        phone,
        manager
      });
      
      if (result.success) {
        req.flash('success_msg', '门店更新成功');
        res.redirect('/guest-service/stores');
      } else {
        req.flash('error_msg', '门店更新失败: ' + result.error);
        res.redirect(`/guest-service/stores/${storeId}/edit`);
      }
    } catch (err) {
      console.error('更新门店错误:', err);
      req.flash('error_msg', '更新门店失败');
      res.redirect('/guest-service/stores');
    }
  },

  // 删除门店
  delete: (req, res) => {
    try {
      const storeId = parseInt(req.params.id);
      
      // 删除门店
      const result = Store.delete(storeId);
      
      if (result.success) {
        req.flash('success_msg', '门店删除成功');
      } else {
        req.flash('error_msg', '门店删除失败: ' + result.error);
      }
      
      res.redirect('/guest-service/stores');
    } catch (err) {
      console.error('删除门店错误:', err);
      req.flash('error_msg', '删除门店失败');
      res.redirect('/guest-service/stores');
    }
  }
};

/**
 * 房间管理控制器
 */
exports.room = {
  // 获取所有房间
  getAll: (req, res) => {
    try {
      const rooms = Room.getAll();
      const stores = Store.getAll();
      
      res.render('guest-service/rooms', {
        title: '房间管理',
        user: req.session.user,
        rooms,
        stores
      });
    } catch (err) {
      console.error('获取房间列表错误:', err);
      req.flash('error_msg', '获取房间列表失败');
      res.redirect('/');
    }
  },

  // 获取房间详情
  getOne: (req, res) => {
    try {
      const roomId = parseInt(req.params.id);
      const room = Room.getById(roomId);
      
      if (!room) {
        req.flash('error_msg', '房间不存在');
        return res.redirect('/guest-service/rooms');
      }
      
      // 获取房间的反馈
      const feedback = Feedback.getByRoomId(roomId);
      
      // 生成二维码
      const baseUrl = `${req.protocol}://${req.get('host')}`;
      
      Room.generateQRCode(roomId, baseUrl)
        .then(qrCodeDataUrl => {
          res.render('guest-service/room-detail', {
            title: `${room.store_name} - ${room.room_number}`,
            user: req.session.user,
            room,
            feedback,
            qrCodeDataUrl
          });
        })
        .catch(err => {
          console.error('生成二维码错误:', err);
          res.render('guest-service/room-detail', {
            title: `${room.store_name} - ${room.room_number}`,
            user: req.session.user,
            room,
            feedback,
            qrCodeDataUrl: null
          });
        });
    } catch (err) {
      console.error('获取房间详情错误:', err);
      req.flash('error_msg', '获取房间详情失败');
      res.redirect('/guest-service/rooms');
    }
  },

  // 创建房间表单
  createForm: (req, res) => {
    try {
      const stores = Store.getAll();
      
      // 可以预先选择门店
      const storeId = req.query.storeId ? parseInt(req.query.storeId) : null;
      
      res.render('guest-service/room-form', {
        title: '添加房间',
        user: req.session.user,
        room: { store_id: storeId },
        stores
      });
    } catch (err) {
      console.error('获取创建房间表单错误:', err);
      req.flash('error_msg', '获取创建表单失败');
      res.redirect('/guest-service/rooms');
    }
  },

  // 创建房间
  create: (req, res) => {
    try {
      const { room_number, store_id, floor, type, status } = req.body;
      
      // 验证输入
      if (!room_number || !store_id) {
        req.flash('error_msg', '房间号和门店不能为空');
        return res.redirect('/guest-service/rooms/create');
      }
      
      // 创建房间
      const result = Room.create({
        room_number,
        store_id: parseInt(store_id),
        floor,
        type,
        status
      });
      
      if (result.success) {
        req.flash('success_msg', '房间创建成功');
        res.redirect('/guest-service/rooms');
      } else {
        req.flash('error_msg', '房间创建失败: ' + result.error);
        res.redirect('/guest-service/rooms/create');
      }
    } catch (err) {
      console.error('创建房间错误:', err);
      req.flash('error_msg', '创建房间失败');
      res.redirect('/guest-service/rooms/create');
    }
  },

  // 编辑房间表单
  editForm: (req, res) => {
    try {
      const roomId = parseInt(req.params.id);
      const room = Room.getById(roomId);
      
      if (!room) {
        req.flash('error_msg', '房间不存在');
        return res.redirect('/guest-service/rooms');
      }
      
      const stores = Store.getAll();
      
      res.render('guest-service/room-form', {
        title: '编辑房间',
        user: req.session.user,
        room,
        stores
      });
    } catch (err) {
      console.error('获取编辑房间表单错误:', err);
      req.flash('error_msg', '获取编辑表单失败');
      res.redirect('/guest-service/rooms');
    }
  },

  // 更新房间
  update: (req, res) => {
    try {
      const roomId = parseInt(req.params.id);
      const { room_number, store_id, floor, type, status } = req.body;
      
      // 验证输入
      if (!room_number || !store_id) {
        req.flash('error_msg', '房间号和门店不能为空');
        return res.redirect(`/guest-service/rooms/${roomId}/edit`);
      }
      
      // 更新房间
      const result = Room.update(roomId, {
        room_number,
        store_id: parseInt(store_id),
        floor,
        type,
        status
      });
      
      if (result.success) {
        req.flash('success_msg', '房间更新成功');
        res.redirect('/guest-service/rooms');
      } else {
        req.flash('error_msg', '房间更新失败: ' + result.error);
        res.redirect(`/guest-service/rooms/${roomId}/edit`);
      }
    } catch (err) {
      console.error('更新房间错误:', err);
      req.flash('error_msg', '更新房间失败');
      res.redirect('/guest-service/rooms');
    }
  },

  // 删除房间
  delete: (req, res) => {
    try {
      const roomId = parseInt(req.params.id);
      
      // 删除房间
      const result = Room.delete(roomId);
      
      if (result.success) {
        req.flash('success_msg', '房间删除成功');
      } else {
        req.flash('error_msg', '房间删除失败: ' + result.error);
      }
      
      res.redirect('/guest-service/rooms');
    } catch (err) {
      console.error('删除房间错误:', err);
      req.flash('error_msg', '删除房间失败');
      res.redirect('/guest-service/rooms');
    }
  }
};

/**
 * 反馈管理控制器
 */
exports.feedback = {
  // 获取所有反馈
  getAll: (req, res) => {
    try {
      let feedback;
      let title = '反馈管理';
      
      // 过滤条件
      const { storeId, status } = req.query;
      
      if (storeId) {
        // 按门店过滤
        const store = Store.getById(parseInt(storeId));
        if (store) {
          feedback = Feedback.getByStoreId(parseInt(storeId));
          title = `${store.name}的反馈`;
        } else {
          feedback = Feedback.getAll();
        }
      } else {
        // 获取所有反馈
        feedback = Feedback.getAll();
      }
      
      // 按状态过滤
      if (status) {
        feedback = feedback.filter(f => f.status === status);
      }
      
      // 获取所有门店（用于过滤）
      const stores = Store.getAll();
      
      res.render('guest-service/feedback', {
        title,
        user: req.session.user,
        feedback,
        stores,
        filters: { storeId, status }
      });
    } catch (err) {
      console.error('获取反馈列表错误:', err);
      req.flash('error_msg', '获取反馈列表失败');
      res.redirect('/');
    }
  },

  // 获取反馈详情
  getOne: (req, res) => {
    try {
      const feedbackId = parseInt(req.params.id);
      const feedback = Feedback.getById(feedbackId);
      
      if (!feedback) {
        req.flash('error_msg', '反馈不存在');
        return res.redirect('/guest-service/feedback');
      }
      
      res.render('guest-service/feedback-detail', {
        title: '反馈详情',
        user: req.session.user,
        feedback
      });
    } catch (err) {
      console.error('获取反馈详情错误:', err);
      req.flash('error_msg', '获取反馈详情失败');
      res.redirect('/guest-service/feedback');
    }
  },

  // 更新反馈状态
  updateStatus: (req, res) => {
    try {
      const feedbackId = parseInt(req.params.id);
      const { status } = req.body;
      
      // 更新状态
      const result = Feedback.updateStatus(feedbackId, status);
      
      if (result.success) {
        req.flash('success_msg', '反馈状态更新成功');
      } else {
        req.flash('error_msg', '反馈状态更新失败: ' + result.error);
      }
      
      // 重定向到原来的页面
      const referer = req.get('referer') || '/guest-service/feedback';
      res.redirect(referer);
    } catch (err) {
      console.error('更新反馈状态错误:', err);
      req.flash('error_msg', '更新反馈状态失败');
      res.redirect('/guest-service/feedback');
    }
  },

  // 删除反馈
  delete: (req, res) => {
    try {
      const feedbackId = parseInt(req.params.id);
      
      // 删除反馈
      const result = Feedback.delete(feedbackId);
      
      if (result.success) {
        req.flash('success_msg', '反馈删除成功');
      } else {
        req.flash('error_msg', '反馈删除失败: ' + result.error);
      }
      
      // 重定向到原来的页面
      const referer = req.get('referer') || '/guest-service/feedback';
      res.redirect(referer);
    } catch (err) {
      console.error('删除反馈错误:', err);
      req.flash('error_msg', '删除反馈失败');
      res.redirect('/guest-service/feedback');
    }
  }
};

/**
 * 公共反馈提交控制器
 */
exports.publicFeedback = {
  // 显示反馈表单
  showForm: async (req, res) => {
    try {
      const roomId = parseInt(req.params.roomId);
      const room = Room.getById(roomId);
      
      if (!room) {
        return res.status(404).render('public/error', {
          message: '房间不存在，请扫描有效二维码'
        });
      }
      
      res.render('public/feedback-form', {
        room
      });
    } catch (err) {
      console.error('显示公共反馈表单错误:', err);
      res.status(500).render('public/error', {
        message: '系统错误，请稍后再试'
      });
    }
  },

  // 提交反馈
  submitFeedback: (req, res) => {
    try {
      const roomId = parseInt(req.params.roomId);
      const { rating, comment, customer_name, customer_phone } = req.body;
      
      // 验证房间
      const room = Room.getById(roomId);
      if (!room) {
        return res.status(404).render('public/error', {
          message: '房间不存在，请扫描有效二维码'
        });
      }
      
      // 验证评分
      if (!rating || isNaN(parseInt(rating))) {
        return res.render('public/feedback-form', {
          room,
          error: '请提供评分',
          formData: req.body
        });
      }
      
      // 创建反馈
      const result = Feedback.create({
        room_id: roomId,
        rating: parseInt(rating),
        comment,
        customer_name,
        customer_phone,
        status: 'pending'
      });
      
      if (result.success) {
        res.render('public/feedback-success', {
          room
        });
      } else {
        res.render('public/feedback-form', {
          room,
          error: '提交失败，请重试',
          formData: req.body
        });
      }
    } catch (err) {
      console.error('提交公共反馈错误:', err);
      res.status(500).render('public/error', {
        message: '系统错误，请稍后再试'
      });
    }
  }
}; 