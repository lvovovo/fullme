const Feedback = require('../models/Feedback');
const Store = require('../models/Store');
const WechatPermission = require('../models/WechatPermission');
const wechatService = require('../services/wechatService');
const crypto = require('crypto');

// 临时存储扫码会话信息
const qrCodeSessions = new Map();

/**
 * 智能获取基础URL
 * 优先使用环境变量，否则根据请求头自动检测
 */
function getBaseUrl(req) {
  // 优先使用环境变量
  if (process.env.BASE_URL) {
    return process.env.BASE_URL;
  }
  
  // 自动检测协议
  const protocol = req.get('X-Forwarded-Proto') || 
                   (req.connection.encrypted ? 'https' : 'http');
  
  // 获取Host头
  const host = req.get('X-Forwarded-Host') || req.get('Host') || 'localhost:3000';
  
  return `${protocol}://${host}`;
}

class AdminController {
  /**
   * 显示管理员反馈详情页面
   * GET /admin/feedback/:id
   */
  static async showFeedbackDetail(req, res) {
    try {
      const feedbackId = req.params.id;
      const openid = req.query.openid; // 从微信消息链接获取

      console.log('管理员访问反馈详情:', { feedbackId, openid });

      // 获取反馈详情
      let feedback;
      try {
        feedback = await Feedback.findByIdWithLogs(feedbackId);
      } catch (error) {
        console.error('查询反馈失败:', error);
        // 尝试使用普通查询
        feedback = await Feedback.findById(feedbackId);
      }
      
      if (!feedback) {
        console.log('反馈记录不存在:', feedbackId);
        return res.status(404).render('error', { 
          title: '页面不存在',
          message: '反馈记录不存在',
          error: { status: 404 }
        });
      }

      // 获取门店信息
      try {
        const store = await Store.findById(feedback.store_id);
        if (store) {
          feedback.store_name = store.name;
        } else {
          // 默认门店名称
          feedback.store_name = '珠海海印店';
        }
      } catch (error) {
        console.error('查询门店失败:', error);
        feedback.store_name = '珠海海印店';
      }

      console.log('反馈详情:', {
        id: feedback.id,
        content: feedback.content,
        status: feedback.status,
        store_name: feedback.store_name,
        room_number: feedback.room_number,
        contact: feedback.contact,
        created_at: feedback.created_at,
        image_path: feedback.image_path
      });

      res.render('admin/feedback-detail', {
        feedback,
        openid: openid || '',
        title: '反馈详情 - 管理员'
      });
    } catch (error) {
      console.error('显示管理员反馈详情失败:', error);
      res.status(500).render('error', { 
        title: '系统错误',
        message: '系统错误，请稍后重试',
        error: { status: 500 }
      });
    }
  }

  /**
   * 更新反馈状态 - 使用绑定姓名
   * POST /admin/feedback/:id/status
   */
  static async updateFeedbackStatus(req, res) {
    try {
      const feedbackId = req.params.id;
      const { status, openid } = req.body;

      console.log('更新反馈状态:', { feedbackId, status, openid });

      // 获取反馈信息
      const feedback = await Feedback.findById(feedbackId);
      if (!feedback) {
        return res.status(404).json({ success: false, message: '反馈记录不存在' });
      }

      // 获取门店信息
      const store = await Store.findById(feedback.store_id);
      const storeName = store ? store.name : '珠海海印店';

      // 🎯 获取绑定的姓名
      let handlerName = '工作人员';
      if (openid) {
        const boundName = await WechatPermission.getRealNameByOpenId(openid);
        if (boundName) {
          handlerName = boundName;
          console.log(`✅ 使用绑定姓名: ${openid} → ${boundName}`);
        } else {
          console.log(`⚠️ 未找到绑定姓名，使用默认: ${openid}`);
        }
      }

      // 更新反馈状态
      await Feedback.updateStatus(feedbackId, status);

      // 准备反馈数据
      const feedbackData = {
        id: feedbackId,
        storeId: feedback.store_id,
        storeName: storeName,
        roomNumber: feedback.room_number,
        content: feedback.content,
        contact: feedback.contact,
        handlerName: handlerName
      };

      // 根据状态发送微信通知
      let notificationResult = { success: false };

      if (status === 'processing') {
        // 发送进度通知（处理中）
        console.log(`📱 发送进度通知: ${handlerName}处理中`);
        notificationResult = await wechatService.sendProgressNotification(feedbackData, openid);
      } else if (status === 'completed') {
        // 发送完成通知
        console.log(`📱 发送完成通知: ${handlerName}已完成`);
        notificationResult = await wechatService.sendCompletionNotification(feedbackData, openid);
      }

      if (notificationResult.success) {
        console.log(`✅ 微信通知发送成功: ${handlerName}${status === 'processing' ? '处理中' : '已完成'}`);
      } else {
        console.log(`⚠️ 微信通知发送失败: ${notificationResult.error || '未知错误'}`);
      }

      res.json({ 
        success: true, 
        message: '状态更新成功',
        handlerName: handlerName,
        notificationSent: notificationResult.success
      });

    } catch (error) {
      console.error('更新反馈状态失败:', error);
      res.status(500).json({ 
        success: false, 
        message: '更新失败，请稍后重试' 
      });
    }
  }

  /**
   * 显示添加管理员页面
   * GET /admin/add-manager
   */
  static async addManagerPage(req, res) {
    try {
      // 获取所有门店列表
      const stores = await Store.getAll();
      console.log('获取门店列表:', stores);

      res.render('admin/add-manager', {
        title: '添加管理员',
        stores: stores || [],
        currentPage: 'admin-add-manager',
        isAuthenticated: true,
        user: req.user || { username: 'admin', role: 'admin' },
        pendingCount: 0
      });
    } catch (error) {
      console.error('显示添加管理员页面失败:', error);
      res.status(500).render('error', { 
        title: '系统错误',
        message: '系统错误，请稍后重试',
        error: { status: 500 }
      });
    }
  }

  /**
   * 生成添加管理员的微信授权二维码
   * POST /admin/add-manager/generate-qr
   */
  static async generateManagerQR(req, res) {
    try {
      const { storeId, storeName } = req.body;

      console.log('生成管理员二维码:', { storeId, storeName });

      // 生成唯一的会话ID
      const sessionId = crypto.randomBytes(16).toString('hex');

      // 构建微信OAuth授权URL
      const baseUrl = getBaseUrl(req);
      const redirectUri = `${baseUrl}/wechat/add-manager-callback?sessionId=${sessionId}`;
      const authUrl = wechatService.getOAuthURL(redirectUri, 'snsapi_userinfo', sessionId);

      console.log('生成的微信授权URL:', authUrl);

      // 存储会话信息
      qrCodeSessions.set(sessionId, {
        storeId: parseInt(storeId),
        storeName: storeName,
        status: 'waiting', // waiting, scanned, completed, error
        createTime: Date.now(),
        userInfo: null
      });

      console.log('✅ 二维码生成成功:', { sessionId, authUrl });

      res.json({
        success: true,
        sessionId: sessionId,
        qrCodeUrl: authUrl,
        message: '二维码生成成功'
      });

    } catch (error) {
      console.error('生成管理员二维码失败:', error);
      res.status(500).json({
        success: false,
        message: '生成二维码失败，请稍后重试'
      });
    }
  }

  /**
   * 微信OAuth回调处理 - 添加管理员
   * GET /wechat/add-manager-callback
   */
  static async addManagerCallback(req, res) {
    try {
      const { code, state: sessionId } = req.query;

      console.log('收到添加管理员授权回调:', { code: code ? 'exists' : 'missing', sessionId });

      if (!code) {
        return res.render('wechat/error', {
          title: '授权失败',
          message: '用户取消授权或授权失败',
          backUrl: '/admin/add-manager'
        });
      }

      // 检查会话是否存在
      const session = qrCodeSessions.get(sessionId);
      if (!session) {
        return res.render('wechat/error', {
          title: '链接已失效',
          message: '二维码链接已过期或无效，请重新生成',
          backUrl: '/admin/add-manager'
        });
      }

      // 通过微信服务获取用户信息
      const tokenResponse = await wechatService.getOAuthAccessToken(code);
      const userInfo = await wechatService.getOAuthUserInfo(tokenResponse.access_token, tokenResponse.openid);

      console.log('获取到用户信息:', {
        openid: userInfo.openid,
        nickname: userInfo.nickname
      });

      // 更新会话状态
      session.status = 'scanned';
      session.userInfo = userInfo;
      qrCodeSessions.set(sessionId, session);

      // 显示成功页面，提示用户等待管理员确认
      res.render('wechat/add-manager-success', {
        title: '扫码成功',
        userInfo: userInfo,
        storeName: session.storeName,
        message: '扫码成功！请等待管理员确认并填写您的真实姓名。'
      });

    } catch (error) {
      console.error('添加管理员回调处理失败:', error);
      res.render('wechat/error', {
        title: '系统错误',
        message: '处理授权时发生错误，请稍后重试',
        backUrl: '/admin/add-manager'
      });
    }
  }

  /**
   * 直接添加管理员（通过OpenID）
   * POST /admin/add-manager/direct-add
   */
  static async directAddManager(req, res) {
    try {
      const { storeId, storeName, openid, realName } = req.body;

      console.log('直接添加管理员请求数据:', { storeId, storeName, openid, realName });

      // 验证输入
      if (!storeId || !storeName || !openid || !realName) {
        console.log('缺少必要参数:', {
          storeId: !!storeId,
          storeName: !!storeName,
          openid: !!openid,
          realName: !!realName
        });
        return res.json({
          success: false,
          message: '缺少必要参数'
        });
      }

      // 验证OpenID格式（基本验证）
      if (typeof openid !== 'string' || openid.length < 10) {
        return res.json({
          success: false,
          message: 'OpenID格式不正确'
        });
      }

      // 检查是否已经是管理员
      const existingPermissions = await WechatPermission.findByOpenId(openid);

      if (existingPermissions && existingPermissions.length > 0) {
        return res.json({
          success: false,
          message: `该用户已经是管理员（${existingPermissions[0].real_name}）`
        });
      }

      // 创建管理员权限记录 - 使用更简单的数据库插入方式
      console.log('准备插入权限记录...');
      
      const { query } = require('../config/database');
      const insertSql = `
        INSERT INTO wechat_permissions (
          openid, real_name, store_id, phone, reason, status, 
          applied_at, approved_at, approved_by
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `;
      
      const now = new Date().toISOString().slice(0, 19).replace('T', ' ');
      
      const result = await query(insertSql, [
        openid,
        realName,
        parseInt(storeId),
        '未提供',
        '管理员直接添加',
        'approved',
        now,
        now,
        'admin'
      ]);

      const permissionId = result.insertId || result.lastInsertRowid || 'unknown';

      console.log('✅ 管理员添加成功:', {
        id: permissionId,
        openid: openid,
        realName: realName,
        storeName: storeName
      });

      res.json({
        success: true,
        message: `管理员 ${realName} 添加成功！管理范围：${storeName}`,
        managerInfo: {
          id: permissionId,
          openid: openid,
          realName: realName,
          storeName: storeName,
          storeId: parseInt(storeId)
        }
      });

    } catch (error) {
      console.error('直接添加管理员失败:', error);
      res.json({
        success: false,
        message: '添加管理员失败：' + error.message
      });
    }
  }

  /**
   * 检查添加管理员状态
   * GET /admin/add-manager/check-status/:sessionId
   */
  static async checkAddManagerStatus(req, res) {
    try {
      const { sessionId } = req.params;

      const session = qrCodeSessions.get(sessionId);
      if (!session) {
        return res.json({
          success: false,
          status: 'expired',
          message: '会话已过期'
        });
      }

      // 检查会话是否过期（30分钟）
      if (Date.now() - session.createTime > 30 * 60 * 1000) {
        qrCodeSessions.delete(sessionId);
        return res.json({
          success: false,
          status: 'expired',
          message: '二维码已过期'
        });
      }

      res.json({
        success: true,
        status: session.status,
        userInfo: session.userInfo,
        storeInfo: {
          storeId: session.storeId,
          storeName: session.storeName
        }
      });

    } catch (error) {
      console.error('检查添加管理员状态失败:', error);
      res.status(500).json({
        success: false,
        message: '检查状态失败'
      });
    }
  }

  /**
   * 确认添加管理员
   * POST /admin/add-manager/confirm
   */
  static async confirmAddManager(req, res) {
    try {
      const { sessionId, realName } = req.body;

      console.log('确认添加管理员:', { sessionId, realName });

      const session = qrCodeSessions.get(sessionId);
      if (!session) {
        return res.json({
          success: false,
          message: '会话已过期，请重新生成二维码'
        });
      }

      if (session.status !== 'scanned' || !session.userInfo) {
        return res.json({
          success: false,
          message: '用户还未扫码或扫码失败'
        });
      }

      const { openid } = session.userInfo;

      // 检查该openid是否已存在
      const existingPermission = await WechatPermission.findByOpenId(openid);
      if (existingPermission) {
        return res.json({
          success: false,
          message: '该用户已是管理员，请勿重复添加'
        });
      }

      // 添加管理员权限
      const permissionData = {
        openid: openid,
        real_name: realName,
        store_id: session.storeId, // 0表示全部酒店，具体数字表示特定门店
        status: 'approved',
        approved_by: 'system'
      };

      console.log('写入管理员权限:', permissionData);

      await WechatPermission.create(permissionData);

      // 更新会话状态
      session.status = 'completed';
      qrCodeSessions.set(sessionId, session);

      // 5分钟后自动清理会话
      setTimeout(() => {
        qrCodeSessions.delete(sessionId);
      }, 5 * 60 * 1000);

      console.log(`✅ 管理员添加成功: ${realName} (${openid}) → ${session.storeName}`);

      res.json({
        success: true,
        message: `管理员 ${realName} 添加成功`,
        managerInfo: {
          realName: realName,
          storeName: session.storeName,
          openid: openid
        }
      });

    } catch (error) {
      console.error('确认添加管理员失败:', error);
      res.status(500).json({
        success: false,
        message: '添加管理员失败，请稍后重试'
      });
    }
  }

  /**
   * 管理员管理调试端点
   * GET /admin/managers/debug
   */
  static async debugManagers(req, res) {
    try {
      const { query } = require('../config/database');
      
      // 数据库连接测试
      const connectionTest = await query('SELECT 1 as test');
      
      // 表存在性检查
      const tablesCheck = await query(`
        SELECT name FROM sqlite_master 
        WHERE type='table' AND name IN ('wechat_permissions', 'stores')
      `);
      
      // 数据查询测试
      const dataTest = await query(`
        SELECT COUNT(*) as count FROM wechat_permissions WHERE status = 'approved'
      `);
      
      // 权限数据样本
      const sampleData = await query(`
        SELECT id, real_name, store_id, status, applied_at FROM wechat_permissions 
        WHERE status = 'approved' LIMIT 5
      `);

      // 权限状态统计
      const statusStats = await query(`
        SELECT status, COUNT(*) as count 
        FROM wechat_permissions 
        GROUP BY status
      `);

      // 门店数据检查
      const storeCount = await query('SELECT COUNT(*) as count FROM stores');
      const storesSample = await query('SELECT id, name FROM stores LIMIT 3');
      
      res.json({
        timestamp: new Date().toISOString(),
        user: req.user ? {
          id: req.user.id || req.user.openid,
          role: req.user.role || 'unknown'
        } : null,
        requestInfo: {
          ip: req.ip,
          userAgent: req.get('User-Agent'),
          path: req.path,
          method: req.method
        },
        tests: {
          databaseConnection: connectionTest.length > 0,
          tablesExist: tablesCheck.map(t => t.name),
          managerCount: dataTest[0].count,
          storeCount: storeCount[0].count,
          sampleManagers: sampleData,
          sampleStores: storesSample,
          statusStatistics: statusStats
        },
        environment: {
          nodeEnv: process.env.NODE_ENV,
          databaseType: process.env.DB_TYPE || 'sqlite'
        }
      });
    } catch (error) {
      res.status(500).json({
        error: error.message,
        stack: process.env.NODE_ENV === 'development' ? error.stack : undefined,
        timestamp: new Date().toISOString()
      });
    }
  }

  /**
   * 显示管理员列表页面
   * GET /admin/managers
   */
  static async showManagers(req, res) {
    try {
      console.log('🔍 开始加载管理员管理页面');
      console.log('👤 请求用户:', req.user ? `${req.user.id || req.user.openid}` : '未认证');
      console.log('🌍 请求来源:', req.ip, req.get('User-Agent'));

      // 设置正确的响应头
      res.setHeader('Content-Type', 'text/html; charset=utf-8');

      // 分步骤验证数据库查询
      const { query } = require('../config/database');
      
      console.log('📋 第一步：检查数据库表是否存在');
      const tablesCheck = await query(`
        SELECT name FROM sqlite_master 
        WHERE type='table' AND name IN ('wechat_permissions', 'stores')
      `);
      console.log('✅ 数据库表检查结果:', tablesCheck.map(t => t.name));
      
      if (tablesCheck.length !== 2) {
        throw new Error('数据库表不完整，请联系系统管理员');
      }

      console.log('📊 第二步：执行管理员数据查询');
      const sql = `
        SELECT 
          wp.id,
          wp.openid,
          wp.real_name,
          wp.store_id,
          wp.status,
          wp.applied_at,
          wp.approved_at,
          COALESCE(s.name, '未知门店') as store_name
        FROM wechat_permissions wp
        LEFT JOIN stores s ON wp.store_id = s.id
        WHERE wp.status = 'approved'
        ORDER BY wp.real_name ASC, wp.applied_at DESC
      `;
      
      console.log('🔍 执行SQL查询...');
      const startTime = Date.now();
      const managers = await query(sql);
      const queryTime = Date.now() - startTime;
      
      console.log(`✅ 查询完成，耗时: ${queryTime}ms`);
      console.log(`📈 查询结果: ${managers.length} 条管理员记录`);

      if (managers.length > 0) {
        console.log('📋 管理员列表预览:');
        managers.slice(0, 3).forEach((manager, index) => {
          console.log(`  ${index + 1}. ${manager.real_name || '未设置'} (${manager.store_id === 0 ? '所有酒店' : manager.store_name}) - ${manager.openid.substring(0, 12)}...`);
        });
      } else {
        console.log('⚠️ 未找到已批准的管理员记录');
      }

      console.log('🔄 第三步：处理数据格式');
      const processedManagers = managers.map(manager => ({
        ...manager,
        store_name: manager.store_id === 0 ? '所有酒店' : (manager.store_name || '未知门店'),
        openid_display: `${manager.openid.substring(0, 12)}...`,
        applied_at_display: manager.applied_at ? new Date(manager.applied_at).toLocaleDateString('zh-CN') : '未知'
      }));

      console.log('🏁 第四步：准备渲染页面');
      console.log(`📄 渲染参数: title="管理员管理", managers数量=${processedManagers.length}`);

      res.render('admin/managers', {
        title: '管理员管理',
        managers: processedManagers,
        user: req.user || null,
        currentPage: 'admin-managers',
        timestamp: new Date().toISOString()
      });

      console.log('✅ 管理员管理页面渲染完成');

    } catch (error) {
      console.error('❌ 管理员列表页面加载失败:');
      console.error('错误类型:', error.constructor.name);
      console.error('错误消息:', error.message);
      console.error('错误堆栈:', error.stack);
      
      // 尝试获取更多错误上下文
      if (error.code) {
        console.error('错误代码:', error.code);
      }
      if (error.errno) {
        console.error('错误编号:', error.errno);
      }
      
      res.status(500).render('error', {
        title: '管理员管理页面加载失败',
        message: process.env.NODE_ENV === 'development' 
          ? `详细错误: ${error.message}` 
          : '系统内部错误，请稍后重试或联系管理员',
        error: {
          status: 500,
          stack: process.env.NODE_ENV === 'development' ? error.stack : undefined,
          timestamp: new Date().toISOString()
        }
      });
    }
  }

  /**
   * 显示创建管理员页面
   * GET /admin/managers/create
   */
  static async createManagerPage(req, res) {
    try {
      // 获取所有门店列表
      const stores = await Store.getAll();
      
      res.render('admin/manager-form', {
        title: '添加管理员',
        stores: stores || [],
        manager: null, // 新建时为null
        isEdit: false
      });
    } catch (error) {
      console.error('显示创建管理员页面失败:', error);
      res.status(500).render('error', { 
        title: '系统错误',
        message: '系统错误，请稍后重试',
        error: { status: 500 }
      });
    }
  }

  /**
   * 创建管理员
   * POST /admin/managers
   */
  static async createManager(req, res) {
    try {
      const { openid, realName, storeId } = req.body;

      console.log('创建管理员:', { openid, realName, storeId });

      // 验证必填字段
      if (!openid || !realName || storeId === undefined) {
        return res.status(400).json({
          success: false,
          message: '请填写所有必填字段'
        });
      }

      // 检查OpenID格式（微信OpenID通常以o开头，长度28位）
      if (!/^o[a-zA-Z0-9_-]{27}$/.test(openid)) {
        return res.status(400).json({
          success: false,
          message: 'OpenID格式不正确，请检查后重新输入'
        });
      }

      // 检查该openid和门店组合是否已存在
      const existingPermission = await WechatPermission.findByOpenidAndStore(openid, parseInt(storeId));
      if (existingPermission) {
        return res.status(400).json({
          success: false,
          message: '该用户在此门店的权限已存在'
        });
      }

      // 获取门店信息
      let storeName = '所有酒店';
      if (parseInt(storeId) !== 0) {
        const store = await Store.findById(parseInt(storeId));
        if (!store) {
          return res.status(400).json({
            success: false,
            message: '选择的门店不存在'
          });
        }
        storeName = store.name;
      }

      // 创建管理员权限
      const permissionData = {
        openid: openid.trim(),
        real_name: realName.trim(),
        store_id: parseInt(storeId),
        status: 'approved',
        approved_by: 'admin',
        approved_at: new Date().toISOString().slice(0, 19).replace('T', ' ')
      };

      const { query } = require('../config/database');
      const insertSql = `
        INSERT INTO wechat_permissions (openid, real_name, store_id, status, approved_by, approved_at)
        VALUES (?, ?, ?, ?, ?, ?)
      `;
      
      await query(insertSql, [
        permissionData.openid,
        permissionData.real_name,
        permissionData.store_id,
        permissionData.status,
        permissionData.approved_by,
        permissionData.approved_at
      ]);

      console.log(`✅ 管理员创建成功: ${realName} (${openid}) → ${storeName}`);

      res.json({
        success: true,
        message: `管理员 ${realName} 创建成功`,
        manager: {
          openid: openid,
          realName: realName,
          storeName: storeName
        }
      });

    } catch (error) {
      console.error('创建管理员失败:', error);
      res.status(500).json({
        success: false,
        message: '创建管理员失败，请稍后重试'
      });
    }
  }

  /**
   * 显示编辑管理员页面
   * GET /admin/managers/:id/edit
   */
  static async editManagerPage(req, res) {
    try {
      const managerId = req.params.id;

      // 获取管理员信息
      const manager = await WechatPermission.findById(managerId);
      if (!manager) {
        return res.status(404).render('error', { 
          title: '页面不存在',
          message: '管理员记录不存在',
          error: { status: 404 }
        });
      }

      // 获取所有门店列表
      const stores = await Store.getAll();
      
      res.render('admin/manager-form', {
        title: '编辑管理员',
        stores: stores || [],
        manager: manager,
        isEdit: true
      });
    } catch (error) {
      console.error('显示编辑管理员页面失败:', error);
      res.status(500).render('error', { 
        title: '系统错误',
        message: '系统错误，请稍后重试',
        error: { status: 500 }
      });
    }
  }

  /**
   * 更新管理员信息
   * PUT /admin/managers/:id
   */
  static async updateManager(req, res) {
    try {
      const managerId = req.params.id;
      const { realName, storeId } = req.body;

      console.log('更新管理员:', { managerId, realName, storeId });

      // 验证必填字段
      if (!realName || storeId === undefined) {
        return res.status(400).json({
          success: false,
          message: '请填写所有必填字段'
        });
      }

      // 检查管理员记录是否存在
      const manager = await WechatPermission.findById(managerId);
      if (!manager) {
        return res.status(404).json({
          success: false,
          message: '管理员记录不存在'
        });
      }

      // 获取门店信息
      let storeName = '所有酒店';
      if (parseInt(storeId) !== 0) {
        const store = await Store.findById(parseInt(storeId));
        if (!store) {
          return res.status(400).json({
            success: false,
            message: '选择的门店不存在'
          });
        }
        storeName = store.name;
      }

      // 如果门店发生变化，检查新的门店权限是否已存在
      if (parseInt(storeId) !== manager.store_id) {
        const existingPermission = await WechatPermission.findByOpenidAndStore(manager.openid, parseInt(storeId));
        if (existingPermission) {
          return res.status(400).json({
            success: false,
            message: '该用户在所选门店的权限已存在'
          });
        }
      }

      // 更新管理员信息
      const { query } = require('../config/database');
      const updateSql = `
        UPDATE wechat_permissions 
        SET real_name = ?, store_id = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `;
      
      await query(updateSql, [realName.trim(), parseInt(storeId), managerId]);

      console.log(`✅ 管理员更新成功: ${realName} → ${storeName}`);

      res.json({
        success: true,
        message: `管理员 ${realName} 更新成功`,
        manager: {
          id: managerId,
          realName: realName,
          storeName: storeName
        }
      });

    } catch (error) {
      console.error('更新管理员失败:', error);
      res.status(500).json({
        success: false,
        message: '更新管理员失败，请稍后重试'
      });
    }
  }

  /**
   * 删除管理员
   * DELETE /admin/managers/:id
   */
  static async deleteManager(req, res) {
    try {
      const managerId = req.params.id;

      console.log('删除管理员:', { managerId });

      // 检查管理员记录是否存在
      const manager = await WechatPermission.findById(managerId);
      if (!manager) {
        return res.status(404).json({
          success: false,
          message: '管理员记录不存在'
        });
      }

      // 删除管理员权限
      const { query } = require('../config/database');
      const deleteSql = `DELETE FROM wechat_permissions WHERE id = ?`;
      
      await query(deleteSql, [managerId]);

      console.log(`✅ 管理员删除成功: ${manager.real_name} (${manager.openid})`);

      res.json({
        success: true,
        message: `管理员 ${manager.real_name} 删除成功`
      });

    } catch (error) {
      console.error('删除管理员失败:', error);
      res.status(500).json({
        success: false,
        message: '删除管理员失败，请稍后重试'
      });
    }
  }
}

// 导出会话存储以供其他模块使用
AdminController.qrCodeSessions = qrCodeSessions;

module.exports = AdminController; 